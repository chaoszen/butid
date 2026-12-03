// Fail-closed scaffold. No upstream calls or billing until implemented.
export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ status: "ok", service: "butid-gateway", ready: false });
    }
    return Response.json({ error: { message: "Gateway is not configured", type: "service_unavailable" } }, { status: 503 });
  }
};
