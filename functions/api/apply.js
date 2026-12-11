// Applications from /careers (Adam, 2026-12-11). The page sends multipart form data: the job's id, each answer under
// its question's id (see jobs.js), an optional resume file, and the spam fields every form here sends (_honey, _e).
// Every answer is checked against the job's own questions, so a page can't add fields or skip required ones. The
// application is emailed to hello@ from forms@ (Reply-To the applicant, the resume attached), a line goes to
// studio_pings so the portal pushes it to Adam's phone, and the applicant gets a short "we got it" email.
import { JOBS, jobById, questionsOf } from "../../jobs.js";
import { logoAttachment } from "./email-logo.js";
import { EMAIL_HEAD, NAVY_PANEL, keepLight, escape, spamReason, ping } from "./contact.js";

const TO = "hello@tlt-studios.com";
const FORM_SENDER = "forms@tlt-studios.com";
const MAX_BODY = 6 * 1024 * 1024;
const MAX_FILE = 5 * 1024 * 1024;
// What a resume may be: the type the browser says, and the first bytes of the file itself.
const RESUME = {
  pdf: { type: "application/pdf", magic: [0x25, 0x50, 0x44, 0x46] },                                                  // %PDF
  docx: { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", magic: [0x50, 0x4b, 0x03, 0x04] }, // a zip
  doc: { type: "application/msword", magic: [0xd0, 0xcf, 0x11, 0xe0] },
};
const EMAIL = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;
const CONTROL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;

const json = (status, message, accepted = false) => Response.json({ accepted, message }, {
  status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...(status === 429 ? { "Retry-After": "60" } : {}) },
});

// Checks one job's answers. Returns { answers: [{ q, value }], resume } or { error }.
export async function readApplication(job, data) {
  const answers = [];
  let resume = null;
  for (const q of questionsOf(job)) {
    if (q.type === "file") {
      const file = data.get(q.id);
      if (!file || typeof file === "string" || !file.size) continue;
      if (file.size > MAX_FILE) return { error: "Your resume is over 5 MB. Please send a smaller file." };
      const ext = String(file.name || "").toLowerCase().match(/\.(pdf|docx?|)$/)?.[1];
      const kind = RESUME[ext];
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!kind || !kind.magic.every((b, i) => bytes[i] === b))
        return { error: "Your resume needs to be a PDF or Word file." };
      const base = String(file.name).replace(/\.[^.]*$/, "").replace(/[^\w .()-]+/g, "").trim().slice(0, 60) || "resume";
      resume = { filename: base + "." + ext, content: bytes.buffer, type: kind.type, disposition: "attachment" };
      continue;
    }
    const value = String(data.get(q.id) ?? "").trim();
    if (q.type === "agree") {
      if (q.required && value !== "yes") return { error: "Please tick the box on the last step." };
      continue;
    }
    if (!value) {
      if (q.required) return { error: `Please answer "${q.label}"` };
      continue;
    }
    const long = q.type === "long";
    if (value.length > (q.max || 300) || (CONTROL.test(value)) || (!long && /[\r\n]/.test(value)) || (long && value.includes("\0")))
      return { error: `Please check your answer to "${q.label}"` };
    if (long && q.min && value.length < q.min) return { error: `Please say a little more for "${q.label}"` };
    if (q.type === "email" && !EMAIL.test(value)) return { error: "Please check your email address." };
    if (q.type === "tel" && !/^[0-9+().\-\s]{7,40}$/.test(value)) return { error: "Please check your phone number." };
    if (q.type === "url" && (!/^https?:\/\/[^\s<>]+$/i.test(value) && !/^[\w-]+(\.[\w-]+)+(\/[^\s<>]*)?$/.test(value)))
      return { error: "Please check the link about you." };
    if (q.type === "choice" && !q.options.includes(value)) return { error: `Please pick an answer for "${q.label}"` };
    if (q.type === "text" && /[<>]/.test(value)) return { error: `Please check your answer to "${q.label}"` };
    answers.push({ q, value });
  }
  return { answers, resume };
}

export function applicationMessage(job, answers, resume) {
  const get = (id) => answers.find((a) => a.q.id === id)?.value || "";
  const name = get("name"), email = get("email");
  const rest = answers.filter((a) => !["name", "email"].includes(a.q.id));
  const lines = rest.map((a) => `${a.q.label}\n${a.value}`);
  const rows = rest.map((a) => `<p style="font-size:13px;color:#6a8194;margin:0 0 6px;line-height:1.4">${escape(a.q.label)}</p><p style="margin:0 0 22px;font-size:16px;line-height:1.6;overflow-wrap:anywhere">${escape(a.value).replace(/\n/g, "<br>")}</p>`).join("");
  return {
    to: TO,
    from: { email: FORM_SENDER, name: "TLT Studios website" },
    replyTo: { email, name },
    subject: `Application: ${name} (${job.title})`,
    text: [`A new application for ${job.title}.`, "", "Name: " + name, "Email: " + email, "", ...lines.flatMap((l) => [l, ""]),
      resume ? "Their resume is attached: " + resume.filename : "No resume attached.", "", "Reply to this email to write back to " + name + "."].join("\n"),
    html: `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">${EMAIL_HEAD}</head><body class="body" style="margin:0;background:#f1f4f6;color:#14202e;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:auto;background:#fff;border:1px solid #dce3e8"><tr><td bgcolor="#14202e" style="padding:32px;${NAVY_PANEL};color:#fff"><img src="cid:tlt-logo" alt="" width="44" height="44" style="display:block;margin-bottom:22px;border:0">${keepLight(`<h1 style="margin:0;font-size:30px;line-height:1.15;letter-spacing:-1px">A new application<span style="color:#8a9faf">.</span></h1><p style="margin:12px 0 0;color:#bdcbd5;font-size:15px">${escape(job.title)}</p>`)}</td></tr><tr><td style="padding:30px 32px"><h2 style="font-size:23px;line-height:1.4;margin:0 0 6px">${escape(name)}</h2><p style="margin:0 0 26px;font-size:15px;overflow-wrap:anywhere"><a href="mailto:${escape(email)}" style="color:#36566d">${escape(email)}</a></p><div style="border-top:1px solid #dce3e8;padding-top:24px">${rows}</div><p style="margin:8px 0 0;padding-top:22px;border-top:1px solid #dce3e8;color:#65727b;font-size:13px;line-height:1.7">${resume ? "Their resume is attached (" + escape(resume.filename) + ")." : "No resume attached."} Just hit reply to write back to ${escape(name)}.</p></td></tr></table></td></tr></table></body></html>`,
    attachments: resume ? [logoAttachment(), resume] : [logoAttachment()],
  };
}

