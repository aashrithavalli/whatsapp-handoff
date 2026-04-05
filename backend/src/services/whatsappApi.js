const https = require('https');

const WA_PHONE_NUMBER_ID = process.env.WA_PHONE_NUMBER_ID;
const WA_ACCESS_TOKEN = process.env.WA_ACCESS_TOKEN;

async function sendMessage(to, text) {
  return sendRequest({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { body: text, preview_url: false }
  });
}

async function sendTemplate(to, templateName, components = []) {
  return sendRequest({
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: templateName,
      language: { code: 'en_US' },
      components
    }
  });
}

function sendRequest(payload) {
  // In mock/dev mode, just log the message
  if (!WA_PHONE_NUMBER_ID || !WA_ACCESS_TOKEN || WA_ACCESS_TOKEN === 'EAABs...') {
    console.log('[whatsapp-mock] Would send to', payload.to, ':', JSON.stringify(payload).substring(0, 100));
    return Promise.resolve({ messages: [{ id: 'mock_' + Date.now() }] });
  }

  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const options = {
      hostname: 'graph.facebook.com',
      path: `/v18.0/${WA_PHONE_NUMBER_ID}/messages`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${WA_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch (e) { reject(new Error('Failed to parse WA response')); }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function sendHandoffAck(customerPhone, waitMinutes = 5) {
  const msg = `Hi! You've been connected to our support team. An agent will join shortly. Estimated wait: ${waitMinutes} minutes.`;
  return sendMessage(customerPhone, msg);
}

async function sendAgentJoined(customerPhone, agentName, customerName = 'there') {
  const msg = `Hi ${customerName}! ${agentName} from our support team has joined. How can I help you today?`;
  return sendMessage(customerPhone, msg);
}

async function sendResolved(customerPhone) {
  const msg = `Your query has been resolved. Thank you for reaching out! Reply *HELP* any time to start a new chat.`;
  return sendMessage(customerPhone, msg);
}

async function sendNoAgentsAvailable(customerPhone, hours = 4) {
  const msg = `Our team is currently unavailable. We've saved your chat and will follow up within ${hours} hours.`;
  return sendMessage(customerPhone, msg);
}

module.exports = { sendMessage, sendTemplate, sendHandoffAck, sendAgentJoined, sendResolved, sendNoAgentsAvailable };
