import { onRequestPost as invoice } from "./functions/api/payments/invoice.js";
import { onRequestPost as contact } from "./functions/api/contact.js";
import { onRequestPost as apply } from "./functions/api/apply.js";
import { onRequestPost as quote } from "./functions/api/quote.js";
import { fail } from "./functions/api/payments/_shared.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    const routes = {
      "/api/payments/invoice": { POST: invoice },
      "/api/contact": { POST: contact },
      "/api/apply": { POST: apply },
      "/api/quote": { POST: quote }
    };
    const route = routes[url.pathname];
    if (!route) return fail("Not found.", 404);
    const handler = route[request.method];
    if (!handler) return new Response("Method not allowed", { status: 405, headers: { Allow: Object.keys(route).join(", ") } });
    try { return await handler({ request, env }); }
    catch (error) { console.error("Payment route error:", error); return fail("Payment service temporarily unavailable.", 503); }
  }
};
