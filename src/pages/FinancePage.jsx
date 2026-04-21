import { useState, useMemo, useEffect, useRef } from 'react'
import { updateDayCardAttendance, updateExtraActivityAttendance } from '../services/airtableService'
import {
  Wallet, Users, Plus, Trash2,
  CheckCircle2, AlertCircle,
  Edit2, Check, X, Car, Plane, Zap, BedDouble, Map,
} from 'lucide-react'
import { ACTIVITY_TYPES, PARTICIPATION_OPTIONS, BOOKING_OPTIONS, ActivityForm } from '../components/ItineraryCard'

// ── Helpers ───────────────────────────────────────────────────────────────────
let _uid = 0
function uid() { return ++_uid }

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors duration-200
        ${checked ? 'bg-emerald-500' : 'bg-gray-200'}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform duration-200
        ${checked ? 'translate-x-5' : 'translate-x-0'}`}
      />
    </button>
  )
}

// ── Pax row ───────────────────────────────────────────────────────────────────
function PaxRow({ pax, onRemove }) {
  return (
    <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5">
      <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
        <span className="text-xs font-bold text-blue-600">
          {pax.nome.charAt(0).toUpperCase()}
        </span>
      </div>
      <span className="flex-1 text-sm font-medium text-gray-900">
        {pax.nome} {pax.cognome}
      </span>
      <button
        onClick={() => onRemove(pax.id)}
        className="p-1 rounded-lg active:bg-gray-200 transition-colors"
      >
        <Trash2 size={14} className="text-gray-400" />
      </button>
    </div>
  )
}

// ── Activity card (cassa) ─────────────────────────────────────────────────────
function ActivityCassaCard({ activity, paxList, done, participants, onToggleDone, onTogglePax, onEdit, onDelete }) {
  const [editing, setEditing]   = useState(false)
  const [openPax, setOpenPax]   = useState(false)
  const [draftName, setDraftName]     = useState(activity.Name)
  const [draftLocation, setDraftLoc]  = useState(activity.Location ?? '')
  const [draftPrice, setDraftPrice]   = useState(String(activity.Price ?? 0))

  const partCount  = participants.size
  const totalCount = paxList.length

  function commitEdit() {
    const name  = draftName.trim()
    const price = parseFloat(draftPrice) || 0
    if (!name) return
    onEdit({ ...activity, Name: name, Location: draftLocation.trim(), Price: price })
    setEditing(false)
  }

  function cancelEdit() {
    setDraftName(activity.Name)
    setDraftLoc(activity.Location ?? '')
    setDraftPrice(String(activity.Price ?? 0))
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="card p-4 space-y-2.5">
        <input
          autoFocus
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="Nome attività"
          className="w-full text-sm rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
        />
        <div className="flex gap-2">
          <input
            value={draftLocation}
            onChange={(e) => setDraftLoc(e.target.value)}
            placeholder="Città / Luogo"
            className="flex-1 text-sm rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
          />
          <div className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 bg-white w-28">
            <input
              type="number"
              min="0"
              value={draftPrice}
              onChange={(e) => setDraftPrice(e.target.value)}
              className="flex-1 text-sm outline-none bg-transparent w-full"
            />
            <span className="text-xs text-gray-400">€</span>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={commitEdit} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
            <Check size={12} /> Salva
          </button>
          <button onClick={cancelEdit} className="btn-ghost text-xs py-1.5 px-3">Annulla</button>
        </div>
      </div>
    )
  }

  return (
    <div className={`card overflow-hidden ${done ? 'border-emerald-200' : ''}`}>
      {/* Header row */}
      <div className="flex items-center gap-3 p-4">
        <button onClick={() => onToggleDone(activity.id)} className="flex-shrink-0">
          {done
            ? <CheckCircle2 size={22} className="text-emerald-500" />
            : <div className="w-[22px] h-[22px] rounded-full border-2 border-gray-300" />}
        </button>

        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold leading-tight ${done ? 'text-emerald-800' : 'text-gray-900'}`}>
            {activity.Name}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            {activity.Location && <span className="text-xs text-gray-400">{activity.Location}</span>}
            <span className="text-xs font-semibold text-blue-600">{activity.Price} €</span>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {done && totalCount > 0 && (
            <button
              onClick={() => setOpenPax((v) => !v)}
              className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-lg active:bg-gray-200"
            >
              {partCount}/{totalCount}
            </button>
          )}
          <button onClick={() => setEditing(true)} className="p-1 rounded-lg active:bg-gray-100 transition-colors">
            <Edit2 size={13} className="text-gray-400" />
          </button>
          <button onClick={() => onDelete(activity.id)} className="p-1 rounded-lg active:bg-gray-100 transition-colors">
            <Trash2 size={13} className="text-gray-400" />
          </button>
        </div>
      </div>

      {/* Pax checklist */}
      {done && totalCount > 0 && openPax && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-2">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Chi ha partecipato?</p>
          {paxList.map((pax) => {
            const checked = participants.has(pax.id)
            return (
              <div key={pax.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50">
                <span className={`text-sm ${checked ? 'text-emerald-800 font-medium' : 'text-gray-600'}`}>
                  {pax.nome} {pax.cognome}
                </span>
                <Toggle checked={checked} onChange={() => onTogglePax(activity.id, pax.id)} />
              </div>
            )
          })}
          <button onClick={() => setOpenPax(false)} className="btn-primary w-full text-xs py-2 mt-1 flex items-center justify-center gap-1">
            <Check size={12} /> Salva
          </button>
        </div>
      )}
    </div>
  )
}

