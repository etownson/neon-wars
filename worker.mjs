const gameOrigin = "https://neon-wars.lamest.games";

const ranking = `
  SELECT name, score, wave
  FROM scores
  ORDER BY score DESC, wave DESC, submitted_at, run_id
  LIMIT 10
`;
const namePattern = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,15}$/;
const runPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

function json(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

async function readSubmission(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;

  const bytes = new Uint8Array(512);
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (length + value.length > bytes.length) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, length);
    length += value.length;
  }

  try {
    return JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/leaderboard") return new Response(null, { status: 404 });

    const origin = request.headers.get("Origin");
    if (origin && origin !== gameOrigin) {
      return json({ error: "Origin not allowed." }, 403, { Vary: "Origin" });
    }

    const cors = {
      "Access-Control-Allow-Origin": gameOrigin,
      Vary: "Origin",
    };
    const reply = (body, status, headers) => json(body, status, { ...cors, ...headers });

    try {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            ...cors,
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Max-Age": "600",
          },
        });
      }

      if (request.method === "GET") {
        const { results } = await env.DB.prepare(ranking).all();
        return reply({ scores: results });
      }

      if (request.method !== "POST") {
        return reply({ error: "Method not allowed." }, 405, { Allow: "GET, POST, OPTIONS" });
      }
      if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
        return reply({ error: "Expected JSON." }, 415);
      }

      const { name, score, wave, runId } = (await readSubmission(request)) ?? {};
      if (typeof name !== "string" || !namePattern.test(name) || name !== name.trim() ||
          typeof runId !== "string" || !runPattern.test(runId) ||
          !Number.isSafeInteger(score) || score < 1 ||
          !Number.isSafeInteger(wave) || wave < 1) {
        return reply({ error: "Invalid score or callsign." }, 400);
      }

      const [, { results }] = await env.DB.batch([
        env.DB.prepare(`
          INSERT INTO scores (run_id, name, score, wave) VALUES (?, ?, ?, ?)
          ON CONFLICT (run_id) DO NOTHING
        `).bind(runId, name, score, wave),
        env.DB.prepare(ranking),
      ]);
      return reply({ scores: results });
    } catch (error) {
      console.error("Leaderboard request failed", error);
      return reply({ error: "Leaderboard temporarily unavailable." }, 503);
    }
  },
};
