import { supabase } from './supabase'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

async function getToken() {
  const { data } = await supabase.auth.getSession()
  return data?.session?.access_token
}

async function request(method, path, body = null) {
  const token = await getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_URL}${path}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined
  })
  const data = await res.json()
  if (!data.success) throw new Error(data.error?.message || 'API Error')
  return data.data
}

export const api = {
  getConversations: (params = '') => request('GET', `/api/v1/conversations${params}`),
  getConversation: (id) => request('GET', `/api/v1/conversations/${id}`),
  getMessages: (id) => request('GET', `/api/v1/conversations/${id}/messages`),
  acceptConversation: (id) => request('PATCH', `/api/v1/conversations/${id}/accept`),
  resolveConversation: (id) => request('PATCH', `/api/v1/conversations/${id}/resolve`),
  transferConversation: (id, agentId) => request('PATCH', `/api/v1/conversations/${id}/transfer`, { agentId }),
  sendMessage: (id, content, isInternalNote = false) => request('POST', `/api/v1/conversations/${id}/messages`, { content, isInternalNote }),
  getAgents: () => request('GET', '/api/v1/agents'),
  getMe: () => request('GET', '/api/v1/agents/me'),
  updateStatus: (id, status) => request('PATCH', `/api/v1/agents/${id}/status`, { status }),
  createAgent: (data) => request('POST', '/api/v1/agents', data),
  getRules: () => request('GET', '/api/v1/rules'),
  createRule: (data) => request('POST', '/api/v1/rules', data),
  updateRule: (id, data) => request('PATCH', `/api/v1/rules/${id}`, data),
  deleteRule: (id) => request('DELETE', `/api/v1/rules/${id}`),
  getAuditLog: () => request('GET', '/api/v1/audit'),
}
