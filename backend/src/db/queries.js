const supabase = require('./supabaseClient');

// ─── Conversations ────────────────────────────────────────────────────────────

async function getOrCreateConversation(customerPhone) {
  // Try to find an active conversation for this customer
  const { data: existing } = await supabase
    .from('conversations')
    .select('*')
    .eq('customer_phone', customerPhone)
    .in('status', ['bot_active', 'queued', 'agent_active'])
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (existing) return existing;

  // Create a new conversation
  const { data, error } = await supabase
    .from('conversations')
    .insert({ customer_phone: customerPhone, status: 'bot_active' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function updateConversationStatus(id, status, extra = {}) {
  const { data, error } = await supabase
    .from('conversations')
    .update({ status, ...extra, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function getConversation(id) {
  const { data, error } = await supabase
    .from('conversations')
    .select('*, agents(full_name, email)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

async function listConversations(filters = {}) {
  let query = supabase.from('conversations').select('*, agents(full_name)').order('created_at', { ascending: false });
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.agentId) query = query.eq('assigned_agent_id', filters.agentId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function incrementBotFailure(conversationId) {
  const { data, error } = await supabase.rpc('increment_bot_failure', { conv_id: conversationId });
  if (error) {
    // fallback manual increment
    const conv = await getConversation(conversationId);
    await supabase.from('conversations').update({ bot_message_count: (conv.bot_message_count || 0) + 1 }).eq('id', conversationId);
  }
  return data;
}

// ─── Messages ────────────────────────────────────────────────────────────────

async function insertMessage({ conversationId, senderType, senderId = null, content, messageType = 'text', waMessageId = null, isInternalNote = false }) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_type: senderType,
      sender_id: senderId,
      content,
      message_type: messageType,
      wa_message_id: waMessageId,
      is_internal_note: isInternalNote
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function getMessages(conversationId, page = 1, limit = 50) {
  const from = (page - 1) * limit;
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('sent_at', { ascending: true })
    .range(from, from + limit - 1);
  if (error) throw error;
  return data;
}

// ─── Agents ──────────────────────────────────────────────────────────────────

async function getAgent(id) {
  const { data, error } = await supabase.from('agents').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

async function getOnlineAgents() {
  const { data, error } = await supabase.from('agents').select('*').eq('status', 'online').order('created_at');
  if (error) throw error;
  return data;
}

async function listAgents() {
  const { data, error } = await supabase.from('agents').select('id, full_name, email, role, status, max_concurrent, created_at').order('created_at');
  if (error) throw error;
  return data;
}

// ─── Handoff Rules ───────────────────────────────────────────────────────────

async function getActiveRules() {
  const { data, error } = await supabase.from('handoff_rules').select('*').eq('is_active', true).order('priority', { ascending: false });
  if (error) throw error;
  return data;
}

// ─── Audit Log ───────────────────────────────────────────────────────────────

async function insertAuditLog({ eventType, actorId = null, conversationId = null, metadata = {} }) {
  const { error } = await supabase.from('audit_log').insert({
    event_type: eventType,
    actor_id: actorId,
    conversation_id: conversationId,
    metadata
  });
  if (error) console.error('[audit] Failed to write audit log:', error.message);
}

module.exports = {
  getOrCreateConversation, updateConversationStatus, getConversation, listConversations, incrementBotFailure,
  insertMessage, getMessages,
  getAgent, getOnlineAgents, listAgents,
  getActiveRules,
  insertAuditLog
};
