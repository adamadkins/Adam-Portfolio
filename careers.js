// Join the team (/careers, Adam, 2026-12-11): the open jobs as a list on the left, the one you pick opens on the
// right (on a phone it takes the screen, with All jobs to go back), and Apply opens the application, one step at a
// time, built from the job's questions in jobs.js. Answers are kept on this device until sent (a closed tab or a
// dropped connection doesn't lose them), then sent to /api/apply with the resume, if there is one.
import { JOBS, jobById } from "/jobs.js?v=20261212a";

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const narrow = matchMedia("(max-width: 900px)");
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  drop(k) { try { localStorage.removeItem(k); } catch {} },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const opened = Date.now();

// ---------- The list and the job that's open ----------
const cards = $$(".cr-card[data-job]");
const jobs = $$(".cr-job[data-job]");
function show(id, { scroll = false } = {}) {
  const known = jobs.some((j) => j.dataset.job === id);
  if (!known) id = narrow.matches ? "" : jobs[0].dataset.job;
  jobs.forEach((j) => { j.hidden = j.dataset.job !== id; });
  cards.forEach((c) => c.classList.toggle("is-on", c.dataset.job === id));
  cards.forEach((c) => c.setAttribute("aria-current", c.dataset.job === id ? "true" : "false"));
  document.body.classList.toggle("cr-reading", Boolean(id) && narrow.matches);
  if (scroll && narrow.matches) scrollTo({ top: 0 });
}
cards.forEach((c) => c.addEventListener("click", (e) => {
  e.preventDefault();
  history.pushState(null, "", "#" + c.dataset.job);
  show(c.dataset.job, { scroll: true });
  if (!narrow.matches) $("#job-" + c.dataset.job)?.focus?.({ preventScroll: true });
}));
$$("[data-back]").forEach((a) => a.addEventListener("click", (e) => {
  e.preventDefault();
  if (history.state?.fromList || location.hash) history.pushState(null, "", location.pathname);
  show("");
  scrollTo({ top: 0 });
}));
addEventListener("popstate", () => show(location.hash.slice(1)));
narrow.addEventListener("change", () => show(location.hash.slice(1)));
show(location.hash.slice(1));

// ---------- The application ----------
const dialog = $("#cr-apply"), form = $(".cr-form", dialog), body = $("#cr-body"), progress = $("#cr-progress");
const errorBox = $("#cr-error"), prev = $("[data-prev]", dialog), next = $("[data-next]", dialog);
let job = null, step = 0, answers = {}, file = null, sending = false, done = false;
const key = () => "tlt:apply:" + job.id;

function field(q) {
  const id = "cr-" + q.id, v = answers[q.id] ?? "";
  const label = `<label class="cr-label" for="${id}">${esc(q.label)}${q.required ? "" : ' <span class="cr-opt">Optional</span>'}</label>`;
  const hint = q.hint && !/^Optional\.$/.test(q.hint) ? `<p class="cr-hint" id="${id}-hint">${esc(q.hint.replace(/ Optional\.$/, ""))}</p>` : "";
  const desc = hint ? ` aria-describedby="${id}-hint"` : "";
  if (q.type === "choice") {
    return `<fieldset class="cr-field cr-choices"><legend class="cr-label">${esc(q.label)}</legend>${hint}<div class="cr-chips">${q.options.map((o, i) =>
      `<label class="cr-chip"><input type="radio" name="${q.id}" value="${esc(o)}" ${o === v ? "checked" : ""} ${q.required && i === 0 ? "required" : ""}><span>${esc(o)}</span></label>`).join("")}</div></fieldset>`;
  }
  if (q.type === "long") {
    return `<div class="cr-field">${label}${hint}<textarea id="${id}" name="${q.id}" rows="5" maxlength="${q.max}" ${q.required ? "required" : ""}${desc}>${esc(v)}</textarea></div>`;
  }
  if (q.type === "file") {
    return `<div class="cr-field">${label}${hint}<label class="cr-file"><input id="${id}" name="${q.id}" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"${desc}><span class="cr-file-button">Choose a file</span><span class="cr-file-name">${file ? esc(file.name) : "No file chosen"}</span></label>${file ? '<button class="cr-file-remove" type="button" data-unfile>Remove</button>' : ""}</div>`;
  }
  if (q.type === "agree") {
    return `<label class="cr-agree"><input type="checkbox" name="${q.id}" value="yes" ${v === "yes" ? "checked" : ""} ${q.required ? "required" : ""}><span>${esc(q.label)}</span></label>`;
  }
  const type = { email: "email", tel: "tel", url: "url" }[q.type] || "text";
  const extra = q.type === "url" ? ' inputmode="url" placeholder="https://"' : "";
  return `<div class="cr-field">${label}${hint}<input id="${id}" name="${q.id}" type="${type}" value="${esc(v)}" maxlength="${q.max}" ${q.auto ? `autocomplete="${q.auto}"` : ""} ${q.required ? "required" : ""}${extra}${desc}></div>`;
}

