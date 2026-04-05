const { getActiveRules } = require('../db/queries');

const FAILURE_THRESHOLD = parseInt(process.env.FAILURE_THRESHOLD || '3');

// Cache rules in memory, refresh every 60s
let cachedRules = [];
let lastFetch = 0;

async function getRules() {
  const now = Date.now();
  if (now - lastFetch > 60000) {
    cachedRules = await getActiveRules();
    lastFetch = now;
  }
  return cachedRules;
}

async function evaluate(messageText, conversation) {
  const text = messageText.toLowerCase().trim();
  const rules = await getRules();

  for (const rule of rules) {
    if (rule.rule_type === 'keyword' && text.includes(rule.rule_value.toLowerCase())) {
      return { handoff: true, trigger_type: 'keyword', trigger_detail: rule.rule_value };
    }
  }

  const failureCount = conversation.bot_message_count || 0;
  if (failureCount >= FAILURE_THRESHOLD) {
    return { handoff: true, trigger_type: 'repeated_failure', trigger_detail: `${failureCount} failures` };
  }

  return { handoff: false, response: generateBotResponse(text) };
}

function generateBotResponse(text) {
  if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
    return "Hello! Welcome to our support. How can I help you today?\n\nType *agent* or *human* at any time to speak with a live agent.";
  }
  if (text.includes('order') || text.includes('track')) {
    return "I can help with order tracking. Please share your order ID and I'll look into it for you.";
  }
  if (text.includes('price') || text.includes('cost')) {
    return "For pricing information, please visit our website or type *agent* to speak with our sales team.";
  }
  if (text.includes('hour') || text.includes('open') || text.includes('timing')) {
    return "Our support team is available Monday–Friday, 9AM–6PM IST. For urgent help, type *agent*.";
  }
  return "I'm sorry, I didn't quite understand that. Could you rephrase your question?\n\nOr type *agent* to speak with a human support agent.";
}

module.exports = { evaluate };