// ── Add activity form ─────────────────────────────────────────────────────────
function AddActivityForm({ onSubmit, onCancel }) {
  const [name, setName]       = useState('')
  const [location, setLoc]    = useState('')
  const [price, setPrice]     = useState('')

  function submit() {
    const n = name.trim()
    if (!n) return
    onSubmit({ id: `local-${uid()}`, Name: n, Location: location.trim(), Price: parseFloat(price) || 0 })
  }

  return (
    <div className="card p-4 space-y-2.5">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Nuova attività</p>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder="Nome attività"
        className="w-full text-sm rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
      />
      <div className="flex gap-2">
        <input
          value={location}
          onChange={(e) => setLoc(e.target.value)}
          placeholder="Città / Luogo"
          className="flex-1 text-sm rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
        />
        <div className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 bg-white w-28">
          <input
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0"
            className="flex-1 text-sm outline-none bg-transparent"
          />
          <span className="text-xs text-gray-400">€</span>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={submit} className="btn-primary text-xs py-1.5 px-3">Aggiungi</button>
        <button onClick={onCancel} className="btn-ghost text-xs py-1.5 px-3">Annulla</button>
      </div>
    </div>
  )
}

// ── Cassa comune card (da itinerario) ───────────────────────────────────────────
function MoneyPotCard({ card, paxList, done, participants, onToggleDone, onTogglePax, onEdit }) {
  const [editing, setEditing] = useState(false)
  const [openPax, setOpenPax] = useState(false)
  const isTransport = card.type === 'transfer' || card.type === 'volo'
  const label = isTransport
    ? [card.from, card.to].filter(Boolean).join(' → ') || card.type
    : card.title || card.type

  const cfg           = ACTIVITY_TYPES[card.type] ?? ACTIVITY_TYPES.attivita
  const { Icon, badge, icon } = cfg
  const participation = PARTICIPATION_OPTIONS.find((o) => o.value === card.participation)
  const booking       = BOOKING_OPTIONS.find((o) => o.value === card.booking)
  const partCount     = participants.size
  const totalCount    = paxList.length

  if (editing) {
    return (
      <div className="card p-3">
        <ActivityForm
          initial={card}
          onSubmit={(updated) => { onEdit({ ...updated, id: card.id, dayId: card.dayId }); setEditing(false) }}
          onCancel={() => setEditing(false)}
        />
      </div>
    )
  }

  return (
    <div className={`card overflow-hidden ${done ? 'border-emerald-200' : ''}`}>
      <div className="flex items-center gap-3 p-4">
        <button onClick={() => onToggleDone(card.id)} className="flex-shrink-0">
          {done
            ? <CheckCircle2 size={22} className="text-emerald-500" />
            : <div className="w-[22px] h-[22px] rounded-full border-2 border-gray-300" />}
        </button>

        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${icon}`}>
          <Icon size={14} />
        </div>

        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold leading-tight ${done ? 'text-emerald-800' : 'text-gray-900'}`}>
            {label}
          </p>
          {card.city && <p className="text-xs text-gray-400 mt-0.5">{card.city}</p>}
          <div className="flex flex-wrap gap-1 mt-1">
            {participation && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${participation.chip}`}>
                {participation.label}
              </span>
            )}
            {booking && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${booking.chip}`}>
                {booking.label}
              </span>
            )}
            {card.price != null && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold border bg-orange-50 text-orange-600 border-orange-200">
                {card.price} € / pax
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {done && totalCount > 0 && (
            <button
              onClick={() => setOpenPax((v) => !v)}
              className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-lg active:bg-gray-200"
            >
              {partCount}/{totalCount}
            </button>
          )}
          <button onClick={() => setEditing(true)} className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
            <Edit2 size={13} className="text-gray-400" />
          </button>
        </div>
      </div>

      {done && totalCount > 0 && openPax && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-2">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Chi ha partecipato?</p>
          {paxList.map((pax) => {
            const checked = participants.has(pax.id)
            return (
              <div key={pax.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50">
                <span className={`text-sm ${checked ? 'text-emerald-800 font-medium' : 'text-gray-600'}`}>
                  {pax.nome} {pax.cognome}
                </span>
                <Toggle checked={checked} onChange={() => onTogglePax(card.id, pax.id)} />
              </div>
            )
          })}
          <button onClick={() => setOpenPax(false)} className="btn-primary w-full text-xs py-2 mt-1 flex items-center justify-center gap-1">
            <Check size={12} /> Salva
          </button>
        </div>
      )}
    </div>
  )
}

