const Razorpay = require('razorpay');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  try {
    const { amount, items } = JSON.parse(event.body);
    const amountInPaise = Math.round(Number(amount) * 100);

    const options = {
      type: "upi_qr",
      name: "VenduPro Smart Kiosk",
      usage: "single_use",
      fixed_amount: true,
      payment_amount: amountInPaise,
      description: "Payment for Vending Items",
      notes: {
        itemsJson: JSON.stringify(items || [])
      },
      close_by: Math.floor(Date.now() / 1000) + 600
    };

    const qrCode = await razorpay.qrCode.create(options);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(qrCode)
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error.message })
    };
  }
};
