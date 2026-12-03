export async function onRequestGet(context) {
  const { request, env } = context;
  const key = request.headers.get("x-admin-key");
  const secret = env.ADMIN_SECRET_KEY || "123456";

  if (key !== secret) {
    return new Response(JSON.stringify({ ok: false, error: "مفتاح الأدمن غير صحيح" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }

  const raw = await env.SMARTCALC_KV.get("telemetry");
  const store = raw ? JSON.parse(raw) : { users: {}, events: [] };
  const usersList = Object.values(store.users);
  const calcEvents = store.events.filter(e => e.type === "calculator_use");
  const totalPi = calcEvents.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  return new Response(JSON.stringify({
    ok: true,
    stats: {
      registeredUsers: usersList.length,
      totalCalcUses: calcEvents.length,
      totalPiCollected: Number(totalPi.toFixed(7)),
      complaintsCount: store.events.filter(e => e.type === "complaint").length
    },
    users: usersList.sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen)),
    events: store.events.slice(0, 200)
  }), {
    headers: { "Content-Type": "application/json" }
  });
}
