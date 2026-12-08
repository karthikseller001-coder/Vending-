const crypto = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const signature = event.headers['x-razorpay-signature'];
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SIGNING_SECRET;

  if (!webhookSecret?.trim()) {
    return {
      statusCode: 503,
      body: JSON.stringify({ error: 'Webhook verification is not configured' }),
    };
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(event.body)
    .digest('hex');

  if (signature === expectedSignature) {
    const eventData = JSON.parse(event.body);
    return {
      statusCode: 200,
      body: JSON.stringify({ status: 'success' }),
    };
  }

  return {
    statusCode: 400,
    body: JSON.stringify({ error: 'Invalid signature' }),
  };
};
