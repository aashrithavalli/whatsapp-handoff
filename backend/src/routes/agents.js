const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/auth');
const supabase = require('../db/supabaseClient');
const db = require('../db/queries');

router.use(authMiddleware);

// GET /api/v1/agents
router.get('/', requireRole('supervisor', 'admin'), async (req, res) => {
  try {
    const data = await db.listAgents();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// POST /api/v1/agents — create new agent
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { email, password, fullName, role = 'agent' } = req.body;
    if (!email || !password || !fullName) {
      return res.status(400).json({ success: false, error: { code: 'MISSING_FIELDS', message: 'email, password, fullName required' } });
    }

    // Create Supabase Auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email, password, email_confirm: true
    });
    if (authError) throw authError;

    // Insert into agents table
    const { data: agent, error: agentError } = await supabase.from('agents').insert({
      id: authData.user.id,
      full_name: fullName,
      email,
      role
    }).select().single();
    if (agentError) throw agentError;

    res.status(201).json({ success: true, data: agent });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'CREATE_ERROR', message: err.message } });
  }
});

// PATCH /api/v1/agents/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['online', 'busy', 'away', 'offline'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATUS', message: `Status must be one of: ${allowedStatuses.join(', ')}` } });
    }

    // Agents can only update their own status unless supervisor/admin
    if (req.user.id !== req.params.id && !['supervisor', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Can only update own status' } });
    }

    const { data, error } = await supabase.from('agents').update({ status }).eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// DELETE /api/v1/agents/:id
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    await supabase.from('agents').update({ status: 'offline' }).eq('id', req.params.id);
    await supabase.auth.admin.deleteUser(req.params.id);
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DELETE_ERROR', message: err.message } });
  }
});

// GET /api/v1/agents/me — current agent profile
router.get('/me', (req, res) => {
  res.json({ success: true, data: req.user });
});

module.exports = router;
