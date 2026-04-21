import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import {
  fetchItinerary,
  fetchExtraActivities,
  fetchSettings,
  fetchDayCards,
  fetchPax,
  createDayCard,
  updateDayCard,
  deleteDayCard,
  createItineraryRecord,
  deleteItineraryRecord,
  createPaxRecord,
  deletePaxRecord,
  updateSetting,
  clearCache,
  getLastSync,
} from './services/airtableService'
import BottomNav from './components/BottomNav'
import ItineraryPage from './pages/ItineraryPage'
import FinancePage from './pages/FinancePage'
import InfoPage from './pages/InfoPage'
import { RefreshCw, Settings, X, Camera, Check, Loader2 } from 'lucide-react'

// ── Cloudinary upload ─────────────────────────────────────────────────────────
async function uploadAvatarToCloudinary(file) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
  const preset    = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
  if (!cloudName || !preset) return null
  const fd = new FormData()
  fd.append('file', file)
  fd.append('upload_preset', preset)
  const res  = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: fd })
  const data = await res.json()
  return data.secure_url ?? null
}

// ── Settings modal ────────────────────────────────────────────────────────────
function SettingsModal({ current, onSave, onClose }) {
  const [appName,   setAppName]   = useState(current.appName   ?? 'WeRoad HQ')
  const [tourName,  setTourName]  = useState(current.tourName  ?? '')
  const [initials,  setInitials]  = useState(current.initials  ?? 'W')
  const [avatarUrl, setAvatarUrl] = useState(current.avatarUrl ?? null)
  const [desc,      setDesc]      = useState(current.description ?? '')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  async function handlePhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
    const preset    = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    if (!cloudName || !preset) {
      alert("Configura VITE_CLOUDINARY_CLOUD_NAME e VITE_CLOUDINARY_UPLOAD_PRESET nel file .env per caricare foto.")
      return
    }
    setUploading(true)
    try {
      const url = await uploadAvatarToCloudinary(file)
      if (url) setAvatarUrl(url)
    } finally {
      setUploading(false)
    }
  }

  function submit() {
    onSave({
      appName:     appName.trim()  || 'WeRoad HQ',
      tourName:    tourName.trim() || null,
      initials:    initials.trim().slice(0, 2).toUpperCase() || 'W',
      avatarUrl,
      description: desc.trim(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-t-3xl md:rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-900">Impostazioni profilo</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="relative flex-shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt="avatar" className="w-16 h-16 rounded-2xl object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center">
                <span className="text-white font-black text-xl">{initials || 'W'}</span>
              </div>
            )}
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full shadow border border-gray-200 flex items-center justify-center disabled:opacity-60"
              title="Cambia foto"
            >
              {uploading
                ? <Loader2 size={11} className="text-gray-500 animate-spin" />
                : <Camera size={11} className="text-gray-500" />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
          </div>

          <div className="flex-1 space-y-2">
            <div>
              <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide">Iniziali (se nessuna foto)</label>
              <input
                value={initials}
                onChange={(e) => setInitials(e.target.value.toUpperCase().slice(0, 2))}
                maxLength={2}
                className="mt-1 w-20 text-sm rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 font-bold uppercase text-center"
              />
            </div>
            {avatarUrl && (
              <button
                onClick={() => setAvatarUrl(null)}
                className="text-xs text-red-400 hover:text-red-600 font-semibold"
              >
                Rimuovi foto
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide">Nome app</label>
            <input
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="WeRoad HQ"
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 font-semibold"
            />
          </div>
          <div>
            <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide">Nome viaggio</label>
            <input
              value={tourName}
              onChange={(e) => setTourName(e.target.value)}
              placeholder="Lascia vuoto per usare quello di Airtable"
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide">Descrizione</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Breve descrizione (opzionale)..."
              rows={2}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={submit} className="btn-primary flex-1 py-2.5 flex items-center justify-center gap-1.5">
            <Check size={15} />
            Salva
          </button>
          <button onClick={onClose} className="btn-ghost flex-1 py-2.5">Annulla</button>
        </div>
      </div>
    </div>
  )
}

// ── Avatar display ────────────────────────────────────────────────────────────
function AvatarDisplay({ initials, avatarUrl, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0 active:opacity-80 transition-opacity"
      title="Impostazioni profilo"
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-blue-600 flex items-center justify-center">
          <span className="text-white font-black text-xs">{initials || 'W'}</span>
        </div>
      )}
    </button>
  )
}

// ── Settings persistence ──────────────────────────────────────────────────────
const SETTINGS_KEY = 'weroad_profile_settings'

function loadProfileSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch { return {} }
}

