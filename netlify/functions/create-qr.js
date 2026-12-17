const Razorpay = require("razorpay");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed" })
    };
  }

  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error("Razorpay API keys are missing");
    }

    const { amount } = JSON.parse(event.body || "{}");
    const rupees = Number(amount);

    if (!Number.isFinite(rupees) || rupees <= 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid payment amount" })
      };
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    const options = {
      type: "upi_qr",
      name: "VenduPro Smart Kiosk",
      usage: "single_use",
      fixed_amount: true,
      payment_amount: Math.round(rupees * 100),
      description: "Payment for Vending Items",
      close_by: Math.floor(Date.now() / 1000) + 180,
      notes: {
        machineId: "VenduPro-VM1"
      }
    };

    const qrCode = await razorpay.qrCode.create(options);
    return {
      statusCode: 200,
      body: JSON.stringify({
        ...qrCode,
        qrId: qrCode.id,
        imageUrl: qrCode.image_url
      })
    };
  } catch (error) {
    console.error("QR Error:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message || "Failed to create QR code" })
    };
  }
};
