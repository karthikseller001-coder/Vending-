const Razorpay = require('razorpay');

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: '',
    };
  }

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Method Not Allowed', paid: false }),
    };
  }

  // Validate Razorpay environment variables
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET in environment variables',
        paid: false,
      }),
    };
  }

  // Accept either qrId or qr_id from the frontend
  const params = event.queryStringParameters || {};
  const qrId = String(params.qrId || params.qr_id || '').trim();

  if (!qrId) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Missing qrId or qr_id query parameter',
        paid: false,
      }),
    };
  }

  const razorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  try {
    // 1. Fetch QR code details directly from Razorpay
    const qrCode = await razorpay.qrCode.fetch(qrId);

    const status = String(qrCode.status || '').toLowerCase();
    const closeReason = String(qrCode.close_reason || '').toLowerCase();
    const amountReceived = Number(qrCode.payments_amount_received || 0);
    const countReceived = Number(qrCode.payments_count_received || 0);

    // 2. Determine if payment is confirmed
    let isPaid =
      status === 'paid' ||
      (status === 'closed' && closeReason === 'paid') ||
      amountReceived > 0 ||
      countReceived > 0;

    // 3. Fallback: check QR payments list if available and not yet marked paid
    if (!isPaid && razorpay.qrCode && typeof razorpay.qrCode.fetchAllPayments === 'function') {
      try {
        const paymentsResp = await razorpay.qrCode.fetchAllPayments(qrId, { count: 10 });
        const items = Array.isArray(paymentsResp?.items) ? paymentsResp.items : [];
        if (items.some((p) => ['captured', 'authorized'].includes(String(p.status || '').toLowerCase()))) {
          isPaid = true;
        }
      } catch (payErr) {
        console.warn('fetchAllPayments fallback skipped:', payErr.message);
      }
    }

    // Always return HTTP 200 with clear paid boolean for index.html polling
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        id: qrCode.id,
        status: qrCode.status,
        close_reason: qrCode.close_reason || null,
        payments_amount_received: amountReceived,
        payments_count_received: countReceived,
        paid: Boolean(isPaid),
      }),
    };
  } catch (error) {
    const errMsg = error?.error?.description || error?.message || 'Failed to check payment status';
    console.error('check-payment error:', errMsg);
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: errMsg,
        paid: false,
      }),
    };
  }
};
