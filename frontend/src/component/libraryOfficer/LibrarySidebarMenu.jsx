import React from 'react'
import { BookOpen, DollarSign, BookX, CheckSquare, FileSpreadsheet } from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'

const menuItems = [
  { id: 'pending', label: 'Pending Library Clearance', icon: BookOpen },
  { id: 'borrowed', label: 'Borrowed Books', icon: BookOpen },
  { id: 'fines', label: 'Library Fines', icon: DollarSign },
  { id: 'lost', label: 'Lost Books', icon: BookX },
  { id: 'returned', label: 'Returned Books', icon: CheckSquare },
  { id: 'decision', label: 'Clearance Decision', icon: FileSpreadsheet },
]

const LibrarySidebarMenu = ({ activeTab, onSelectTab }) => {
  const { translateMenuLabel } = useApp()
  return (
    <div className="w-full md:w-56 shrink-0 bg-slate-900 text-slate-300 p-3 rounded-lg border border-slate-800">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-teal-400 px-3 py-2 border-b border-slate-800 mb-2">
        {translateMenuLabel('Pending Library')}
      </h3>
      <nav className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab && onSelectTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left ${
                isActive
                  ? 'bg-teal-600 text-white font-semibold shadow-sm'
                  : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{translateMenuLabel(item.label)}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

export default LibrarySidebarMenu