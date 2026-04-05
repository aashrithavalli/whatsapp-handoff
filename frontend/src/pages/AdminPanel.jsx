import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../hooks/useAuth'

export default function AdminPanel() {
  const { agent, signOut } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('rules')
  const [rules, setRules] = useState([])
  const [agents, setAgents] = useState([])
  const [audit, setAudit] = useState([])
  const [newRule, setNewRule] = useState({ ruleType: 'keyword', ruleValue: '', priority: 5 })
  const [newAgent, setNewAgent] = useState({ email: '', password: '', fullName: '', role: 'agent' })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (tab === 'rules') api.getRules().then(setRules).catch(console.error)
    if (tab === 'agents') api.getAgents().then(setAgents).catch(console.error)
    if (tab === 'audit') api.getAuditLog().then(setAudit).catch(console.error)
  }, [tab])

  async function addRule(e) {
    e.preventDefault()
    try {
      const r = await api.createRule(newRule)
      setRules(prev => [r, ...prev])
      setNewRule({ ruleType: 'keyword', ruleValue: '', priority: 5 })
      setMsg('Rule added!')
    } catch (err) { setMsg('Error: ' + err.message) }
  }

  async function toggleRule(id, current) {
    await api.updateRule(id, { isActive: !current })
    setRules(prev => prev.map(r => r.id === id ? { ...r, is_active: !current } : r))
  }

  async function deleteRule(id) {
    if (!confirm('Delete this rule?')) return
    await api.deleteRule(id)
    setRules(prev => prev.filter(r => r.id !== id))
  }

  async function addAgent(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const a = await api.createAgent(newAgent)
      setAgents(prev => [...prev, a])
      setNewAgent({ email: '', password: '', fullName: '', role: 'agent' })
      setMsg('Agent created!')
    } catch (err) { setMsg('Error: ' + err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="text-gray-400 hover:text-gray-700">← Dashboard</button>
          <h1 className="font-bold text-gray-800">Admin Panel</h1>
        </div>
        <span className="text-sm text-gray-500">{agent?.full_name} · {agent?.role}</span>
      </header>

      <div className="max-w-4xl mx-auto p-6">
        {msg && <div className="mb-4 bg-green-50 text-green-700 px-4 py-2 rounded-lg text-sm">{msg}</div>}

        <div className="flex gap-2 mb-6">
          {['rules', 'agents', 'audit'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-green-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
              {t}
            </button>
          ))}
        </div>

        {tab === 'rules' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-5 shadow-sm">
              <h2 className="font-semibold text-gray-800 mb-4">Add Handoff Rule</h2>
              <form onSubmit={addRule} className="flex gap-3 flex-wrap">
                <select value={newRule.ruleType} onChange={e => setNewRule(p => ({ ...p, ruleType: e.target.value }))}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400">
                  <option value="keyword">Keyword</option>
                  <option value="failure_count">Failure Count</option>
                </select>
                <input value={newRule.ruleValue} onChange={e => setNewRule(p => ({ ...p, ruleValue: e.target.value }))}
                  placeholder="Keyword or value" required
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
                <input type="number" value={newRule.priority} onChange={e => setNewRule(p => ({ ...p, priority: parseInt(e.target.value) }))}
                  placeholder="Priority" min="0" max="10"
                  className="w-24 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
                <button type="submit" className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  Add Rule
                </button>
              </form>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Type</th>
                    <th className="px-4 py-3 text-left">Value</th>
                    <th className="px-4 py-3 text-left">Priority</th>
                    <th className="px-4 py-3 text-left">Active</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map(r => (
                    <tr key={r.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 capitalize text-gray-600">{r.rule_type}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{r.rule_value}</td>
                      <td className="px-4 py-3 text-gray-600">{r.priority}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleRule(r.id, r.is_active)}
                          className={`w-10 h-5 rounded-full transition-colors ${r.is_active ? 'bg-green-400' : 'bg-gray-200'}`}>
                          <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform mx-0.5 ${r.is_active ? 'translate-x-5' : 'translate-x-0'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => deleteRule(r.id)} className="text-red-400 hover:text-red-600 text-xs">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rules.length === 0 && <p className="text-center text-gray-400 text-sm py-8">No rules yet</p>}
            </div>
          </div>
        )}

        {tab === 'agents' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-5 shadow-sm">
              <h2 className="font-semibold text-gray-800 mb-4">Create Agent Account</h2>
              <form onSubmit={addAgent} className="grid grid-cols-2 gap-3">
                <input value={newAgent.fullName} onChange={e => setNewAgent(p => ({ ...p, fullName: e.target.value }))}
                  placeholder="Full name" required
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
                <input type="email" value={newAgent.email} onChange={e => setNewAgent(p => ({ ...p, email: e.target.value }))}
                  placeholder="Email" required
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
                <input type="password" value={newAgent.password} onChange={e => setNewAgent(p => ({ ...p, password: e.target.value }))}
                  placeholder="Password" required minLength={8}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
                <select value={newAgent.role} onChange={e => setNewAgent(p => ({ ...p, role: e.target.value }))}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400">
                  <option value="agent">Agent</option>
                  <option value="supervisor">Supervisor</option>
                  <option value="admin">Admin</option>
                </select>
                <button type="submit" disabled={loading} className="col-span-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  {loading ? 'Creating...' : 'Create Agent'}
                </button>
              </form>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Email</th>
                    <th className="px-4 py-3 text-left">Role</th>
                    <th className="px-4 py-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map(a => (
                    <tr key={a.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{a.full_name}</td>
                      <td className="px-4 py-3 text-gray-500">{a.email}</td>
                      <td className="px-4 py-3 capitalize">{a.role}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full capitalize font-medium ${a.status === 'online' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {agents.length === 0 && <p className="text-center text-gray-400 text-sm py-8">No agents yet</p>}
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Event</th>
                  <th className="px-4 py-3 text-left">Time</th>
                  <th className="px-4 py-3 text-left">Details</th>
                </tr>
              </thead>
              <tbody>
                {audit.map(a => (
                  <tr key={a.id} className="border-t border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium capitalize">{a.event_type?.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(a.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs font-mono">{JSON.stringify(a.metadata).substring(0, 80)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {audit.length === 0 && <p className="text-center text-gray-400 text-sm py-8">No audit logs yet</p>}
          </div>
        )}
      </div>
    </div>
  )
}
