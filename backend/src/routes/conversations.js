const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/auth');
const db = require('../db/queries');
const { sendMessage, sendAgentJoined, sendResolved } = require('../services/whatsappApi');

router.use(authMiddleware);

// GET /api/v1/conversations
router.get('/', async (req, res) => {
  try {
    const { status, mine } = req.query;
    const filters = {};
    if (status) filters.status = status;
    if (mine === 'true' && req.user.role === 'agent') filters.agentId = req.user.id;

    const data = await db.listConversations(filters);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// GET /api/v1/conversations/:id
router.get('/:id', async (req, res) => {
  try {
    const conv = await db.getConversation(req.params.id);
    const messages = await db.getMessages(req.params.id);
    res.json({ success: true, data: { ...conv, messages } });
  } catch (err) {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Conversation not found' } });
  }
});

// GET /api/v1/conversations/:id/messages
router.get('/:id/messages', async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1');
    const data = await db.getMessages(req.params.id, page);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// PATCH /api/v1/conversations/:id/accept
router.patch('/:id/accept', async (req, res) => {
  try {
    const conv = await db.getConversation(req.params.id);
    if (conv.status !== 'queued') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Conversation not in queue' } });
    }
    const updated = await db.updateConversationStatus(req.params.id, 'agent_active', {
      assigned_agent_id: req.user.id
    });
    await sendAgentJoined(conv.customer_phone, req.user.full_name);
    await db.insertAuditLog({ eventType: 'agent_assigned', actorId: req.user.id, conversationId: req.params.id });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// PATCH /api/v1/conversations/:id/resolve
router.patch('/:id/resolve', async (req, res) => {
  try {
    const conv = await db.getConversation(req.params.id);
    const updated = await db.updateConversationStatus(req.params.id, 'resolved', {
      resolved_at: new Date().toISOString()
    });
    await sendResolved(conv.customer_phone);
    await db.insertAuditLog({ eventType: 'ticket_closed', actorId: req.user.id, conversationId: req.params.id });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// PATCH /api/v1/conversations/:id/transfer
router.patch('/:id/transfer', requireRole('supervisor', 'admin'), async (req, res) => {
  try {
    const { agentId } = req.body;
    if (!agentId) return res.status(400).json({ success: false, error: { code: 'MISSING_FIELD', message: 'agentId required' } });
    const updated = await db.updateConversationStatus(req.params.id, 'agent_active', { assigned_agent_id: agentId });
    await db.insertAuditLog({ eventType: 'agent_assigned', actorId: req.user.id, conversationId: req.params.id, metadata: { transferredTo: agentId } });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// POST /api/v1/conversations/:id/messages
router.post('/:id/messages', async (req, res) => {
  try {
    const { content, isInternalNote = false } = req.body;
    if (!content) return res.status(400).json({ success: false, error: { code: 'MISSING_FIELD', message: 'content required' } });

    const conv = await db.getConversation(req.params.id);

    let waMessageId = null;
    if (!isInternalNote) {
      const waResponse = await sendMessage(conv.customer_phone, content);
      waMessageId = waResponse?.messages?.[0]?.id || null;
    }

    const msg = await db.insertMessage({
      conversationId: req.params.id,
      senderType: 'agent',
      senderId: req.user.id,
      content,
      waMessageId,
      isInternalNote
    });
    await db.insertAuditLog({ eventType: 'message_sent', actorId: req.user.id, conversationId: req.params.id });
    res.json({ success: true, data: msg });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

// POST /api/v1/conversations/:id/notes
router.post('/:id/notes', async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ success: false, error: { code: 'MISSING_FIELD', message: 'content required' } });
    const note = await db.insertMessage({
      conversationId: req.params.id,
      senderType: 'agent',
      senderId: req.user.id,
      content,
      isInternalNote: true
    });
    res.json({ success: true, data: note });
  } catch (err) {
    res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: err.message } });
  }
});

module.exports = router;
