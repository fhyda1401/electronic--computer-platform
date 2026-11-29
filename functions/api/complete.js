export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    const body = await request.json().catch(() => ({}));
    const paymentId = body.paymentId;
    const txid = body.txid;

    if (!paymentId || !txid) {
      return new Response(JSON.stringify({ error: "paymentId and txid are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (!env.PI_API_KEY) {
      return new Response(JSON.stringify({ error: "PI_API_KEY is not configured in Cloudflare" }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    const piRes = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/complete`, {
      method: "POST",
      headers: {
        "Authorization": `Key ${env.PI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ txid })
    });

    const data = await piRes.json().catch(() => ({}));

    return new Response(JSON.stringify(data), {
      status: piRes.status,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
