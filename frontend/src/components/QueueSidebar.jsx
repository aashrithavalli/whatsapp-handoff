import { useState } from 'react'

const STATUS_BADGE = {
  queued: 'bg-yellow-100 text-yellow-700',
  agent_active: 'bg-green-100 text-green-700',
  bot_active: 'bg-blue-100 text-blue-700',
  resolved: 'bg-gray-100 text-gray-500',
}

const TRIGGER_COLORS = {
  keyword: 'bg-orange-100 text-orange-600',
  repeated_failure: 'bg-red-100 text-red-600',
  customer_request: 'bg-purple-100 text-purple-600',
}

function timeSince(dateStr) {
  if (!dateStr) return ''
  const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  return `${Math.floor(seconds / 3600)}h ago`
}

export default function QueueSidebar({ conversations, selectedId, onSelect, onRefresh, loading }) {
  const [filter, setFilter] = useState('all')

  const filtered = conversations.filter(c => {
    if (filter === 'queued') return c.status === 'queued'
    if (filter === 'active') return c.status === 'agent_active'
    return true
  })

  const queuedCount = conversations.filter(c => c.status === 'queued').length

  return (
    <aside className="w-80 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">Conversations</h2>
          <div className="flex items-center gap-2">
            {queuedCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{queuedCount}</span>
            )}
            <button onClick={onRefresh} className="text-gray-400 hover:text-gray-600 transition-colors" title="Refresh">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {['all', 'queued', 'active'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 text-xs py-1 rounded-md font-medium transition-colors capitalize ${filter === f ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-gray-400 text-sm">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <p className="text-sm">No conversations</p>
          </div>
        ) : (
          filtered.map(conv => (
            <div
              key={conv.id}
              onClick={() => onSelect(conv.id)}
              className={`p-4 border-b border-gray-50 cursor-pointer hover:bg-gray-50 transition-colors ${selectedId === conv.id ? 'bg-green-50 border-l-2 border-l-green-500' : ''}`}
            >
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 font-semibold text-sm flex-shrink-0">
                    {(conv.customer_name || conv.customer_phone)?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div>
                    <p className="font-medium text-gray-800 text-sm">
                      {conv.customer_name || `+...${conv.customer_phone?.slice(-4)}`}
                    </p>
                    <p className="text-xs text-gray-400">{timeSince(conv.handoff_at || conv.created_at)}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_BADGE[conv.status] || 'bg-gray-100 text-gray-500'}`}>
                  {conv.status?.replace('_', ' ')}
                </span>
              </div>
              {conv.trigger_type && (
                <span className={`text-xs px-2 py-0.5 rounded-full ${TRIGGER_COLORS[conv.trigger_type] || 'bg-gray-100 text-gray-500'}`}>
                  {conv.trigger_type?.replace('_', ' ')}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </aside>
  )
}
