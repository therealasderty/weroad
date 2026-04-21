import { useState } from 'react'
import {
  BedDouble, AlertTriangle, ChevronDown, ChevronUp,
  Plus, X, Car, Train, Plane, Zap, Bell, MapPin, ArrowRight, Clock,
  Edit2, Check, FileText,
} from 'lucide-react'

// ── Activity types ────────────────────────────────────────────────────────────
export const ACTIVITY_TYPES = {
  attivita: { label: 'Attività',  Icon: Zap,       badge: 'bg-blue-100 text-blue-700',     icon: 'bg-blue-100 text-blue-600',     borderLeft: 'border-l-blue-300'   },
  transfer: { label: 'Transfer',  Icon: Car,        badge: 'bg-orange-100 text-orange-700', icon: 'bg-orange-100 text-orange-600', borderLeft: 'border-l-orange-300' },
  volo:     { label: 'Volo',      Icon: Plane,      badge: 'bg-sky-100 text-sky-700',       icon: 'bg-sky-100 text-sky-600',       borderLeft: 'border-l-sky-300'    },
  pernotto: { label: 'Pernotto',  Icon: BedDouble,  badge: 'bg-purple-100 text-purple-700', icon: 'bg-purple-100 text-purple-600', borderLeft: 'border-l-purple-300' },
}

// ── Metadata options ──────────────────────────────────────────────────────────
export const PARTICIPATION_OPTIONS = [
  { value: 'mandatory',        label: 'Obbligatoria',           chip: 'bg-red-100 text-red-700 border-red-200'         },
  { value: 'highly_suggested', label: 'Fortemente consigliata', chip: 'bg-purple-100 text-purple-700 border-purple-200' },
  { value: 'suggested',        label: 'Consigliata',            chip: 'bg-blue-100 text-blue-700 border-blue-200'       },
]

