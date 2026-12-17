const Razorpay = require('razorpay');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  const params = event.queryStringParameters || {};
  const qrId = (params.qrId || params.qr_id || '').trim();

  if (!qrId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing qr_id parameter' }),
    };
  }

  try {
    const qrCode = await razorpay.qrCode.fetch(qrId);
    const isPaid =
      qrCode.status === 'closed' ||
      qrCode.status === 'paid' ||
      qrCode.close_reason === 'paid';

    return {
      statusCode: 200,
      body: JSON.stringify({
        ...qrCode,
        paid: isPaid,
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
