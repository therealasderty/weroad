import { Minus, Plus, Gift, MapPin } from 'lucide-react'

const CATEGORY_COLORS = {
  Cultura:     'badge-blue',
  Arte:        'badge-blue',
  Spettacolo:  'badge-yellow',
  Gastronomia: 'badge-green',
  Benessere:   'badge-gray',
}

export default function ActivityRow({ activity, count, onIncrement, onDecrement, groupSize }) {
  const hasTLF = Boolean(activity.TLF_Condition)
  const isFreeWithGroup = hasTLF && groupSize >= 10
  const effectivePrice = isFreeWithGroup ? 0 : activity.Price
  const subtotal = effectivePrice * count
  const badgeClass = CATEGORY_COLORS[activity.Category] || 'badge-gray'

  return (
    <div className="card p-4">
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={badgeClass}>{activity.Category}</span>
            {activity.Location && (
              <span className="flex items-center gap-0.5 text-xs text-gray-400">
                <MapPin size={10} />
                {activity.Location}
              </span>
            )}
          </div>
          <h4 className="font-semibold text-gray-900 text-sm leading-tight">{activity.Name}</h4>
          {activity.Description && (
            <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">{activity.Description}</p>
          )}
        </div>

        {/* Price badge */}
        <div className="flex-shrink-0 text-right">
          {isFreeWithGroup ? (
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-xs line-through text-gray-400">{activity.Price} €</span>
              <span className="text-sm font-bold text-emerald-600">Incluso</span>
            </div>
          ) : (
            <span className="text-base font-bold text-gray-900">{activity.Price} €</span>
          )}
        </div>
      </div>

      {/* TLF badge */}
      {hasTLF && (
        <div className={`flex items-center gap-1.5 mt-2 rounded-lg px-2.5 py-1.5 text-xs font-medium
          ${isFreeWithGroup ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
          <Gift size={12} />
          <span>{activity.TLF_Condition}</span>
          {isFreeWithGroup && <span className="ml-auto font-bold">✓ Attivo</span>}
        </div>
      )}

      {/* Counter row */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-3">
          <button
            onClick={onDecrement}
            disabled={count === 0}
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center
                       active:bg-gray-200 disabled:opacity-30 transition-colors"
          >
            <Minus size={14} className="text-gray-700" />
          </button>
          <span className="w-5 text-center font-bold text-gray-900">{count}</span>
          <button
            onClick={onIncrement}
            className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center
                       active:bg-blue-700 transition-colors"
          >
            <Plus size={14} className="text-white" />
          </button>
        </div>

        {count > 0 && (
          <div className="text-right">
            <span className="text-xs text-gray-500">Subtotale</span>
            <p className={`font-bold text-base ${isFreeWithGroup ? 'text-emerald-600' : 'text-gray-900'}`}>
              {isFreeWithGroup ? 'Incluso' : `${subtotal} €`}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
