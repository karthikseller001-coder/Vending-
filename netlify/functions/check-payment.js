const Razorpay = require('razorpay');

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

exports.handler = async (event) => {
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

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET',
        paid: false,
      }),
    };
  }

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
    const qrCode = await razorpay.qrCode.fetch(qrId);

    const status = String(qrCode.status || '').toLowerCase();
    const closeReason = String(qrCode.close_reason || '').toLowerCase();
    const amountReceived = Number(qrCode.payments_amount_received || 0);
    const countReceived = Number(qrCode.payments_count_received || 0);

    let isPaid =
      status === 'paid' ||
      (status === 'closed' && closeReason === 'paid') ||
      amountReceived > 0 ||
      countReceived > 0;

    let paymentId = '';
    let vpa = '';

    if (razorpay.qrCode && typeof razorpay.qrCode.fetchAllPayments === 'function') {
      try {
        const paymentsResp = await razorpay.qrCode.fetchAllPayments(qrId, { count: 10 });
        const items = Array.isArray(paymentsResp?.items) ? paymentsResp.items : [];
        const capturedOrAuth = items.find((p) =>
          ['captured', 'authorized'].includes(String(p.status || '').toLowerCase())
        );

        if (capturedOrAuth) {
          isPaid = true;
          paymentId = capturedOrAuth.id || '';
          vpa = capturedOrAuth.vpa || capturedOrAuth.acquirer_data?.upi_transaction_id || '';
        }
      } catch (payErr) {
        console.warn('fetchAllPayments fallback skipped:', payErr.message);
      }
    }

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
        paymentId: paymentId,
        vpa: vpa,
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
