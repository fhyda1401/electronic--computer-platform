export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const paymentId = body?.paymentId || body?.payment_id || body?.payment?.identifier;
  const apiKey = (process.env.PI_API_KEY || "").trim();

  if (!paymentId) {
    console.error("Missing paymentId. Received body:", body);
    return res.status(400).json({ error: "paymentId is required" });
  }

  if (!apiKey) {
    console.error("Missing PI_API_KEY in environment");
    return res.status(500).json({ error: "PI_API_KEY is missing" });
  }

  try {
    const response = await fetch(
      `https://api.minepi.com/v2/payments/${paymentId}/approve`,
      {
        method: "POST",
        headers: {
          Authorization: `Key ${apiKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    const text = await response.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }

    if (!response.ok) {
      console.error("Pi approve failed:", response.status, data);
      return res.status(response.status).json(data);
    }

    return res.status(200).json(data);
  } catch (err) {
    console.error("Approve exception:", err);
    return res.status(500).json({ error: "Approve request failed", details: err.message });
  }
}

