const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/auth');
const supabase = require('../db/supabaseClient');

router.use(authMiddleware);

// GET /api/v1/rules
router.get('/rules', requireRole('admin'), async (req, res) => {
  try {
    const { data, error } = await supabase.from('handoff_rules').select('*').order('priority', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// POST /api/v1/rules
router.post('/rules', requireRole('admin'), async (req, res) => {
  try {
    const { ruleType, ruleValue, priority = 0 } = req.body;
    if (!ruleType || !ruleValue) {
      return res.status(400).json({ success: false, error: { code: 'MISSING_FIELDS', message: 'ruleType and ruleValue required' } });
    }
    const { data, error } = await supabase.from('handoff_rules').insert({
      rule_type: ruleType,
      rule_value: ruleValue,
      priority,
      created_by: req.user.id
    }).select().single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// PATCH /api/v1/rules/:id
router.patch('/rules/:id', requireRole('admin'), async (req, res) => {
  try {
    const updates = {};
    if (req.body.isActive !== undefined) updates.is_active = req.body.isActive;
    if (req.body.ruleValue) updates.rule_value = req.body.ruleValue;
    if (req.body.priority !== undefined) updates.priority = req.body.priority;
    const { data, error } = await supabase.from('handoff_rules').update(updates).eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// DELETE /api/v1/rules/:id
router.delete('/rules/:id', requireRole('admin'), async (req, res) => {
  try {
    await supabase.from('handoff_rules').delete().eq('id', req.params.id);
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// GET /api/v1/audit
router.get('/audit', requireRole('supervisor', 'admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = 50;
    const from = (page - 1) * limit;
    const { data, error } = await supabase.from('audit_log').select('*').order('created_at', { ascending: false }).range(from, from + limit - 1);
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

module.exports = router;