export const BOOKING_OPTIONS = [
  { value: 'pre_booked',   label: 'Prenotata',           chip: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { value: 'to_be_booked', label: 'Da prenotare',        chip: 'bg-amber-100 text-amber-700 border-amber-200'       },
  { value: 'no_booking',   label: 'Nessuna prenotazione', chip: 'bg-gray-100 text-gray-500 border-gray-200'          },
]

export const PAYMENT_OPTIONS = [
  { value: 'prepaid_weroad', label: 'Prepagato WeRoad', chip: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  { value: 'money_pot',      label: 'Cassa comune',     chip: 'bg-orange-100 text-orange-700 border-orange-200'  },
]

// ── Chip selector row ─────────────────────────────────────────────────────────
function ChipSelector({ options, value, onChange }) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(value === opt.value ? null : opt.value)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors
            ${value === opt.value
              ? opt.chip
              : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

// ── Display chips (read-only) ─────────────────────────────────────────────────
function MetaChips({ participation, booking, payment }) {
  const p = PARTICIPATION_OPTIONS.find((o) => o.value === participation)
  const b = BOOKING_OPTIONS.find((o) => o.value === booking)
  const py = PAYMENT_OPTIONS.find((o) => o.value === payment)
  if (!p && !b && !py) return null
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {p  && <span className={`px-1.5 py-px rounded-full text-[9px] font-medium opacity-60 ${p.chip}`}>{p.label}</span>}
      {b  && <span className={`px-1.5 py-px rounded-full text-[9px] font-medium opacity-60 ${b.chip}`}>{b.label}</span>}
      {py && <span className={`px-1.5 py-px rounded-full text-[9px] font-medium opacity-60 ${py.chip}`}>{py.label}</span>}
    </div>
  )
}

// ── Compute cities from activities ────────────────────────────────────────────
export function computeCities(extraActivities) {
  const cities = extraActivities.flatMap((card) => {
    if (card.type === 'transfer' || card.type === 'volo') {
      return [card.from, card.to].filter(Boolean)
    }
    return [card.city].filter(Boolean)
  })
  return [...new Set(cities)]
}

// ── Read-only city chips ──────────────────────────────────────────────────────
function CityChips({ cities }) {
  if (!cities.length) return null
  return (
    <div className="flex flex-wrap gap-1">
      {cities.map((city) => (
        <span key={city} className="flex items-center gap-1 bg-blue-50 border border-blue-100 rounded-full pl-2 pr-2.5 py-0.5">
          <MapPin size={9} className="text-blue-400 flex-shrink-0" />
          <span className="text-xs font-semibold text-blue-700">{city}</span>
        </span>
      ))}
    </div>
  )
}

// ── Auto-resize textarea ──────────────────────────────────────────────────────
function AutoTextarea({ placeholder, value, onChange, className }) {
  return (
    <textarea
      placeholder={placeholder}
      value={value}
      onChange={(e) => {
        e.target.style.height = 'auto'
        e.target.style.height = e.target.scrollHeight + 'px'
        onChange(e)
      }}
      rows={2}
      className={`resize-y overflow-hidden ${className}`}
    />
  )
}

// ── Add / Edit activity form ──────────────────────────────────────────────────
export function ActivityForm({ initial, onSubmit, onCancel }) {
  const [type,            setType]    = useState(initial?.type            ?? 'attivita')
  const [transferVehicle, setVehicle] = useState(initial?.transferVehicle ?? 'car')
  const [title,           setTitle]   = useState(initial?.title           ?? '')
  const [city,            setCity]    = useState(initial?.city            ?? '')
  const [from,            setFrom]    = useState(initial?.from            ?? '')
  const [to,              setTo]      = useState(initial?.to              ?? '')
  const [departureTime,   setDep]     = useState(initial?.departureTime   ?? '')
  const [arrivalTime,     setArr]     = useState(initial?.arrivalTime     ?? '')
  const [alert,           setAlert]   = useState(initial?.alert           ?? '')
  const [nota,            setNota]    = useState(initial?.nota            ?? '')
  const [participation,   setPartic]  = useState(initial?.participation   ?? null)
  const [booking,         setBooking] = useState(initial?.booking         ?? null)
  const [payment,         setPayment] = useState(initial?.payment         ?? null)
  const [price,           setPrice]   = useState(initial?.price != null ? String(initial.price) : '')

  const isTransport = type === 'transfer' || type === 'volo'

  function submit() {
    const base = {
      id: initial?.id ?? Date.now(),
      type,
      alert:         alert.trim() || null,
      nota:          nota.trim()  || null,
      participation,
      booking,
      payment,
      price: payment === 'money_pot' && price !== '' ? parseFloat(price) || null : null,
    }
    let card
    if (isTransport) {
      if (!from.trim() && !to.trim()) return
      const vehicle = type === 'transfer' ? transferVehicle : null
      card = { ...base, from: from.trim(), to: to.trim(), departureTime: departureTime.trim(), arrivalTime: arrivalTime.trim(), transferVehicle: vehicle }
    } else {
      if (!title.trim()) return
      card = { ...base, title: title.trim(), city: city.trim() }
    }
    onSubmit(card)
  }

  return (
    <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-3 space-y-2.5">
      {/* Activity type */}
      <div className="flex gap-1.5 flex-wrap">
        {Object.entries(ACTIVITY_TYPES).map(([key, { label, Icon }]) => (
          <button
            key={key}
            type="button"
            onClick={() => setType(key)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors
              ${type === key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 active:bg-gray-200'}`}
          >
            <Icon size={11} />
            {label}
          </button>
        ))}
      </div>

      {/* Transfer vehicle toggle */}
      {type === 'transfer' && (
        <div className="flex gap-1.5">
          {[{ v: 'car', Icon: Car }, { v: 'train', Icon: Train }].map(({ v, Icon }) => (
            <button
              key={v}
              type="button"
              onClick={() => setVehicle(v)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors
                ${transferVehicle === v ? 'bg-orange-100 text-orange-700 border-orange-300' : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'}`}
            >
              <Icon size={11} />
              {v === 'car' ? 'Auto' : 'Treno'}
            </button>
          ))}
        </div>
      )}

      {/* Main fields */}
      {isTransport ? (
        <>
          <div className="flex gap-2 min-w-0">
            <input placeholder="Da" value={from} onChange={(e) => setFrom(e.target.value)}
              className="flex-1 min-w-0 text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white" />
            <input placeholder="A" value={to} onChange={(e) => setTo(e.target.value)}
              className="flex-1 min-w-0 text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white" />
          </div>
          <div className="flex gap-2 min-w-0">
            <input type="time" value={departureTime} onChange={(e) => setDep(e.target.value)}
              className="flex-1 min-w-0 text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white" />
            <input type="time" value={arrivalTime} onChange={(e) => setArr(e.target.value)}
              className="flex-1 min-w-0 text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white" />
          </div>
        </>
      ) : (
        <>
          <input
            autoFocus
            placeholder={type === 'pernotto' ? 'Nome struttura' : 'Titolo attività'}
            value={title} onChange={(e) => setTitle(e.target.value)}
            className="w-full text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
          />
          <input placeholder="Città" value={city} onChange={(e) => setCity(e.target.value)}
            className="w-full text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white" />
        </>
      )}

      {/* ── Metadata chips ── */}
      <div className="space-y-2 pt-0.5">
        <div>
          <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1.5">Partecipazione</p>
          <ChipSelector options={PARTICIPATION_OPTIONS} value={participation} onChange={setPartic} />
        </div>
        <div>
          <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1.5">Prenotazione</p>
          <ChipSelector options={BOOKING_OPTIONS} value={booking} onChange={setBooking} />
        </div>
        <div>
          <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1.5">Pagamento</p>
          <ChipSelector options={PAYMENT_OPTIONS} value={payment} onChange={setPayment} />
        </div>
        {payment === 'money_pot' && (
          <div className="flex items-center gap-1 rounded-xl border border-orange-200 px-3 py-2 bg-orange-50 w-36">
            <input
              type="number"
              min="0"
              placeholder="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="flex-1 text-xs outline-none bg-transparent text-orange-800 font-semibold w-full"
            />
            <span className="text-xs text-orange-400 font-semibold">€ / pax</span>
          </div>
        )}
      </div>

      <AutoTextarea
        placeholder="📝 Nota (opzionale)"
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        className="w-full text-xs rounded-xl border border-gray-200 px-3 py-2 outline-none focus:border-blue-400 bg-white"
      />

      <AutoTextarea
        placeholder="⚠️ Avviso importante (opzionale)"
        value={alert}
        onChange={(e) => setAlert(e.target.value)}
        className="w-full text-xs rounded-xl border border-amber-200 px-3 py-2 outline-none focus:border-amber-400 bg-amber-50 placeholder-amber-400"
      />

      <div className="flex gap-2">
        <button onClick={submit} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
          <Check size={12} />
          {initial ? 'Salva' : 'Aggiungi'}
        </button>
        <button onClick={onCancel} className="btn-ghost text-xs py-1.5 px-3">Annulla</button>
      </div>
    </div>
  )
}

// ── Standalone activity card ──────────────────────────────────────────────────
export function ActivityCard({ item, onEdit, onRemove }) {
  const [editing, setEditing] = useState(false)
  const cfg = ACTIVITY_TYPES[item.type] || ACTIVITY_TYPES.attivita
  const { badge, icon, borderLeft } = cfg
  const Icon = item.type === 'transfer' && item.transferVehicle === 'train' ? Train : cfg.Icon
  const isTransport = item.type === 'transfer' || item.type === 'volo'

  if (editing) {
    return (
      <ActivityForm
        initial={item}
        onSubmit={(updated) => { onEdit(updated); setEditing(false) }}
        onCancel={() => setEditing(false)}
      />
    )
  }

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 border-l-2 shadow-sm p-3 group ${borderLeft}`}>
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${icon}`}>
          <Icon size={15} />
        </div>
        <div className="flex-1 min-w-0">
          {isTransport ? (
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-sm text-gray-800">
              {item.from && <span className="font-semibold">{item.from}</span>}
              {(item.from || item.to) && <ArrowRight size={13} className="text-gray-400 flex-shrink-0" />}
              {item.to && <span className="font-semibold">{item.to}</span>}
              {(item.departureTime || item.arrivalTime) && (
                <span className="flex items-center gap-1 text-xs text-gray-400 ml-1">
                  <Clock size={11} />
                  {item.departureTime}
                  {item.departureTime && item.arrivalTime && ' → '}
                  {item.arrivalTime}
                </span>
              )}
            </div>
          ) : (
            <div className="mt-1.5">
              {item.title && <p className="text-sm font-semibold text-gray-800">{item.title}</p>}
              {item.city && (
                <span className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                  <MapPin size={10} className="flex-shrink-0" />
                  {item.city}
                </span>
              )}
            </div>
          )}

          <MetaChips
            participation={item.participation}
            booking={item.booking}
            payment={item.payment}
          />
          {item.payment === 'money_pot' && item.price != null && (
            <span className="inline-block mt-1 text-[10px] font-bold text-orange-600 bg-orange-50 border border-orange-100 rounded-full px-2 py-0.5">
              {item.price} € / pax
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          <button
            onClick={() => setEditing(true)}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Edit2 size={13} className="text-gray-400" />
          </button>
          <button
            onClick={() => { if (window.confirm('Eliminare questa attività?')) onRemove() }}
            className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
          >
            <X size={13} className="text-gray-300 hover:text-red-400" />
          </button>
        </div>
      </div>

      {item.nota && (
        <div className="mt-2 flex items-start gap-1.5 bg-blue-50 rounded-xl px-2.5 py-1.5 border border-blue-100">
          <FileText size={11} className="text-blue-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700 leading-relaxed whitespace-pre-wrap">{item.nota}</p>
        </div>
      )}
      {item.alert && (
        <div className="mt-2 flex items-start gap-1.5 bg-amber-50 rounded-xl px-2.5 py-1.5 border border-amber-100">
          <Bell size={11} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 leading-relaxed whitespace-pre-wrap">{item.alert}</p>
        </div>
      )}
    </div>
  )
}

// ── Card mobile (timeline verticale) ─────────────────────────────────────────
export default function ItineraryCard({
  day, isFirst, isLast, date,
  extraActivities, onAddActivity, onEditActivity, onRemoveActivity, onRemoveDay,
}) {
  const [expanded, setExpanded]     = useState(true)
  const [addingActivity, setAdding] = useState(false)

  const cities     = computeCities(extraActivities)

  const dateStr = date && !isNaN(date)
    ? date.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })
    : null

  return (
    <div className="mb-4">
      {/* ── Day content ── */}
      <div className="min-w-0">
        <div
          className="w-full text-left pt-1.5 pb-2 cursor-pointer select-none sticky top-0 bg-white z-10"
          onClick={() => setExpanded((v) => !v)}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 bg-blue-600 text-white">
                  {day.Day}
                </span>
                <span className="text-sm font-bold text-gray-800">
                  {dateStr ?? `Giorno ${day.Day}`}
                </span>
                {day.Overnight && day.Overnight !== '—' && (
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <BedDouble size={11} />
                    {day.Overnight}
                  </span>
                )}
              </div>
              <CityChips cities={cities} />
            </div>
            <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
              {onRemoveDay && (
                <button
                  onClick={(e) => { e.stopPropagation(); if (window.confirm('Eliminare questo giorno e tutte le sue attività?')) onRemoveDay() }}
                  className="p-1 rounded-full hover:bg-red-50 transition-colors"
                  title="Rimuovi giorno"
                >
                  <X size={14} className="text-gray-300 hover:text-red-400" />
                </button>
              )}
              {expanded
                ? <ChevronUp size={16} className="text-gray-400" />
                : <ChevronDown size={16} className="text-gray-400" />}
            </div>
          </div>
        </div>

        {expanded && (
          <div className="space-y-3 pb-6">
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
                onSubmit={(card) => { onAddActivity(card); setAdding(false) }}
                onCancel={() => setAdding(false)}
              />
            ) : (
              <button
                onClick={() => setAdding(true)}
                className="w-full flex items-center gap-1.5 px-3 py-2.5 rounded-2xl border-2 border-dashed border-gray-200 text-xs text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-colors"
              >
                <Plus size={13} />
                Aggiungi card
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
