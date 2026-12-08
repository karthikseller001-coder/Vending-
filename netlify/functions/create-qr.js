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
    
    // Convert Rupee amount topaise for Razorpay
    const amountInPaise = Math.round(amount * 100);

    const options = {
      type: "order_invoice",
      name: "VenduPro Smart Kiosk",
      description: "Payment for Vending Items",
      amount: amountInPaise,
      currency: "INR",
      customer: {
        name: "Walk-in Customer",
        email: "customer@vendupro.local",
        contact: "9876543210"
      },
      notes: {
        itemsJson: JSON.stringify(items)
      },
      expire_by: Math.floor(Date.now() / 1000) + 600 // 10 minutes expiry
    };

    const qrCode = await razorpay.qrcode.create(options);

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
