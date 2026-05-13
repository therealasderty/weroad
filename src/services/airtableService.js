// ─────────────────────────────────────────────────────────────────────────────
// Airtable Service — lettura e scrittura
//
// Tabelle attese:
//   Itinerary       Day, Location, Activities, Overnight, Notes
//   Extra_Activities Name, Price, TLF_Condition, Category, Location, Duration, Description
//   Settings        Key, Value
//   Day_Cards       DayId, Type, TransferVehicle, Title, City, From, To,
//                   DepartureTime, ArrivalTime, Nota, Alert,
//                   Participation, Booking, Payment, Order
// ─────────────────────────────────────────────────────────────────────────────

import { MOCK_ITINERARY, MOCK_EXTRA_ACTIVITIES, MOCK_SETTINGS } from '../data/mockData'

const API_KEY  = import.meta.env.VITE_AIRTABLE_API_KEY
const BASE_ID  = import.meta.env.VITE_AIRTABLE_BASE_ID
const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}`

const CACHE_TTL_MS = 30 * 60 * 1000

export function isAirtableConfigured() {
  return Boolean(API_KEY && BASE_ID)
}

export function getAirtableDebug() {
  return {
    hasKey:  Boolean(API_KEY),
    keyPrefix: API_KEY ? API_KEY.slice(0, 15) + '...' : 'MANCANTE',
    baseId:  BASE_ID ?? 'MANCANTE',
  }
}

// ── Cache ─────────────────────────────────────────────────────────────────────

function cacheKey(table) { return `airtable_cache_${table}` }

function readCache(table) {
  try {
    const raw = localStorage.getItem(cacheKey(table))
    if (!raw) return null
    const { data, ts } = JSON.parse(raw)
    if (Date.now() - ts > CACHE_TTL_MS) return null
    return data
  } catch { return null }
}

function writeCache(table, data) {
  try {
    localStorage.setItem(cacheKey(table), JSON.stringify({ data, ts: Date.now() }))
  } catch {}
}

export function clearCache() {
  ;['Itinerary', 'Extra_Activities', 'Settings', 'Pax'].forEach((t) =>
    localStorage.removeItem(cacheKey(t))
  )
}

// ── Core fetch ────────────────────────────────────────────────────────────────

async function fetchTable(tableName, sortField = null, useCache = true) {
  if (useCache) {
    const cached = readCache(tableName)
    if (cached) return cached
  }

  if (!isAirtableConfigured()) return getMockData(tableName)

  let url = `${BASE_URL}/${encodeURIComponent(tableName)}?pageSize=100`
  if (sortField) url += `&sort[0][field]=${encodeURIComponent(sortField)}&sort[0][direction]=asc`

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  })

  if (!res.ok) throw new Error(`Airtable HTTP ${res.status}`)

  const json = await res.json()
  const records = json.records ?? []
  if (useCache) writeCache(tableName, records)
  return records
}

function getMockData(tableName) {
  switch (tableName) {
    case 'Itinerary':        return MOCK_ITINERARY
    case 'Extra_Activities': return MOCK_EXTRA_ACTIVITIES
    case 'Settings':         return MOCK_SETTINGS
    default:                 return []
  }
}

// ── Public reads ──────────────────────────────────────────────────────────────

export async function fetchItinerary() {
  const records = await fetchTable('Itinerary', null)
  return records
    .map((r) => {
      const fields = { ...r.fields }
      // Normalizza il campo Day che può avere BOM dal CSV import
      if (fields['\uFEFFDay'] !== undefined) { fields.Day = fields['\uFEFFDay']; delete fields['\uFEFFDay'] }
      return { id: r.id, ...fields }
    })
    .sort((a, b) => (a.Day ?? 0) - (b.Day ?? 0))
}

export async function fetchExtraActivities() {
  const records = await fetchTable('Extra_Activities')
  return records.map((r) => ({ id: r.id, ...r.fields }))
}

export async function fetchPax() {
  const records = await fetchTable('Pax', null)
  return records
    .map((r) => ({ id: r.id, nome: r.fields.Nome ?? '', cognome: r.fields.Cognome ?? '' }))
    .sort((a, b) => a.nome.localeCompare(b.nome))
}

export async function createPaxRecord(nome, cognome) {
  const json = await airtableWrite('POST', 'Pax', {
    fields: { Nome: nome, Cognome: cognome ?? '' },
  })
  localStorage.removeItem(cacheKey('Pax'))
  return json.id
}

export async function deletePaxRecord(airtableId) {
  const res = await fetch(`${BASE_URL}/Pax/${airtableId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${API_KEY}` },
  })
  if (!res.ok) throw new Error(`Airtable HTTP ${res.status}`)
  localStorage.removeItem(cacheKey('Pax'))
}

export async function fetchSettings() {
  const records = await fetchTable('Settings')
  const map = {}
  records.forEach((r) => {
    const { Key, Value } = r.fields ?? {}
    if (Key) map[Key] = { value: Value, id: r.id }
  })
  return map
}

export async function fetchDayCards() {
  const records = await fetchTable('Day_Cards', null, false)
  const grouped = {}
  records.forEach((r) => {
    const f = r.fields ?? {}
    const dayId = f['\uFEFFDayId'] ?? f.DayId
    if (!dayId) return
    if (!grouped[dayId]) grouped[dayId] = []
    grouped[dayId].push({
      id: r.id,
      type: f.Type ?? 'attivita',
      transferVehicle: f.TransferVehicle ?? null,
      title: f.Title ?? '',
      city: f.City ?? '',
      from: f.From ?? '',
      to: f.To ?? '',
      departureTime: f.DepartureTime ?? '',
      arrivalTime: f.ArrivalTime ?? '',
      nota: f.Nota ?? null,
      alert: f.Alert ?? null,
      participation: f.Participation ?? null,
      booking: f.Booking ?? null,
      payment: f.Payment ?? null,
      price: f.Price ?? null,
      order: f.Order ?? 0,
      done: f.Done ?? false,
      participantIds: (() => { try { return JSON.parse(f.ParticipantIds ?? '[]') } catch { return [] } })(),
    })
  })
  Object.values(grouped).forEach((cards) => cards.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))
  return grouped
}

// ── Public writes ─────────────────────────────────────────────────────────────

async function airtableWrite(method, path, body) {
  const res = await fetch(`${BASE_URL}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message ?? `Airtable HTTP ${res.status}`)
  }
  return res.json()
}

