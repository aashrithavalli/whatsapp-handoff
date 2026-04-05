import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useConversationsRealtime } from '../hooks/useRealtime'
import { api } from '../lib/api'
import QueueSidebar from '../components/QueueSidebar'
import ChatPanel from '../components/ChatPanel'
import AgentHeader from '../components/AgentHeader'

export default function Dashboard() {
  const { agent, signOut } = useAuth()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)

  async function loadConversations() {
    try {
      const data = await api.getConversations('?mine=true')
      setConversations(data || [])
    } catch (err) {
      console.error('Failed to load conversations:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadConversations() }, [])

  const handleRealtimeUpdate = useCallback(() => { loadConversations() }, [])
  useConversationsRealtime(handleRealtimeUpdate)

  const selected = conversations.find(c => c.id === selectedId)

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <AgentHeader agent={agent} onSignOut={async () => { await signOut(); navigate('/login') }} />
      <div className="flex flex-1 overflow-hidden">
        <QueueSidebar
          conversations={conversations}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onRefresh={loadConversations}
          loading={loading}
        />
        <main className="flex-1 overflow-hidden">
          {selected
            ? <ChatPanel conversation={selected} onUpdate={loadConversations} />
            : (
              <div className="h-full flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <p className="font-medium">Select a conversation</p>
                  <p className="text-sm mt-1">Pick a chat from the queue to start</p>
                </div>
              </div>
            )
          }
        </main>
      </div>
    </div>
  )
}
