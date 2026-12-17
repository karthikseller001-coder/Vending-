const Razorpay = require('razorpay');

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

/**
 * Netlify Serverless Function: Checks Razorpay QR code payment status.
 * Accepts `qrId` or `qr_id` via GET query parameters.
 */
exports.handler = async (event) => {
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
        error: 'Razorpay API keys are missing in environment variables',
        paid: false,
      }),
    };
  }

  const params = event.queryStringParameters || {};
  const rawQrId = params.qrId || params.qr_id || '';
  const qrId = String(rawQrId).trim();

  console.log('[check-payment] rawQueryString:', event.rawQueryString || '');
  console.log('[check-payment] params:', JSON.stringify(params));
  console.log('[check-payment] resolved qrId:', qrId || '<EMPTY>');

  if (!qrId) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Missing qrId / qr_id query parameter',
        receivedParams: params,
        paid: false,
      }),
    };
  }

  try {
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const qrCode = await razorpay.qrCode.fetch(qrId);

    // Check QR payments list as well in case status hasn't flipped to closed yet
    let hasCapturedPayment = false;
    try {
      if (typeof razorpay.qrCode.fetchAllPayments === 'function') {
        const paymentsRes = await razorpay.qrCode.fetchAllPayments(qrId);
        const items = Array.isArray(paymentsRes?.items) ? paymentsRes.items : [];
        hasCapturedPayment = items.some(
          (p) =>
            p?.status === 'captured' ||
            p?.status === 'authorized' ||
            Number(p?.amount || 0) > 0
        );
      }
    } catch (paymentsErr) {
      console.warn('[check-payment] fetchAllPayments fallback warning:', paymentsErr?.message || paymentsErr);
    }

    const amountReceivedPaise = Number(
      qrCode?.payments_amount_received ?? qrCode?.payment_amount_received ?? 0
    );
    const paymentsCountReceived = Number(qrCode?.payments_count_received ?? 0);

    const isPaid = Boolean(
      qrCode?.status === 'paid' ||
      qrCode?.status === 'closed' ||
      qrCode?.close_reason === 'paid' ||
      amountReceivedPaise > 0 ||
      paymentsCountReceived > 0 ||
      hasCapturedPayment
    );

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ...qrCode,
        id: qrCode?.id || qrId,
        qrId: qrCode?.id || qrId,
        paid: isPaid,
      }),
    };
  } catch (error) {
    const message =
      error?.error?.description ||
      error?.description ||
      error?.message ||
      'Failed to fetch QR payment status';

    const statusCode = Number.isInteger(error?.statusCode) ? error.statusCode : 500;

    return {
      statusCode,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: message,
        paid: false,
      }),
    };
  }
};