function review() {
  const rows = job.steps.filter((s) => !s.review).map((s, i) => {
    const items = s.questions.map((q) => {
      const v = q.type === "file" ? (file ? file.name : "") : answers[q.id];
      return v ? `<div class="cr-review-row"><dt>${esc(q.label)}</dt><dd>${esc(v).replace(/\n/g, "<br>")}</dd></div>` : "";
    }).join("");
    return `<section class="cr-review"><div class="cr-review-head"><h3>${esc(s.title)}</h3><button class="cr-edit" type="button" data-goto="${i}">Edit</button></div><dl>${items}</dl></section>`;
  }).join("");
  return rows;
}

function render() {
  const s = job.steps[step];
  $("#cr-apply-job").textContent = job.id === "general" ? "Tell us about you" : "Apply: " + job.title;
  $("#cr-apply-title").textContent = s.title;
  progress.innerHTML = job.steps.map((st, i) =>
    `<li class="${i < step ? "is-done" : i === step ? "is-on" : ""}" ${i === step ? 'aria-current="step"' : ""}><span>${esc(st.title)}</span></li>`).join("");
  body.innerHTML = (s.review ? review() : "") + s.questions.map(field).join("") +
    (step === 0 ? '<p class="cr-note">Your answers stay on this device until you send them.</p>' : "") +
    '<input class="cr-honey" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">';
  prev.hidden = step === 0;
  next.textContent = s.review ? "Send my application" : "Continue";
  errorBox.textContent = "";
  body.scrollTop = 0;
  dialog.querySelector(".cr-form").scrollTop = 0;
}

function collect() {
  for (const q of job.steps[step].questions) {
    if (q.type === "file") continue;
    if (q.type === "choice") answers[q.id] = form.querySelector(`[name="${q.id}"]:checked`)?.value || "";
    else if (q.type === "agree") answers[q.id] = form.querySelector(`[name="${q.id}"]`)?.checked ? "yes" : "";
    else answers[q.id] = form.querySelector(`[name="${q.id}"]`)?.value.trim() ?? "";
  }
  store.set(key(), { answers, step, at: Date.now() });
}

function check() {
  for (const q of job.steps[step].questions) {
    const v = answers[q.id];
    const el = form.querySelector(`[name="${q.id}"]`);
    const fail = (msg) => { errorBox.textContent = msg; el?.focus(); return false; };
    if (q.type === "file") continue;
    if (q.required && !v) return fail(q.type === "agree" ? "Please tick the box to send it." : q.type === "choice" ? `Please pick an answer for “${q.label}”` : `Please fill in “${q.label}”`);
    if (!v) continue;
    if (q.type === "email" && !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(v)) return fail("Please check your email address.");
    if (q.type === "tel" && !/^[0-9+().\-\s]{7,40}$/.test(v)) return fail("Please check your phone number.");
    if (q.type === "long" && q.min && v.length < q.min) return fail(`Please say a little more for “${q.label}”`);
    if (q.type === "url" && /\s/.test(v)) return fail("Please check the link.");
  }
  return true;
}

