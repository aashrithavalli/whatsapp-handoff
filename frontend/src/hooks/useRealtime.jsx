import { useEffect } from 'react'
import { supabase } from '../lib/supabase'

export function useConversationsRealtime(onUpdate) {
  useEffect(() => {
    const channel = supabase.channel('conversations-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, onUpdate)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [onUpdate])
}

export function useMessagesRealtime(conversationId, onNewMessage) {
  useEffect(() => {
    if (!conversationId) return
    const channel = supabase.channel(`messages-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `conversation_id=eq.${conversationId}`
      }, (payload) => onNewMessage(payload.new))
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [conversationId, onNewMessage])
}
