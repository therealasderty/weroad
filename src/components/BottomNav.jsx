import { Map, Wallet, Phone } from 'lucide-react'

const TABS = [
  { id: 'itinerary', label: 'Itinerario', Icon: Map },
  { id: 'finance',   label: 'Cassa',      Icon: Wallet },
  { id: 'info',      label: 'Contatti',   Icon: Phone },
]

export default function BottomNav({ active, onChange }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-50 pb-safe">
      <div className="flex">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 transition-colors duration-150 select-none
                ${isActive ? 'text-blue-600' : 'text-gray-400 active:text-gray-600'}`}
            >
              <Icon
                size={22}
                strokeWidth={isActive ? 2.5 : 1.8}
                className={isActive ? 'text-blue-600' : 'text-gray-400'}
              />
              <span className={`text-[10px] font-semibold tracking-wide ${isActive ? 'text-blue-600' : 'text-gray-400'}`}>
                {label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 w-8 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