export function receiptMessage(job, name, email) {
  const first = name.split(/\s+/)[0];
  const what = job.id === "general" ? "your interest in working with" : `applying to be a ${job.title.toLowerCase()} with`;
  const text = [`Hi ${first},`, "", `Thanks for ${what} The Little Things Studios. Your application reached Adam, and he reads every one himself.`, "",
    "If it looks like a fit, he'll email you to set up a short call. There's nothing else you need to do.", "",
    "The Little Things Studios", "tlt-studios.com"].join("\n");
  return {
    to: email,
    from: { email: TO, name: "The Little Things Studios" },
    subject: "We got your application",
    text,
    html: `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">${EMAIL_HEAD}</head><body class="body" style="margin:0;background:#f1f4f6;color:#14202e;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:auto;background:#fff;border:1px solid #dce3e8"><tr><td style="padding:34px 32px"><img src="cid:tlt-logo" alt="" width="44" height="44" style="display:block;margin-bottom:24px;border:0"><h1 style="margin:0 0 18px;font-size:28px;line-height:1.2;letter-spacing:-.5px">We got your application.</h1><p style="margin:0 0 16px;font-size:16px;line-height:1.7">Hi ${escape(first)},</p><p style="margin:0 0 16px;font-size:16px;line-height:1.7">Thanks for ${escape(what)} The Little Things Studios. Your application reached Adam, and he reads every one himself.</p><p style="margin:0;font-size:16px;line-height:1.7">If it looks like a fit, he'll email you to set up a short call. There's nothing else you need to do.</p><p style="margin:28px 0 0;padding-top:20px;border-top:1px solid #dce3e8;color:#65727b;font-size:13px;line-height:1.7">The Little Things Studios · <a href="https://tlt-studios.com" style="color:#36566d">tlt-studios.com</a></p></td></tr></table></td></tr></table></body></html>`,
    attachments: [logoAttachment()],
  };
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if ((origin && origin !== new URL(request.url).origin) || request.headers.get("Sec-Fetch-Site") === "cross-site")
    return json(403, "Please apply from our Join the team page.");
  if (!(request.headers.get("Content-Type") || "").startsWith("multipart/form-data"))
    return json(415, "Please apply from our Join the team page.");
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY) return json(413, "That's too big to send. Please use a resume under 5 MB.");
  if (!env.CONTACT_EMAIL?.send || !env.CONTACT_RATE_LIMIT?.limit)
    return json(503, "Applications are down for a moment. Please email hello@tlt-studios.com.");
  const { success } = await env.CONTACT_RATE_LIMIT.limit({ key: "apply:" + (request.headers.get("CF-Connecting-IP") || "unknown") });
  if (!success) return json(429, "Please wait a minute and send it again.");
  let data;
  try { data = await request.formData(); } catch { return json(400, "That didn't come through. Please try again."); }
  // Bots: the hidden field, no time on the page, too fast, a link for a name, or spam words. They see a thank-you.
  if (data.get("_honey")) return json(200, "Thanks! Your application is on its way to Adam.", true);
  const texts = new URLSearchParams([...data.entries()].filter(([, v]) => typeof v === "string"));
  const spam = spamReason(texts);
  if (spam) { console.log("Application spam dropped:", spam); return json(200, "Thanks! Your application is on its way to Adam.", true); }
  const job = jobById(String(data.get("job") || ""));
  if (!job) return json(400, "That job isn't open anymore. Please pick one from the list.");
  const { answers, resume, error } = await readApplication(job, data);
  if (error) return json(400, error);
  const message = applicationMessage(job, answers, resume);
  try {
    const result = await env.CONTACT_EMAIL.send(message);
    if (!result?.messageId) throw new Error("no message id");
  } catch (sendError) {
    console.error("Application not sent:", sendError?.code || sendError?.message || "unknown");
    return json(502, "That didn't go through. Please try again in a minute, or email hello@tlt-studios.com.");
  }
  const name = answers.find((a) => a.q.id === "name").value, email = answers.find((a) => a.q.id === "email").value;
  await ping(env, { kind: "joining", title: `New application from ${name}`, body: job.title, url: "/" });
  try {
    if (env.CONTACT_CONFIRMATION_EMAIL?.send) {
      const ok = await env.CONTACT_RATE_LIMIT.limit({ key: "apply-confirm:" + email.toLowerCase() });
      if (ok.success) await env.CONTACT_CONFIRMATION_EMAIL.send(receiptMessage(job, name, email));
    }
  } catch (receiptError) { console.warn("Application receipt not sent:", receiptError?.code || "unknown"); }
  return json(200, "Thanks! Your application is on its way to Adam.", true);
}

export { JOBS };
