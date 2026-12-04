/**
 * Waitloop edge proxy.
 *
 * Cloudflare terminates TLS and forwards every request to the origin over a
 * private shared secret. The origin (Caddy) refuses anything without the
 * header, so the EC2 box is not directly usable even though port 8080 is open.
 */

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    const origin = env.ORIGIN;
    if (!origin) {
      return new Response("Waitloop edge is not configured", { status: 500 });
    }

    if (incoming.pathname === "/__edge") {
      const targets = [
        origin + "/health",
        "https://httpbin.org/status/200",
        "http://34.204.115.132.sslip.io:8080/health",
      ];
      const results = [];
      for (const t of targets) {
        try {
          const r = await fetch(t, { redirect: "manual" });
          const text = await r.text();
          results.push({
            target: t,
            status: r.status,
            headers: Object.fromEntries(r.headers),
            body: text.slice(0, 300),
          });
        } catch (error) {
          results.push({ target: t, error: String(error) });
        }
      }
      return new Response(JSON.stringify({ origin, results }, null, 2), {
        headers: { "content-type": "application/json" },
      });
    }

    const target = new URL(incoming.pathname + incoming.search, origin);
    const headers = new Headers(request.headers);
    headers.set("X-Waitloop-Edge", env.EDGE_SECRET);
    headers.set("X-Forwarded-Host", incoming.host);
    headers.set("X-Forwarded-Proto", "https");

    const init = {
      method: request.method,
      headers,
      redirect: "manual",
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
    }

    let response;
    try {
      response = await fetch(target.toString(), init);
    } catch (error) {
      return new Response(
        JSON.stringify({ error: "origin_unreachable", detail: String(error) }),
        { status: 502, headers: { "content-type": "application/json" } },
      );
    }

    const out = new Headers(response.headers);
    out.set("X-Edge", "waitloop");
    out.set("X-Content-Type-Options", "nosniff");
    out.set("Referrer-Policy", "strict-origin-when-cross-origin");
    out.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    out.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

    // Never let the origin leak its private address in a redirect.
    const location = out.get("location");
    if (location) {
      try {
        const loc = new URL(location);
        if (loc.host !== incoming.host) {
          out.set("location", `${incoming.origin}${loc.pathname}${loc.search}${loc.hash}`);
        }
      } catch {
        // relative redirect, leave as-is
      }
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: out,
    });
  },
};
