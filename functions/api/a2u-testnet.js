export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const apiKey = env.TESTNET_PI_API_KEY || env.PI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ success: false, error: "TESTNET_PI_API_KEY is missing" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = await request.json();
    const {
      uid,
      amount = 0.01,
      memo = "Testnet A2U payment",
      paymentId: inputPaymentId,
      txid: inputTxid
    } = body;

    const headers = {
      "Authorization": `Key ${apiKey}`,
      "Content-Type": "application/json"
    };

    if (inputPaymentId) {
      let txid = inputTxid || null;

      if (!txid) {
        const checkRes = await fetch(`https://api.minepi.com/v2/payments/${inputPaymentId}`, {
          method: "GET",
          headers
        });
        if (checkRes.ok) {
          const details = await checkRes.json();
          txid = details.transaction?.txid || null;
        }
      }

      if (!txid) {
        return new Response(
          JSON.stringify({
            success: false,
            paymentId: inputPaymentId,
            error: "txid is not available yet"
          }),
          { status: 202, headers: { "Content-Type": "application/json" } }
        );
      }

      const completeRes = await fetch(`https://api.minepi.com/v2/payments/${inputPaymentId}/complete`, {
        method: "POST",
        headers,
        body: JSON.stringify({ txid })
      });

      const completedData = await completeRes.json();
      return new Response(
        JSON.stringify({
          success: completeRes.ok,
          paymentId: inputPaymentId,
          txid,
          data: completedData
        }),
        { status: completeRes.ok ? 200 : completeRes.status, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!uid) {
      return new Response(
        JSON.stringify({ success: false, error: "Recipient uid is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const createRes = await fetch("https://api.minepi.com/v2/payments", {
      method: "POST",
      headers,
      body: JSON.stringify({
        payment: {
          amount: Number(amount),
          memo,
          metadata: {},
          uid
        }
      })
    });

    const createdPayment = await createRes.json();
    if (!createRes.ok) {
      return new Response(
        JSON.stringify({ success: false, status: createRes.status, data: createdPayment }),
        { status: createRes.status, headers: { "Content-Type": "application/json" } }
      );
    }

    const paymentId = createdPayment.identifier;
    const txid = createdPayment.transaction?.txid || null;

    if (!txid) {
      return new Response(
        JSON.stringify({
          success: true,
          status: "created",
          paymentId,
          payment: createdPayment
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    const completeRes = await fetch(`https://api.minepi.com/v2/payments/${paymentId}/complete`, {
      method: "POST",
      headers,
      body: JSON.stringify({ txid })
    });

    const completedData = await completeRes.json();
    return new Response(
      JSON.stringify({
        success: completeRes.ok,
        paymentId,
        txid,
        data: completedData
      }),
      { status: completeRes.ok ? 200 : completeRes.status, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}


