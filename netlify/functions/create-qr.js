exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Method Not Allowed" })
    };
  }

  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error("Razorpay API keys are missing");
    }

    const { amount, items } = JSON.parse(event.body || "{}");
    const rupees = Number(amount);

    if (!Number.isFinite(rupees) || rupees <= 0) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Invalid payment amount" })
      };
    }

    const amountInPaise = Math.round(rupees * 100);
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    const options = {
      type: "upi_qr",
      name: "VenduPro Smart Kiosk",
      usage: "single_use",
      fixed_amount: true,
      payment_amount: amountInPaise,
      description: "Payment for Vending Items",
      close_by: Math.floor(Date.now() / 1000) + 180,
      notes: {
        machineId: "VenduPro-VM1"
      }
    };

    const qrCode = await razorpay.qrCode.create(options);
    console.log("QR CREATED:", qrCode.id);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(qrCode)
    };
  } catch (error) {
    console.error("RAZORPAY QR ERROR:", error);
    const razorpayError = error?.error || {};
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: razorpayError.description || error?.message || "Unknown Razorpay Error",
        code: razorpayError.code || null
      })
    };
  }
};
