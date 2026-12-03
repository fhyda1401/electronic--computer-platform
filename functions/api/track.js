export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const evt = await request.json();
    if (!evt || !evt.type) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid event" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const raw = await env.SMARTCALC_KV.get("telemetry");
    const store = raw ? JSON.parse(raw) : { users: {}, events: [] };

    const record = {
      id: evt.id || "EVT-" + Date.now(),
      type: evt.type,
      user: evt.user || "زائر",
      device: evt.device || "Unknown",
      timestamp: evt.timestamp || new Date().toISOString(),
      calculator: evt.calculator || null,
      amount: evt.amount ?? null,
      discountApplied: Boolean(evt.discountApplied),
      ticketId: evt.ticketId || null
    };

    store.events.unshift(record);
    store.events = store.events.slice(0, 1000);

    if (evt.user && evt.user.startsWith("@")) {
      const u = store.users[evt.user] || {
        username: evt.user,
        firstSeen: record.timestamp,
        lastSeen: record.timestamp,
        loginsCount: 0,
        calcUsesCount: 0,
        totalPiPaid: 0,
        device: record.device
      };
      u.lastSeen = record.timestamp;
      u.device = record.device;
      if (evt.type === "login") u.loginsCount += 1;
      if (evt.type === "calculator_use") {
        u.calcUsesCount += 1;
        u.totalPiPaid = Number(((u.totalPiPaid || 0) + Number(evt.amount || 0)).toFixed(7));
      }
      store.users[evt.user] = u;
    }

    await env.SMARTCALC_KV.put("telemetry", JSON.stringify(store));
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
