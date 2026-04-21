import { useMemo, useState, useRef, useCallback, useEffect } from 'react'
import { AlertTriangle, Filter, BedDouble, Plus, MapPin, Calendar } from 'lucide-react'
import ItineraryCard, { ActivityForm, ActivityCard, computeCities } from '../components/ItineraryCard'

// ── Helpers ───────────────────────────────────────────────────────────────────
function parseDate(str) {
  if (!str) return null
  if (str instanceof Date) return isNaN(str) ? null : new Date(str)
  // YYYY-MM-DD → costruzione locale esplicita per evitare problemi timezone
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) return new Date(+isoMatch[1], +isoMatch[2] - 1, +isoMatch[3])
  // DD/MM/YYYY
  const itMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (itMatch) return new Date(+itMatch[3], +itMatch[2] - 1, +itMatch[1])
  return null
}

function getDayDate(startDate, dayNumber) {
  const d = parseDate(startDate)
  if (!d) return null
  d.setDate(d.getDate() + (dayNumber - 1))
  return d
}

function formatDateHeader(date) {
  if (!date || isNaN(date)) return ''
  return date.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })
}

function CityChips({ cities }) {
  if (!cities.length) return null
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {cities.map((city) => (
        <span key={city} className="flex items-center gap-1 bg-blue-50 border border-blue-100 rounded-full pl-2 pr-2.5 py-0.5">
          <MapPin size={9} className="text-blue-400 flex-shrink-0" />
          <span className="text-xs font-semibold text-blue-700">{city}</span>
        </span>
      ))}
    </div>
  )
}

