// Quote requests from /quote (Adam, 2026-12-11). The page sends JSON: { answers, _honey, _e }. Every answer is checked
// against the questions in estimate.js (so a page can't add fields, skip required ones, or pick a price), and the price
// is worked out again here with the same estimate(). The request is emailed to hello@ from forms@ (Reply-To the person),
// a line goes to studio_pings so the portal pushes it to Adam's phone, the person gets their estimate by email, and the
// estimate comes back to the page to show.
import { STEPS, checkAnswers, estimate, monthlyLine, money, labelOf, FINE_PRINT } from "../../estimate.js";
import { logoAttachment } from "./email-logo.js";
import { EMAIL_HEAD, NAVY_PANEL, keepLight, escape, spamReason, ping } from "./contact.js";

const TO = "hello@tlt-studios.com";
const FORM_SENDER = "forms@tlt-studios.com";
const MAX_BODY = 32 * 1024;
const NEEDS = { business: "A website for a business", portfolio: "A portfolio", event: "A website for an event" };

const json = (status, body) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...(status === 429 ? { "Retry-After": "60" } : {}) },
});
const no = (status, message) => json(status, { accepted: false, message });

// Each answer that was given, as { label, value } in the order the questions are asked.
export function answerRows(a) {
  const rows = [], seen = new Set(["name", "email"]);
  for (const step of STEPS) for (const q of step.questions) {
    if (!(q.id in a) || seen.has(q.id)) continue;
    seen.add(q.id);
    const v = a[q.id];
    const value = Array.isArray(v) ? v.map((x) => labelOf(q, x)).join(", ") : labelOf(q, v);
    if (value) rows.push({ label: q.label, value });
  }
  return rows;
}

const lineText = (l) => `${l.label}: ${money(l.amount)}${l.was ? ` (grand opening price, usually ${money(l.was)})` : ""}`;
const lineHtml = (l) => `<tr><td style="padding:10px 0;border-top:1px solid #dce3e8;font-size:15px;line-height:1.5">${escape(l.label)}${l.was ? `<br><span style="color:#65727b;font-size:13px">Grand opening price, usually ${money(l.was)}</span>` : ""}</td><td align="right" style="padding:10px 0;border-top:1px solid #dce3e8;font-size:15px;white-space:nowrap;vertical-align:top">${money(l.amount)}</td></tr>`;

function estimateHtml(est) {
  const monthly = monthlyLine(est);
  return `<p style="margin:0 0 4px;color:#65727b;font-size:14px">Your estimate</p>`
    + `<p style="margin:0 0 10px;font-family:Georgia,'Times New Roman',serif;font-size:46px;line-height:1.05;letter-spacing:-1px;color:#14202e">${money(est.total)}</p>`
    + `<p style="margin:0 0 6px;font-size:16px;line-height:1.6">${escape(est.summary)}</p>`
    + (monthly ? `<p style="margin:0 0 6px;font-size:16px;line-height:1.6">${escape(monthly)}</p>` : "")
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 0;border-bottom:1px solid #dce3e8">${est.lines.map(lineHtml).join("")}</table>`
    + est.notes.map((n) => `<p style="margin:14px 0 0;font-size:14px;line-height:1.6;color:#4a5864">${escape(n)}</p>`).join("");
}
function estimateText(est) {
  const monthly = monthlyLine(est);
  return ["Estimate: " + money(est.total), est.summary, ...(monthly ? [monthly] : []), "", ...est.lines.map(lineText), ...(est.notes.length ? ["", ...est.notes] : [])];
}

export function quoteMessage(a, est) {
  const name = a.name, email = a.email;
  const rows = answerRows(a);
  const who = a.business ? `${name} (${a.business})` : name;
  return {
    to: TO,
    from: { email: FORM_SENDER, name: "TLT Studios website" },
    replyTo: { email, name },
    subject: `Quote request: ${who}, ${money(est.total)}`,
    text: [`A new quote request from the /quote page.`, "", "Name: " + name, "Email: " + email, "", ...estimateText(est), "",
      ...rows.flatMap((r) => [r.label, r.value, ""]), "Reply to this email to write back to " + name + "."].join("\n"),
    html: `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">${EMAIL_HEAD}</head><body class="body" style="margin:0;background:#f1f4f6;color:#14202e;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:auto;background:#fff;border:1px solid #dce3e8"><tr><td bgcolor="#14202e" style="padding:32px;${NAVY_PANEL};color:#fff"><img src="cid:tlt-logo" alt="" width="44" height="44" style="display:block;margin-bottom:22px;border:0">${keepLight(`<h1 style="margin:0;font-size:30px;line-height:1.15;letter-spacing:-1px">A quote request<span style="color:#8a9faf">.</span></h1><p style="margin:12px 0 0;color:#bdcbd5;font-size:15px">${escape(NEEDS[a.need] || "")}, from the /quote page</p>`)}</td></tr><tr><td style="padding:30px 32px"><h2 style="font-size:23px;line-height:1.4;margin:0 0 6px">${escape(who)}</h2><p style="margin:0 0 26px;font-size:15px;overflow-wrap:anywhere"><a href="mailto:${escape(email)}" style="color:#36566d">${escape(email)}</a>${a.phone ? ` · ${escape(a.phone)}` : ""}</p><div style="border-top:1px solid #dce3e8;padding-top:24px">${estimateHtml(est)}</div><div style="border-top:1px solid #dce3e8;margin-top:26px;padding-top:24px">${rows.map((r) => `<p style="font-size:13px;color:#6a8194;margin:0 0 6px;line-height:1.4">${escape(r.label)}</p><p style="margin:0 0 20px;font-size:16px;line-height:1.6;overflow-wrap:anywhere">${escape(r.value).replace(/\n/g, "<br>")}</p>`).join("")}</div><p style="margin:8px 0 0;padding-top:22px;border-top:1px solid #dce3e8;color:#65727b;font-size:13px;line-height:1.7">They saw this estimate on the page, with "${escape(FINE_PRINT)}" Just hit reply to write back to ${escape(name)}.</p></td></tr></table></td></tr></table></body></html>`,
    attachments: [logoAttachment()],
  };
}

