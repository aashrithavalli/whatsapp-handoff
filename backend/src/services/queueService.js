const { getOnlineAgents, updateConversationStatus, insertAuditLog } = require('../db/queries');
const { sendHandoffAck, sendNoAgentsAvailable } = require('./whatsappApi');

async function triggerHandoff(conversation, triggerType, triggerDetail) {
  const { id: conversationId, customer_phone } = conversation;

  // Update status to queued
  await updateConversationStatus(conversationId, 'queued', {
    trigger_type: triggerType,
    trigger_detail: triggerDetail,
    handoff_at: new Date().toISOString()
  });

  // Try to find available agent
  const agents = await getOnlineAgents();

  if (agents.length === 0) {
    await sendNoAgentsAvailable(customer_phone);
    await insertAuditLog({ eventType: 'handoff_triggered', conversationId, metadata: { triggerType, noAgents: true } });
    return { assigned: false };
  }

  // Round-robin: pick agent with fewest active convs (simplified: pick first online)
  const agent = agents[0];
  const waitMinutes = Math.ceil(agents.length * 1.5);

  await sendHandoffAck(customer_phone, waitMinutes);
  await insertAuditLog({ eventType: 'handoff_triggered', conversationId, actorId: agent.id, metadata: { triggerType, triggerDetail } });

  return { assigned: true, agent };
}

module.exports = { triggerHandoff };
