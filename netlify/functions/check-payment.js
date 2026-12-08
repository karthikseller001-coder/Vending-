const Razorpay = require('razorpay');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  const qrId = event.queryStringParameters && event.queryStringParameters.qr_id;

  if (!qrId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing qr_id parameter' }),
    };
  }

  try {
    const qrCode = await razorpay.qrcode.fetch(qrId);
    return {
      statusCode: 200,
      body: JSON.stringify(qrCode),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
