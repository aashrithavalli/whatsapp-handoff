import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useMessagesRealtime } from '../hooks/useRealtime'
import { api } from '../lib/api'

const SLA_MINUTES = 3

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function SLATimer({ handoffAt }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!handoffAt) return
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(handoffAt)) / 60000))
    }, 10000)
    setElapsed(Math.floor((Date.now() - new Date(handoffAt)) / 60000))
    return () => clearInterval(interval)
  }, [handoffAt])
  if (!handoffAt) return null
  const breached = elapsed >= SLA_MINUTES
  return (
    <span className={`text-xs px-2 py-1 rounded-full font-medium ${breached ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
      {breached ? '⚠ SLA breached' : `${elapsed}m / ${SLA_MINUTES}m SLA`}
    </span>
  )
}

export default function ChatPanel({ conversation, onUpdate }) {
  const { agent } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [noteMode, setNoteMode] = useState(false)
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const bottomRef = useRef(null)

  async function loadMessages() {
    try {
      const data = await api.getMessages(conversation.id)
      setMessages(data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  useEffect(() => { loadMessages() }, [conversation.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleNewMessage = useCallback((msg) => {
    setMessages(prev => [...prev, msg])
  }, [])
  useMessagesRealtime(conversation.id, handleNewMessage)

  async function handleAccept() {
    try {
      await api.acceptConversation(conversation.id)
      onUpdate()
    } catch (err) { alert(err.message) }
  }

  async function handleResolve() {
    if (!confirm('Mark this conversation as resolved?')) return
    try {
      await api.resolveConversation(conversation.id)
      onUpdate()
    } catch (err) { alert(err.message) }
  }

  async function handleSend(e) {
    e.preventDefault()
    if (!input.trim() || sending) return
    setSending(true)
    try {
      const msg = await api.sendMessage(conversation.id, input.trim(), noteMode)
      setMessages(prev => [...prev, msg])
      setInput('')
    } catch (err) { alert(err.message) }
    finally { setSending(false) }
  }

  const isQueued = conversation.status === 'queued'
  const isActive = conversation.status === 'agent_active'
  const isResolved = conversation.status === 'resolved'

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-800">
            {conversation.customer_name || `+...${conversation.customer_phone?.slice(-4)}`}
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-gray-400">{conversation.customer_phone}</span>
            {conversation.trigger_type && (
              <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full capitalize">
                {conversation.trigger_type.replace('_', ' ')}
              </span>
            )}
            <SLATimer handoffAt={conversation.handoff_at} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isQueued && (
            <button onClick={handleAccept} className="bg-green-500 hover:bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              Accept
            </button>
          )}
          {isActive && (
            <button onClick={handleResolve} className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              Resolve ✓
            </button>
          )}
          {isResolved && <span className="text-sm text-gray-400 bg-gray-100 px-3 py-1.5 rounded-lg">Resolved</span>}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="text-center text-gray-400 text-sm py-8">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-400 text-sm py-8">No messages yet</div>
        ) : (
          messages.map(msg => {
            const isAgent = msg.sender_type === 'agent'
            const isBot = msg.sender_type === 'bot'
            const isNote = msg.is_internal_note

            if (isNote) {
              return (
                <div key={msg.id} className="flex justify-center">
                  <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs px-4 py-2 rounded-lg max-w-sm text-center">
                    📝 Internal note: {msg.content}
                  </div>
                </div>
              )
            }

            return (
              <div key={msg.id} className={`flex ${isAgent ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${
                  isAgent
                    ? 'bg-green-500 text-white rounded-br-sm'
                    : isBot
                    ? 'bg-blue-100 text-blue-800 rounded-bl-sm'
                    : 'bg-white text-gray-800 shadow-sm rounded-bl-sm'
                }`}>
                  {isBot && <p className="text-xs font-semibold mb-1 text-blue-500">🤖 Bot</p>}
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <p className={`text-xs mt-1 ${isAgent ? 'text-green-200' : 'text-gray-400'}`}>{formatTime(msg.sent_at)}</p>
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {isActive && (
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-2">
            <button
              onClick={() => setNoteMode(false)}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${!noteMode ? 'bg-green-100 text-green-700 font-medium' : 'text-gray-400 hover:text-gray-600'}`}
            >
              Message
            </button>
            <button
              onClick={() => setNoteMode(true)}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${noteMode ? 'bg-yellow-100 text-yellow-700 font-medium' : 'text-gray-400 hover:text-gray-600'}`}
            >
              Internal Note
            </button>
          </div>
          <form onSubmit={handleSend} className="flex gap-2">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e) } }}
              placeholder={noteMode ? 'Add internal note (not sent to customer)...' : 'Type a message...'}
              className={`flex-1 resize-none border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 ${noteMode ? 'bg-yellow-50 border-yellow-200 focus:ring-yellow-400' : 'border-gray-200 focus:ring-green-400'}`}
              rows={2}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="bg-green-500 hover:bg-green-600 disabled:opacity-40 text-white px-4 rounded-xl transition-colors self-end"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {isQueued && (
        <div className="bg-yellow-50 border-t border-yellow-200 p-4 text-center text-sm text-yellow-700">
          This conversation is waiting in queue. <button onClick={handleAccept} className="font-semibold underline">Accept it</button> to start chatting.
        </div>
      )}
    </div>
  )
}
