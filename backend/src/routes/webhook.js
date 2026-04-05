const express = require('express');
const router = express.Router();
const { validateWhatsAppWebhook } = require('../middleware/validateWebhook');
const { getOrCreateConversation, insertMessage, updateConversationStatus, incrementBotFailure } = require('../db/queries');
const { evaluate } = require('../services/botEngine');
const { triggerHandoff } = require('../services/queueService');
const { sendMessage } = require('../services/whatsappApi');

// GET /webhook — WhatsApp verification challenge
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WA_VERIFY_TOKEN) {
    console.log('[webhook] Verification successful');
    return res.status(200).send(challenge);
  }
  res.status(403).json({ error: 'Verification failed' });
});

// POST /webhook — receive messages from Meta
router.post('/', validateWhatsAppWebhook, async (req, res) => {
  // Always respond 200 quickly to Meta
  res.status(200).json({ status: 'ok' });

  try {
    const body = req.body;
    if (body.object !== 'whatsapp_business_account') return;

    for (const entry of body.entry || []) {
      for (const change of entry.changes || []) {
        if (change.field !== 'messages') continue;

        const { messages, contacts } = change.value;
        if (!messages || messages.length === 0) continue;

        for (const msg of messages) {
          if (msg.type !== 'text') continue;

          const customerPhone = msg.from;
          const messageText = msg.text?.body || '';
          const waMessageId = msg.id;
          const customerName = contacts?.[0]?.profile?.name || null;

          console.log(`[webhook] Message from ${customerPhone.slice(-4)}: ${messageText.substring(0, 50)}`);

          // Get or create conversation
          const conversation = await getOrCreateConversation(customerPhone);
          if (customerName && !conversation.customer_name) {
            // Update name if we have it
          }

          // Store inbound message
          await insertMessage({
            conversationId: conversation.id,
            senderType: 'customer',
            content: messageText,
            waMessageId
          });

          // If already with agent, don't process bot
          if (conversation.status === 'agent_active') continue;
          if (conversation.status === 'queued') {
            await sendMessage(customerPhone, "You're still in queue. An agent will be with you shortly.");
            continue;
          }

          // Run bot engine
          const result = await evaluate(messageText, conversation);

          if (result.handoff) {
            await triggerHandoff(conversation, result.trigger_type, result.trigger_detail);
          } else {
            // Send bot response
            await sendMessage(customerPhone, result.response);
            await insertMessage({
              conversationId: conversation.id,
              senderType: 'bot',
              content: result.response
            });
            // Increment failure count if it's a fallback response
            if (result.response.includes("didn't quite understand")) {
              await incrementBotFailure(conversation.id);
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('[webhook] Processing error:', err.message);
  }
});

module.exports = router;