function cardToFields(dayId, card, order) {
  return {
    DayId:           dayId,
    Type:            card.type ?? null,
    TransferVehicle: card.transferVehicle ?? null,
    Title:           card.title || null,
    City:            card.city || null,
    From:            card.from || null,
    To:              card.to || null,
    DepartureTime:   card.departureTime || null,
    ArrivalTime:     card.arrivalTime || null,
    Nota:            card.nota || null,
    Alert:           card.alert || null,
    Participation:   card.participation || null,
    Booking:         card.booking || null,
    Payment:         card.payment || null,
    Price:           card.price ?? null,
    Order:           order ?? 0,
  }
}

export async function createDayCard(dayId, card, order) {
  const json = await airtableWrite('POST', 'Day_Cards', {
    fields: cardToFields(dayId, card, order),
  })
  return json.id
}

export async function updateDayCard(airtableId, card) {
  await airtableWrite('PATCH', `Day_Cards/${airtableId}`, {
    fields: cardToFields(null, card, null),
  })
}

export async function deleteDayCard(airtableId) {
  const res = await fetch(`${BASE_URL}/Day_Cards/${airtableId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${API_KEY}` },
  })
  if (!res.ok) throw new Error(`Airtable HTTP ${res.status}`)
}

export async function createItineraryRecord(dayNumber) {
  const json = await airtableWrite('POST', 'Itinerary', {
    fields: { Day: dayNumber, Location: '', Activities: '', Overnight: '', Notes: '' },
  })
  localStorage.removeItem(cacheKey('Itinerary'))
  return json.id
}

export async function deleteItineraryRecord(airtableId) {
  const res = await fetch(`${BASE_URL}/Itinerary/${airtableId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${API_KEY}` },
  })
  if (!res.ok) throw new Error(`Airtable HTTP ${res.status}`)
  localStorage.removeItem(cacheKey('Itinerary'))
}

export async function updateDayCardAttendance(id, done, participantIds) {
  await airtableWrite('PATCH', `Day_Cards/${id}`, {
    fields: { Done: done, ParticipantIds: JSON.stringify(participantIds) },
  })
}

export async function updateExtraActivityAttendance(id, done, participantIds) {
  await airtableWrite('PATCH', `Extra_Activities/${id}`, {
    fields: { Done: done, ParticipantIds: JSON.stringify(participantIds) },
  })
}

export async function updateSetting(airtableId, value) {
  await airtableWrite('PATCH', `Settings/${airtableId}`, {
    fields: { Value: String(value) },
  })
}

// ── Last sync ─────────────────────────────────────────────────────────────────

export function getLastSync() {
  try {
    const raw = localStorage.getItem(cacheKey('Itinerary'))
    if (!raw) return null
    return new Date(JSON.parse(raw).ts)
  } catch { return null }
}
