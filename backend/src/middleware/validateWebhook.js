const crypto = require('crypto');

function validateWhatsAppWebhook(req, res, next) {
  const signature = req.headers['x-hub-signature-256'];
  if (!signature) {
    return res.status(401).json({ error: 'Missing signature' });
  }

  const appSecret = process.env.WA_APP_SECRET;
  if (!appSecret) {
    console.warn('[webhook] WA_APP_SECRET not set — skipping validation (dev mode)');
    return next();
  }

  const rawBody = req.body; // raw buffer from express.raw()
  const expectedSig = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  // Parse body after verification
  req.body = JSON.parse(rawBody.toString());
  next();
}

module.exports = { validateWhatsAppWebhook };
