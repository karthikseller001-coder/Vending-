
} catch (error) {
  console.error("RAZORPAY QR ERROR:", error);

  return {
    statusCode: 500,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      error: error?.message || "Unknown Razorpay Error",
      description: error?.error?.description || null,
      code: error?.error?.code || null
    })
  };
}