// ── Sub-tab pill ──────────────────────────────────────────────────────────────
function SubTab({ label, active, badge, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-semibold transition-colors
        ${active ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 active:text-gray-700'}`}
    >
      {label}
      {badge != null && badge > 0 && (
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full
          ${active ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-500'}`}>
          {badge}
        </span>
      )}
    </button>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function FinancePage({ activities: propsActivities, settings, loading, moneyPotCards = [], pax = [], onAddPax, onRemovePax, onEditCard }) {
  const [potAmount, setPotAmount]               = useState(() => parseFloat(settings.money_pot_budget ?? 200))
  const [subTab, setSubTab]                     = useState('attivita')
  const [nomeInput, setNomeInput]               = useState('')
  const [cognomeInput, setCognomeInput]         = useState('')
  const [activityDone, setActivityDone]         = useState({})
  const [activityParticipants, setParticipants] = useState({})

  // Local activities (starts with props, user can add/edit/delete)
  const [localActivities, setLocalActivities]   = useState(null) // null = not yet initialized
  const [addingActivity, setAddingActivity]     = useState(false)

  // Initialize localActivities once propsActivities loads
  const activities = localActivities ?? propsActivities

  // Inizializza done e partecipanti da Airtable (una volta sola al caricamento dati)
  const initialized = useRef(false)
  useEffect(() => {
    if (initialized.current) return
    const hasData = moneyPotCards.length > 0 || propsActivities.length > 0
    if (!hasData) return
    initialized.current = true
    const done = {}
    const participants = {}
    moneyPotCards.forEach((card) => {
      if (card.done) done[card.id] = true
      if (card.participantIds?.length) participants[card.id] = new Set(card.participantIds)
    })
    propsActivities.forEach((act) => {
      if (act.Done) done[act.id] = true
      if (act.ParticipantIds) {
        try { participants[act.id] = new Set(JSON.parse(act.ParticipantIds)) } catch {}
      }
    })
    setActivityDone(done)
    setParticipants(participants)
  }, [moneyPotCards, propsActivities])

  // ── Pax management ──
  function addPax() {
    const nome    = nomeInput.trim()
    const cognome = cognomeInput.trim()
    if (!nome) return
    onAddPax?.(nome, cognome)
    setNomeInput('')
    setCognomeInput('')
  }

  function removePax(id) {
    onRemovePax?.(id)
    setParticipants((prev) => {
      const next = { ...prev }
      Object.keys(next).forEach((actId) => {
        const s = new Set(next[actId])
        s.delete(id)
        next[actId] = s
      })
      return next
    })
  }

  // ── Activity management ──
  function isMoneyPotCard(actId) {
    return moneyPotCards.some((c) => c.id === actId)
  }

  function saveAttendance(actId, done, participantIds) {
    if (isMoneyPotCard(actId)) {
      updateDayCardAttendance(actId, done, participantIds)
    } else {
      updateExtraActivityAttendance(actId, done, participantIds)
    }
  }

  function toggleDone(actId) {
    const newDone = !activityDone[actId]
    const ids = [...(activityParticipants[actId] ?? new Set())]
    setActivityDone((prev) => ({ ...prev, [actId]: newDone }))
    saveAttendance(actId, newDone, ids)
  }

  function togglePax(actId, paxId) {
    const set = new Set(activityParticipants[actId] ?? [])
    if (set.has(paxId)) set.delete(paxId)
    else set.add(paxId)
    const ids = [...set]
    setParticipants((prev) => ({ ...prev, [actId]: set }))
    saveAttendance(actId, activityDone[actId] ?? false, ids)
  }

  function addActivity(act) {
    setLocalActivities((prev) => [...(prev ?? propsActivities), act])
    setAddingActivity(false)
  }

  function editActivity(updated) {
    setLocalActivities((prev) =>
      (prev ?? propsActivities).map((a) => a.id === updated.id ? updated : a)
    )
  }

  function deleteActivity(id) {
    setLocalActivities((prev) => (prev ?? propsActivities).filter((a) => a.id !== id))
    setActivityDone((prev) => { const n = { ...prev }; delete n[id]; return n })
    setParticipants((prev) => { const n = { ...prev }; delete n[id]; return n })
  }

  // ── Refund calculation (solo attività con Price definito) ──
  const refunds = useMemo(() => {
    return pax.map((pax) => {
      const total = activities.reduce((sum, act) => {
        if (!activityDone[act.id]) return sum
        const parts = activityParticipants[act.id] ?? new Set()
        if (!parts.has(pax.id)) return sum + (act.Price ?? 0)
        return sum
      }, 0)
      return { pax, total }
    }).filter((r) => r.total > 0)
  }, [pax, activities, activityDone, activityParticipants])

  const totalPool = pax.length * potAmount
  const doneCount = Object.values(activityDone).filter(Boolean).length

  // Quanto è stato "consumato" dalla cassa: price × pax totali per ogni attività fatta
  // (anche i non-partecipanti contano perché vengono rimborsati e quei soldi escono dalla cassa)
  const totalSpent = useMemo(() => {
    let spent = 0
    moneyPotCards.forEach((card) => {
      if (activityDone[card.id] && card.price != null) spent += card.price * pax.length
    })
    activities.forEach((act) => {
      if (activityDone[act.id] && act.Price != null) spent += act.Price * pax.length
    })
    return spent
  }, [moneyPotCards, activities, activityDone, pax.length])

  const remaining = totalPool - totalSpent
  const remainingPerPax = pax.length > 0 ? remaining / pax.length : 0

  return (
    <div className="flex flex-col h-full">

      {/* ── Header ── */}
      <div className="px-4 pt-4 pb-3 flex-shrink-0 max-w-lg md:mx-auto w-full">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Finanze</p>
            <h2 className="text-lg font-bold text-gray-900">Cassa Comune</h2>
          </div>
          <div className="flex items-center gap-2 bg-blue-50 rounded-xl px-3 py-2">
            <Wallet size={14} className="text-blue-600 flex-shrink-0" />
            <input
              type="number"
              min="0"
              value={potAmount}
              onChange={(e) => setPotAmount(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-16 bg-transparent font-bold text-blue-700 text-right outline-none"
            />
            <span className="text-xs text-gray-400">€ / pax</span>
          </div>
        </div>

        {pax.length > 0 && (
          <div className="space-y-2 mb-3">
            <div className="flex items-center justify-between bg-blue-50 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Users size={13} className="text-blue-500" />
                <span className="text-xs text-blue-700 font-medium">{pax.length} pax</span>
              </div>
              <span className="text-sm font-black text-blue-600">Pool: {totalPool} €</span>
            </div>
            {totalSpent > 0 && (
              <div className={`flex items-center justify-between rounded-xl px-3 py-2 ${remaining >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
                <div className="space-y-0.5">
                  <p className={`text-[10px] font-semibold uppercase tracking-wide ${remaining >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    Rimanente in cassa
                  </p>
                  <p className={`text-xs ${remaining >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {remainingPerPax % 1 === 0 ? remainingPerPax : remainingPerPax.toFixed(2)} € / pax
                  </p>
                </div>
                <span className={`text-xl font-black ${remaining >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {remaining % 1 === 0 ? remaining : remaining.toFixed(2)} €
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          <SubTab
            label="Attività"
            active={subTab === 'attivita'}
            badge={doneCount}
            onClick={() => setSubTab('attivita')}
          />
          <SubTab
            label="Partecipanti"
            active={subTab === 'partecipanti'}
            badge={pax.length}
            onClick={() => setSubTab('partecipanti')}
          />
        </div>
      </div>

      {/* ── Tab: Partecipanti ── */}
      {subTab === 'partecipanti' && (
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-6 max-w-lg md:mx-auto w-full">
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="Nome"
              value={nomeInput}
              onChange={(e) => setNomeInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addPax()}
              className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400 bg-white"
            />
            <input
              type="text"
              placeholder="Cognome"
              value={cognomeInput}
              onChange={(e) => setCognomeInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addPax()}
              className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400 bg-white"
            />
            <button
              onClick={addPax}
              disabled={!nomeInput.trim()}
              className="p-2 rounded-xl bg-blue-600 text-white active:bg-blue-700 disabled:opacity-40 transition-colors flex-shrink-0"
            >
              <Plus size={18} />
            </button>
          </div>

          {pax.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">
              Nessun partecipante aggiunto
            </p>
          ) : (
            <div className="space-y-2">
              {pax.map((p) => (
                <PaxRow key={p.id} pax={p} onRemove={removePax} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Attività ── */}
      {subTab === 'attivita' && (
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24 max-w-lg md:mx-auto w-full">

          {pax.length === 0 && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 mb-4">
              <AlertCircle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">
                Aggiungi prima i partecipanti per poter flaggare le presenze.
              </p>
            </div>
          )}

          {/* Add activity button / form */}
          {addingActivity ? (
            <div className="mb-3">
              <AddActivityForm
                onSubmit={addActivity}
                onCancel={() => setAddingActivity(false)}
              />
            </div>
          ) : (
            <button
              onClick={() => setAddingActivity(true)}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 mb-3 rounded-xl border-2 border-dashed border-gray-200 text-xs text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-colors"
            >
              <Plus size={14} />
              Aggiungi attività
            </button>
          )}

          {/* ── Cassa comune da itinerario ── */}
          {moneyPotCards.length > 0 && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Map size={13} className="text-orange-500" />
                <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide">
                  Da itinerario · Cassa comune
                </p>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-600">
                  {moneyPotCards.length}
                </span>
              </div>
              <div className="space-y-3">
                {moneyPotCards.map((card, i) => {
                  const prevCard = moneyPotCards[i - 1]
                  const showHeader = i === 0 || card.dayId !== prevCard?.dayId
                  return (
                    <div key={card.id}>
                      {showHeader && (() => {
                        let dateStr = null
                        if (settings.start_date && card.dayNumber != null) {
                          const [y, m, d] = settings.start_date.split('-').map(Number)
                          const date = new Date(y, m - 1, d + card.dayNumber - 1)
                          dateStr = date.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })
                        }
                        return (
                          <div className="flex items-center gap-2 mb-2 mt-1">
                            <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                              {card.dayNumber}
                            </span>
                            <span className="text-xs font-semibold text-gray-600">
                              {card.dayLocation || `Giorno ${card.dayNumber}`}
                            </span>
                            {dateStr && (
                              <span className="text-xs text-gray-400">{dateStr}</span>
                            )}
                          </div>
                        )
                      })()}
                      <MoneyPotCard
                        card={card}
                        paxList={pax}
                        done={Boolean(activityDone[card.id])}
                        participants={activityParticipants[card.id] ?? new Set()}
                        onToggleDone={toggleDone}
                        onTogglePax={togglePax}
                        onEdit={(updated) => onEditCard?.(updated.dayId, updated)}
                      />
                    </div>
                  )
                })}
              </div>
              {activities.length > 0 && <div className="border-t border-gray-100 mt-4 mb-1" />}
            </div>
          )}

          {/* ── Extra activities (da Airtable / aggiunte manualmente) ── */}
          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-16 rounded-2xl bg-gray-200 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {activities.map((act) => (
                <ActivityCassaCard
                  key={act.id}
                  activity={act}
                  paxList={pax}
                  done={Boolean(activityDone[act.id])}
                  participants={activityParticipants[act.id] ?? new Set()}
                  onToggleDone={toggleDone}
                  onTogglePax={togglePax}
                  onEdit={editActivity}
                  onDelete={deleteActivity}
                />
              ))}
            </div>
          )}

          {/* Rimborsi */}
          {refunds.length > 0 && (
            <div className="card overflow-hidden mt-4">
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Wallet size={16} className="text-emerald-600" />
                  <span className="font-semibold text-sm text-gray-900">Rimborsi da restituire</span>
                  <span className="badge-green">{refunds.length}</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Pax che non hanno partecipato a tutte le attività effettuate.
                </p>
              </div>
              <div className="p-4 space-y-2">
                {refunds.map(({ pax, total }) => (
                  <div
                    key={pax.id}
                    className="flex items-center justify-between bg-emerald-50 rounded-xl px-3 py-2.5 border border-emerald-100"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-emerald-200 flex items-center justify-center">
                        <span className="text-xs font-bold text-emerald-700">
                          {pax.nome.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        {pax.nome} {pax.cognome}
                      </span>
                    </div>
                    <span className="font-bold text-emerald-600 text-base">{total} €</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm pt-2 border-t border-gray-100">
                  <span className="font-bold text-gray-700">Totale rimborsi</span>
                  <span className="font-bold text-emerald-600">
                    {refunds.reduce((s, r) => s + r.total, 0)} €
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  )
}
