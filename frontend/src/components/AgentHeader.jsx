import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

const STATUS_COLORS = { online: 'bg-green-500', busy: 'bg-yellow-500', away: 'bg-gray-400', offline: 'bg-gray-300' }

export default function AgentHeader({ agent, onSignOut }) {
  const [status, setStatus] = useState(agent?.status || 'online')
  const navigate = useNavigate()

  async function handleStatusChange(newStatus) {
    try {
      await api.updateStatus(agent.id, newStatus)
      setStatus(newStatus)
    } catch (err) { console.error(err) }
  }

  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
        </div>
        <span className="font-semibold text-gray-800">Agent Console</span>
      </div>

      <div className="flex items-center gap-4">
        {agent?.role === 'admin' && (
          <button onClick={() => navigate('/admin')} className="text-sm text-gray-500 hover:text-gray-800 transition-colors">Admin</button>
        )}

        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${STATUS_COLORS[status]}`} />
          <select
            value={status}
            onChange={e => handleStatusChange(e.target.value)}
            className="text-sm text-gray-700 border-none bg-transparent focus:outline-none cursor-pointer"
          >
            <option value="online">Online</option>
            <option value="busy">Busy</option>
            <option value="away">Away</option>
            <option value="offline">Offline</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-700 font-semibold text-sm">
            {agent?.full_name?.[0]?.toUpperCase() || 'A'}
          </div>
          <span className="text-sm text-gray-700 hidden sm:block">{agent?.full_name}</span>
        </div>

        <button onClick={onSignOut} className="text-sm text-gray-400 hover:text-red-500 transition-colors">Sign out</button>
      </div>
    </header>
  )
}