export function estimateMessage(a, est) {
  const first = a.name.split(/\s+/)[0];
  const text = [`Hi ${first},`, "", "Thanks for telling me about your website. Here's the estimate from your answers.", "", ...estimateText(est), "",
    FINE_PRINT, "", "I'll email you to talk it over. If anything's changed, or you have a question, just reply to this email.", "",
    "Adam", "The Little Things Studios", "tlt-studios.com"].join("\n");
  return {
    to: a.email,
    from: { email: TO, name: "The Little Things Studios" },
    subject: `Your website estimate: ${money(est.total)}`,
    text,
    html: `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">${EMAIL_HEAD}</head><body class="body" style="margin:0;background:#f1f4f6;color:#14202e;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:auto;background:#fff;border:1px solid #dce3e8"><tr><td style="padding:34px 32px"><img src="cid:tlt-logo" alt="" width="44" height="44" style="display:block;margin-bottom:24px;border:0"><p style="margin:0 0 16px;font-size:16px;line-height:1.7">Hi ${escape(first)},</p><p style="margin:0 0 26px;font-size:16px;line-height:1.7">Thanks for telling me about your website. Here’s the estimate from your answers.</p>${estimateHtml(est)}<p style="margin:26px 0 0;padding:16px 18px;background:#f1f4f6;font-size:14px;line-height:1.6;color:#2d3b48">${escape(FINE_PRINT)}</p><p style="margin:24px 0 0;font-size:16px;line-height:1.7">I’ll email you to talk it over. If anything’s changed, or you have a question, just reply to this email.</p><p style="margin:20px 0 0;font-size:16px;line-height:1.7">Adam</p><p style="margin:28px 0 0;padding-top:20px;border-top:1px solid #dce3e8;color:#65727b;font-size:13px;line-height:1.7">The Little Things Studios · <a href="https://tlt-studios.com" style="color:#36566d">tlt-studios.com</a></p></td></tr></table></td></tr></table></body></html>`,
    attachments: [logoAttachment()],
  };
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if ((origin && origin !== new URL(request.url).origin) || request.headers.get("Sec-Fetch-Site") === "cross-site")
    return no(403, "Please ask for a quote from our website.");
  if (!(request.headers.get("Content-Type") || "").startsWith("application/json")) return no(415, "Please ask for a quote from our website.");
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY) return no(413, "That's too long to send. Please shorten your notes.");
  if (!env.CONTACT_EMAIL?.send || !env.CONTACT_RATE_LIMIT?.limit)
    return no(503, "Quotes are down for a moment. Please email hello@tlt-studios.com.");
  const { success } = await env.CONTACT_RATE_LIMIT.limit({ key: "quote:" + (request.headers.get("CF-Connecting-IP") || "unknown") });
  if (!success) return no(429, "Please wait a minute and send it again.");
  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return no(413, "That's too long to send. Please shorten your notes.");
    body = JSON.parse(text);
  } catch { return no(400, "That didn't come through. Please try again."); }
  if (!body || typeof body !== "object" || !body.answers || typeof body.answers !== "object") return no(400, "That didn't come through. Please try again.");
  const { answers, error, step } = checkAnswers(body.answers);
  if (error) return json(400, { accepted: false, message: error, step });
  const est = estimate(answers);
  // Bots: the hidden field, no time on the page, too fast, a link for a name, or spam words. They see an estimate too.
  const flat = new URLSearchParams(Object.entries(answers).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : v]));
  if (body._e !== undefined) flat.set("_e", String(body._e));
  if (body._honey) return json(200, { accepted: true, estimate: est });
  const spam = spamReason(flat);
  if (spam) { console.log("Quote spam dropped:", spam); return json(200, { accepted: true, estimate: est }); }
  try {
    const result = await env.CONTACT_EMAIL.send(quoteMessage(answers, est));
    if (!result?.messageId) throw new Error("no message id");
  } catch (sendError) {
    console.error("Quote not sent:", sendError?.code || sendError?.message || "unknown");
    return no(502, "That didn't go through. Please try again in a minute, or email hello@tlt-studios.com.");
  }
  const who = answers.business || answers.name;
  await ping(env, { kind: "inquiry", title: `New quote request from ${who}`, body: `${money(est.total)}: ${NEEDS[answers.need] || ""}${answers.trade ? ", " + answers.trade : ""}`, url: "/" });
  let emailed = false;
  try {
    if (env.CONTACT_CONFIRMATION_EMAIL?.send) {
      const ok = await env.CONTACT_RATE_LIMIT.limit({ key: "quote-confirm:" + answers.email.toLowerCase() });
      if (ok.success) { await env.CONTACT_CONFIRMATION_EMAIL.send(estimateMessage(answers, est)); emailed = true; }
    }
  } catch (receiptError) { console.warn("Quote estimate email not sent:", receiptError?.code || "unknown"); }
  return json(200, { accepted: true, estimate: est, emailed });
}