// ── Desktop column cards stack ────────────────────────────────────────────────
function TrelloCards({ day, extraActivities, onAddActivity, onEditActivity, onRemoveActivity }) {
  const [addingActivity, setAddingActivity] = useState(false)

  return (
    <div className="space-y-2 pb-16">
      {extraActivities.map((item) => (
        <ActivityCard
          key={item.id}
          item={item}
          onEdit={onEditActivity}
          onRemove={() => onRemoveActivity(item.id)}
        />
      ))}

      {addingActivity ? (
        <ActivityForm
          onSubmit={(card) => { onAddActivity(card); setAddingActivity(false) }}
          onCancel={() => setAddingActivity(false)}
        />
      ) : (
        <button
          onClick={() => setAddingActivity(true)}
          className="w-full flex items-center gap-1.5 px-3 py-2.5 rounded-2xl border-2 border-dashed border-gray-200 text-xs text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-colors"
        >
          <Plus size={13} />
          Aggiungi card
        </button>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ItineraryPage({
  itinerary, settings = {}, loading,
  dayEdits = {}, onDayEditsChange,
  onAddCard, onEditCard, onRemoveCard, onAddDay, onRemoveDay, onStartDateChange,
}) {
  const [filter, setFilter]             = useState('all')
  const [startDate, setStartDate]       = useState(() => settings.start_date ?? new Date().toISOString().slice(0, 10))
  const [localItinerary, setLocalItinerary] = useState([])

  function setDayEdits(updater) {
    onDayEditsChange((prev) => typeof updater === 'function' ? updater(prev) : updater)
  }

  function handleStartDateChange(date) {
    setStartDate(date)
    onStartDateChange?.(date)
  }

  useEffect(() => {
    setLocalItinerary(itinerary)
  }, [itinerary])

  useEffect(() => {
    if (settings.start_date) setStartDate(settings.start_date)
  }, [settings.start_date])

  // Desktop drag-to-scroll
  const scrollRef  = useRef(null)
  const dragging   = useRef(false)
  const startX     = useRef(0)
  const scrollLeft = useRef(0)

  const onMouseDown = useCallback((e) => {
    dragging.current    = true
    startX.current      = e.pageX - scrollRef.current.offsetLeft
    scrollLeft.current  = scrollRef.current.scrollLeft
    scrollRef.current.style.cursor     = 'grabbing'
    scrollRef.current.style.userSelect = 'none'
  }, [])

  const onMouseMove = useCallback((e) => {
    if (!dragging.current) return
    e.preventDefault()
    const x    = e.pageX - scrollRef.current.offsetLeft
    const walk = (x - startX.current) * 1.2
    scrollRef.current.scrollLeft = scrollLeft.current - walk
  }, [])

  const onMouseUp = useCallback(() => {
    dragging.current = false
    if (scrollRef.current) {
      scrollRef.current.style.cursor     = 'grab'
      scrollRef.current.style.userSelect = ''
    }
  }, [])

  const criticalCount = useMemo(
    () => localItinerary.filter((d) => (dayEdits[d.id]?.extra ?? []).some((c) => c.alert)).length,
    [localItinerary, dayEdits]
  )

  const displayed = filter === 'critical'
    ? localItinerary.filter((d) => (dayEdits[d.id]?.extra ?? []).some((c) => c.alert))
    : localItinerary

  // ── Day management ──
  function addDay() {
    onAddDay?.()
  }

  function removeDay(dayId) {
    onRemoveDay?.(dayId)
  }

  // ── Activity edit helpers ──
  function getExtra(day) {
    return dayEdits[day.id]?.extra ?? []
  }

  function addActivity(dayId, card) {
    onAddCard?.(dayId, card)
  }

  function editActivity(dayId, updated) {
    onEditCard?.(dayId, updated)
  }

  function removeActivity(dayId, cardId) {
    onRemoveCard?.(dayId, cardId)
  }

  // ── Sub-header ──
  const subHeader = (
    <div className="px-4 pt-4 pb-2 flex-shrink-0 space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Programma</p>
          <h2 className="text-lg font-bold text-gray-900">{localItinerary.length} giorni</h2>
        </div>
        <div className="flex items-center gap-2">
        </div>
      </div>

      <div className="flex md:inline-flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2 border border-gray-100">
        <Calendar size={14} className="text-gray-400 flex-shrink-0" />
        <span className="text-xs text-gray-500">Inizio viaggio:</span>
        <input
          type="date"
          value={startDate}
          onChange={(e) => handleStartDateChange(e.target.value)}
          className="flex-1 md:flex-none text-xs font-semibold text-gray-800 bg-transparent outline-none"
        />
        {localItinerary.length > 0 && (() => {
          const end = parseDate(startDate)
          if (!end || isNaN(end)) return null
          end.setDate(end.getDate() + localItinerary.length - 1)
          return (
            <>
              <span className="text-gray-300 mx-1">·</span>
              <span className="text-xs text-gray-500">Fine viaggio:</span>
              <span className="text-xs font-semibold text-gray-800">
                {end.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </>
          )
        })()}
      </div>
    </div>
  )

  const skeleton = (
    <div className="space-y-3 mt-2">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex gap-3 animate-pulse">
          <div className="w-10 flex justify-center">
            <div className="w-9 h-9 rounded-full bg-gray-200" />
          </div>
          <div className="flex-1 h-16 rounded-2xl bg-gray-200" />
        </div>
      ))}
    </div>
  )

  return (
    <div className="flex flex-col h-full">
      {subHeader}

      {/* ── Mobile: timeline ── */}
      <div className="md:hidden flex-1 overflow-y-auto no-scrollbar px-4 pb-24">
        {loading ? skeleton : displayed.length === 0 && filter !== 'all' ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-sm">Nessun giorno da mostrare</p>
          </div>
        ) : (
          <div className="mt-2">
            {displayed.map((day, i) => (
              <ItineraryCard
                key={day.id ?? day.Day}
                day={day}
                isFirst={i === 0}
                isLast={i === displayed.length - 1}
                date={getDayDate(startDate, day.Day)}
                extraActivities={getExtra(day)}
                onAddActivity={(card) => addActivity(day.id, card)}
                onEditActivity={(card) => editActivity(day.id, card)}
                onRemoveActivity={(cardId) => removeActivity(day.id, cardId)}
                onRemoveDay={() => removeDay(day.id)}
              />
            ))}

            {/* ── Add day button (mobile, appended to timeline) ── */}
            {filter === 'all' && (
              <div className="flex gap-3 mb-4">
                <div className="flex flex-col items-center flex-shrink-0 w-10">
                  <div className="w-px flex-1 bg-gray-200" style={{ minHeight: 12 }} />
                  <button
                    onClick={addDay}
                    className="w-9 h-9 rounded-full bg-gray-50 border-2 border-dashed border-gray-300 flex items-center justify-center hover:bg-blue-50 hover:border-blue-300 transition-colors"
                  >
                    <Plus size={16} className="text-gray-400" />
                  </button>
                  <div className="w-px flex-1 bg-transparent" style={{ minHeight: 12 }} />
                </div>
                <div className="flex-1 flex items-center pt-1">
                  <button
                    onClick={addDay}
                    className="text-xs text-gray-400 hover:text-blue-500 font-semibold transition-colors py-1"
                  >
                    Aggiungi giorno
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Desktop: Trello (drag to scroll) ── */}
      <div
        ref={scrollRef}
        className="hidden md:flex flex-1 overflow-x-auto gap-4 px-4 pb-6 pt-2 items-start select-none"
        style={{ cursor: 'grab' }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {loading ? (
          <div className="flex gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex-shrink-0 w-[340px] h-32 rounded-2xl bg-gray-200 animate-pulse" />
            ))}
          </div>
        ) : displayed.length === 0 && filter !== 'all' ? (
          <div className="text-center py-16 text-gray-400 w-full">
            <p className="text-sm">Nessun giorno da mostrare</p>
          </div>
        ) : (
          <>
            {displayed.map((day) => {
              const extra      = getExtra(day)
              const isCritical = extra.some((c) => c.alert)
              const cities     = computeCities(extra)
              const dateStr    = formatDateHeader(getDayDate(startDate, day.Day))
              return (
                <div key={day.id ?? day.Day} className="flex-shrink-0 w-[340px] overflow-y-auto max-h-full no-scrollbar">
                  {/* Column header */}
                  <div className="sticky top-0 z-10 bg-white pb-1">
                  <div className="rounded-xl px-3 py-2.5 bg-blue-50">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 bg-blue-600 text-white">
                        {day.Day}
                      </span>
                      <span className="font-bold text-sm truncate flex-1 text-gray-900">
                        {dateStr}
                      </span>
                      <button
                        onClick={() => removeDay(day.id)}
                        className="p-1 rounded-full hover:bg-red-100 transition-colors flex-shrink-0"
                        title="Rimuovi giorno"
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <Plus size={13} className="text-gray-300 hover:text-red-400 rotate-45 transition-colors" />
                      </button>
                    </div>
                    <CityChips cities={cities} />
                  </div>
                  </div>

                  <TrelloCards
                    day={day}
                    extraActivities={extra}
                    onAddActivity={(card) => addActivity(day.id, card)}
                    onEditActivity={(card) => editActivity(day.id, card)}
                    onRemoveActivity={(cardId) => removeActivity(day.id, cardId)}
                  />
                </div>
              )
            })}

            {/* ── Add day column (desktop) ── */}
            {filter === 'all' && (
              <div className="flex-shrink-0 w-[300px]" onMouseDown={(e) => e.stopPropagation()}>
                <button
                  onClick={addDay}
                  className="w-full flex flex-col items-center justify-center gap-2 py-8 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-blue-300 hover:text-blue-500 hover:bg-blue-50/50 transition-colors"
                >
                  <Plus size={22} />
                  <span className="text-xs font-semibold">Aggiungi giorno</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