function open(id) {
  job = jobById(id);
  if (!job) return;
  const saved = store.get(key());
  answers = saved?.answers || {};
  step = Math.min(saved?.step || 0, job.steps.length - 1);
  file = null; done = false;
  form.hidden = false;
  $(".cr-done", dialog)?.remove();
  $$(".cr-apply-foot, .cr-progress", dialog).forEach((el) => { el.hidden = false; });
  render();
  dialog.showModal();
  document.documentElement.classList.add("cr-locked");
  setTimeout(() => form.querySelector("input:not([type=hidden]):not(.cr-honey), textarea")?.focus({ preventScroll: true }), 60);
}
function close() {
  if (!done && job) collect();
  dialog.close();
}
dialog.addEventListener("close", () => document.documentElement.classList.remove("cr-locked"));
$$("[data-apply]").forEach((b) => b.addEventListener("click", () => open(b.dataset.apply)));
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) return close();
  if (e.target.closest("[data-close]")) return close();
  const go = e.target.closest("[data-goto]");
  if (go) { collect(); step = Number(go.dataset.goto); render(); return; }
  if (e.target.closest("[data-unfile]")) { file = null; render(); }
});
dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
form.addEventListener("change", (e) => {
  if (e.target.type === "file") {
    const f = e.target.files?.[0];
    if (f && f.size > 5 * 1024 * 1024) { errorBox.textContent = "That file is over 5 MB. Please pick a smaller one."; e.target.value = ""; return; }
    if (f && !/\.(pdf|docx?)$/i.test(f.name)) { errorBox.textContent = "Please pick a PDF or Word file."; e.target.value = ""; return; }
    file = f || null; collect(); render();
  }
});
form.addEventListener("input", () => { errorBox.textContent = ""; });
prev.addEventListener("click", () => { collect(); step = Math.max(0, step - 1); render(); });
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (sending) return;
  collect();
  if (!check()) return;
  if (!job.steps[step].review) { step++; render(); return; }
  sending = true; next.disabled = true; prev.disabled = true; next.textContent = "Sending…";
  const data = new FormData();
  data.set("job", job.id);
  for (const [k, v] of Object.entries(answers)) if (v) data.set(k, v);
  if (file) data.set("resume", file, file.name);
  data.set("_honey", form.querySelector(".cr-honey")?.value || "");
  data.set("_e", String(Date.now() - opened));
  try {
    const r = await fetch("/api/apply", { method: "POST", headers: { Accept: "application/json" }, body: data });
    const result = await r.json();
    if (!r.ok || !result.accepted) throw new Error(result.message || "That didn't go through. Please try again.");
    done = true;
    store.drop(key());
    finished();
  } catch (err) {
    errorBox.textContent = err instanceof TypeError || err instanceof SyntaxError
      ? "That didn't go through. Check your connection and try again, or email hello@tlt-studios.com." : err.message;
    next.textContent = "Send my application";
  } finally { sending = false; next.disabled = false; prev.disabled = false; if (done) next.textContent = "Send my application"; }
});

function finished() {
  const first = (answers.name || "").split(/\s+/)[0];
  $$(".cr-apply-foot, .cr-progress", dialog).forEach((el) => { el.hidden = true; });
  $("#cr-apply-title").textContent = "Sent.";
  body.innerHTML = `<div class="cr-done"><svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="var(--ink)"/><path d="M15 24.5l6 6 12-13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <h3>Thanks${first ? ", " + esc(first) : ""}. Your application is on its way to Adam.</h3>
    <p>He reads every one himself. If it looks like a fit, he’ll email you to set up a short call. We also sent a note to ${esc(answers.email || "your email")} so you know it arrived.</p>
    <button class="tlt-btn tlt-btn-primary" type="button" data-close>Done</button></div>`;
}

// Jobs listed in the page but missing from jobs.js would open nothing; say so in the console for whoever edits them.
jobs.forEach((j) => { if (!JOBS.some((x) => x.id === j.dataset.job)) console.warn("No questions in jobs.js for", j.dataset.job); });