function saveProfileSettings(data) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(data))
}

// ── Root component ────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab]   = useState('itinerary')
  const [itinerary, setItinerary]   = useState([])
  const [activities, setActivities] = useState([])
  const [settings, setSettings]     = useState({})
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [syncing, setSyncing]       = useState(false)
  const [lastSync, setLastSync]     = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const [dayEdits, setDayEdits]       = useState({})
  const [settingIds, setSettingIds]   = useState({})
  const [pax, setPax]                 = useState([])

  // Derive money pot cards from all day activities
  const moneyPotCards = useMemo(() => {
    return Object.entries(dayEdits)
      .flatMap(([dayId, day]) => {
        const dayRecord = itinerary.find((d) => d.id === dayId)
        return (day.extra ?? []).map((card) => ({
          ...card,
          dayId,
          dayNumber: dayRecord?.Day ?? null,
          dayLocation: dayRecord?.Location ?? null,
        }))
      })
      .filter((card) => card.payment === 'money_pot')
      .sort((a, b) => (a.dayNumber ?? 0) - (b.dayNumber ?? 0))
  }, [dayEdits, itinerary])

  // Profile state — persisted in localStorage
  const [profile, setProfile] = useState(() => ({
    appName:     'WeRoad HQ',
    tourName:    null,
    initials:    'W',
    avatarUrl:   null,
    description: '',
    ...loadProfileSettings(),
  }))

  function handleSaveProfile(next) {
    setProfile(next)
    saveProfileSettings(next)
    setSettingsOpen(false)
  }

  const loadData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      clearCache()
      setSyncing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    try {
      const [itin, acts, settRaw, cards, paxRecords] = await Promise.all([
        fetchItinerary(),
        fetchExtraActivities(),
        fetchSettings(),
        fetchDayCards(),
        fetchPax(),
      ])
      setItinerary(itin)
      setActivities(acts)
      setPax(paxRecords)

      // settings: { key: { value, id } } → split into values map and ids map
      const settValues = {}
      const settIds    = {}
      Object.entries(settRaw).forEach(([k, { value, id }]) => {
        settValues[k] = value
        settIds[k]    = id
      })
      setSettings(settValues)
      setSettingIds(settIds)

      // cards: { [dayId]: ActivityCard[] } → { [dayId]: { extra: [] } }
      const edits = {}
      Object.entries(cards).forEach(([dayId, list]) => {
        edits[dayId] = { extra: list }
      })
      setDayEdits(edits)

      setLastSync(getLastSync() ?? new Date())
    } catch (err) {
      setError(`Errore Airtable: ${err.message}`)
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // ── Airtable write handlers ───────────────────────────────────────────────

  async function handleAddCard(dayId, card) {
    const order = (dayEdits[dayId]?.extra?.length ?? 0)
    const airtableId = await createDayCard(dayId, card, order)
    const newCard = { ...card, id: airtableId }
    setDayEdits((prev) => ({
      ...prev,
      [dayId]: { extra: [...(prev[dayId]?.extra ?? []), newCard] },
    }))
  }

  async function handleEditCard(dayId, card) {
    await updateDayCard(card.id, card)
    setDayEdits((prev) => ({
      ...prev,
      [dayId]: {
        extra: (prev[dayId]?.extra ?? []).map((c) => c.id === card.id ? card : c),
      },
    }))
  }

  async function handleRemoveCard(dayId, cardId) {
    await deleteDayCard(cardId)
    setDayEdits((prev) => ({
      ...prev,
      [dayId]: { extra: (prev[dayId]?.extra ?? []).filter((c) => c.id !== cardId) },
    }))
  }

  async function handleAddDay() {
    const maxDay = itinerary.reduce((max, d) => Math.max(max, d.Day), 0)
    const dayNumber = maxDay + 1
    const airtableId = await createItineraryRecord(dayNumber)
    const newDay = { id: airtableId, Day: dayNumber, Location: '', Activities: '', Overnight: '', IsCritical: false, Notes: '' }
    setItinerary((prev) => [...prev, newDay])
  }

  async function handleRemoveDay(dayId) {
    await deleteItineraryRecord(dayId)
    setItinerary((prev) => prev.filter((d) => d.id !== dayId))
    setDayEdits((prev) => {
      const next = { ...prev }
      delete next[dayId]
      return next
    })
  }

  async function handleAddPax(nome, cognome) {
    const airtableId = await createPaxRecord(nome, cognome)
    setPax((prev) => [...prev, { id: airtableId, nome, cognome }])
  }

  async function handleRemovePax(id) {
    await deletePaxRecord(id)
    setPax((prev) => prev.filter((p) => p.id !== id))
  }

  async function handleStartDateChange(date) {
    const recordId = settingIds['start_date']
    if (recordId) await updateSetting(recordId, date)
    setSettings((prev) => ({ ...prev, start_date: date }))
  }

  const tourName = profile.tourName ?? settings.tour_name ?? 'WeRoad HQ'

  const formatSync = (d) => {
    if (!d) return null
    return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 max-w-lg md:max-w-none mx-auto relative">

      {/* ── Top Header ── */}
      <header className="bg-white border-b border-gray-100 px-4 pt-safe-top safe-top">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-2.5">
            <AvatarDisplay
              initials={profile.initials}
              avatarUrl={profile.avatarUrl}
              onClick={() => setSettingsOpen(true)}
            />
            <div>
              <p className="font-bold text-gray-900 text-sm leading-none">{profile.appName}</p>
              <p className="text-[10px] text-gray-400 leading-none mt-0.5 truncate max-w-[160px]">
                {loading ? 'Caricamento...' : tourName}
              </p>
              {profile.description && (
                <p className="text-[10px] text-gray-300 leading-none mt-0.5 truncate max-w-[160px]">
                  {profile.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
<button
              onClick={() => setSettingsOpen(true)}
              className="p-1.5 rounded-full bg-gray-100 active:bg-gray-200 transition-colors"
              title="Impostazioni"
            >
              <Settings size={15} className="text-gray-500" />
            </button>

            <button
              onClick={() => loadData(true)}
              disabled={syncing || loading}
              className="p-1.5 rounded-full bg-gray-100 active:bg-gray-200 disabled:opacity-40 transition-colors"
            >
              <RefreshCw
                size={15}
                className={`text-gray-500 ${syncing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {lastSync && !loading && (
          <div className="pb-1.5">
            <p className="text-[10px] text-gray-400 text-right">
              Aggiornato alle {formatSync(lastSync)}
            </p>
          </div>
        )}
      </header>

{/* ── Error banner ── */}
      {error && (
        <div className="mx-4 mt-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 flex items-center gap-2">
          <p className="text-xs text-red-700 flex-1">{error}</p>
          <button
            onClick={() => loadData(true)}
            className="text-xs font-semibold text-red-600 active:text-red-800"
          >
            Riprova
          </button>
        </div>
      )}

      {/* ── Page content ── */}
      <main className="flex-1 overflow-hidden">
        {activeTab === 'itinerary' && (
          <ItineraryPage
            itinerary={itinerary}
            settings={settings}
            loading={loading}
            dayEdits={dayEdits}
            onDayEditsChange={setDayEdits}
            onAddCard={handleAddCard}
            onEditCard={handleEditCard}
            onRemoveCard={handleRemoveCard}
            onAddDay={handleAddDay}
            onRemoveDay={handleRemoveDay}
            onStartDateChange={handleStartDateChange}
          />
        )}
        {activeTab === 'finance' && (
          <FinancePage
            activities={activities}
            settings={settings}
            loading={loading}
            moneyPotCards={moneyPotCards}
            pax={pax}
            onAddPax={handleAddPax}
            onRemovePax={handleRemovePax}
            onEditCard={handleEditCard}
          />
        )}
        {activeTab === 'info' && (
          <InfoPage settings={settings} />
        )}
      </main>

      {/* ── Bottom navigation ── */}
      <BottomNav active={activeTab} onChange={setActiveTab} />

      {/* ── Settings modal ── */}
      {settingsOpen && (
        <SettingsModal
          current={profile}
          onSave={handleSaveProfile}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  )
}
