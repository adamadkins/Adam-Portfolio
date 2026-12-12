// The website quote (/quote, Adam, 2026-12-11): one step at a time, built from the questions in estimate.js, then the
// person's details, then their estimate. Answers are kept on this device until sent (a closed tab or a dropped
// connection doesn't lose them), checked with the same rules the server uses, and sent to /api/quote, which works the
// price out again and sends it back to show here.
import { stepsFor, questionsOf, optionsFor, hintOf, tagOf, checkAnswers, money, monthlyLine, FINE_PRINT } from "/estimate.js?v=20261212b";

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const KEY = "tlt:quote", DONE = "tlt:quote:done";
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  drop(k) { try { localStorage.removeItem(k); } catch {} },
};
const opened = Date.now();

const form = $("#q-form"), body = $("#q-body"), progress = $("#q-progress"), count = $("#q-count"), title = $("#q-step-title");
const errorBox = $("#q-error"), prev = $("[data-prev]", form), next = $("[data-next]", form), result = $("#q-result");
let answers = {}, at = 0, sending = false;

// Until they pick what they need, count the steps of a business website (the longest path), so the bar doesn't jump.
const steps = () => stepsFor(answers.need ? answers : { ...answers, need: "business" });
const step = () => steps()[Math.min(at, steps().length - 1)];

function field(q) {
  const id = "q-" + q.id, v = answers[q.id];
  const hint = hintOf(q, answers);
  const hintHtml = hint ? `<p class="cr-hint" id="${id}-hint">${esc(hint)}</p>` : "";
  const desc = hint ? ` aria-describedby="${id}-hint"` : "";
  const optional = q.required ? "" : ' <span class="cr-opt">Optional</span>';
  if (q.type === "cards" || q.type === "multi") {
    const multi = q.type === "multi", picked = multi ? new Set(v || []) : new Set(v ? [v] : []);
    return `<fieldset class="cr-field q-group"${desc}><legend class="cr-label">${esc(q.label)}</legend>${hintHtml}<div class="${multi ? "q-checks" : "q-cards"}">${optionsFor(q, answers).map((o) => {
      const tag = tagOf(o);
      return `<label class="q-card${multi ? " q-check" : ""}"><input type="${multi ? "checkbox" : "radio"}" name="${q.id}" value="${esc(o.value)}" ${picked.has(o.value) ? "checked" : ""}>`
        + (multi ? '<i class="q-box" aria-hidden="true"></i>' : "")
        + `<span class="q-card-text"><b>${esc(o.label)}</b>${o.line ? `<span>${esc(o.line)}</span>` : ""}</span>${tag ? `<em class="q-tag">${esc(tag)}</em>` : ""}</label>`;
    }).join("")}</div></fieldset>`;
  }
  if (q.type === "choice") {
    return `<fieldset class="cr-field cr-choices"><legend class="cr-label">${esc(q.label)}</legend>${hintHtml}<div class="cr-chips">${optionsFor(q, answers).map((o) =>
      `<label class="cr-chip"><input type="radio" name="${q.id}" value="${esc(o.value)}" ${o.value === v ? "checked" : ""}><span>${esc(o.label)}</span></label>`).join("")}</div></fieldset>`;
  }
  const label = `<label class="cr-label" for="${id}">${esc(q.label)}${optional}</label>`;
  if (q.type === "long") return `<div class="cr-field">${label}${hintHtml}<textarea id="${id}" name="${q.id}" rows="4" maxlength="${q.max}"${desc}>${esc(v || "")}</textarea></div>`;
  const type = { email: "email", tel: "tel", url: "url" }[q.type] || "text";
  const extra = q.type === "url" ? ' inputmode="url" placeholder="yourbusiness.com"' : "";
  return `<div class="cr-field">${label}${hintHtml}<input id="${id}" name="${q.id}" type="${type}" value="${esc(v || "")}" maxlength="${q.max}" ${q.auto ? `autocomplete="${q.auto}"` : ""}${extra}${desc}></div>`;
}

function render({ focus = false } = {}) {
  const list = steps(), s = step();
  at = list.indexOf(s);
  count.textContent = `Step ${at + 1} of ${list.length}`;
  progress.innerHTML = list.map((st, i) => `<li class="${i < at ? "is-done" : i === at ? "is-on" : ""}"><span>${esc(st.title)}</span></li>`).join("");
  title.textContent = s.title;
  body.innerHTML = questionsOf(s, answers).map(field).join("")
    + (at === 0 ? '<p class="cr-note">Your answers stay on this device until you send them.</p>' : "")
    + (s.last ? '<input class="cr-honey" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">' : "");
  prev.hidden = at === 0;
  next.textContent = s.last ? "See my estimate" : "Continue";
  errorBox.textContent = "";
  if (focus) {
    title.focus({ preventScroll: true });
    const top = form.getBoundingClientRect().top + scrollY - 96;
    if (Math.abs(scrollY - top) > 40 && form.getBoundingClientRect().top < 72) scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
}

function collect() {
  for (const q of questionsOf(step(), answers)) {
    if (q.type === "multi") answers[q.id] = [...form.querySelectorAll(`[name="${q.id}"]:checked`)].map((i) => i.value);
    else if (q.type === "cards" || q.type === "choice") answers[q.id] = form.querySelector(`[name="${q.id}"]:checked`)?.value || "";
    else answers[q.id] = form.querySelector(`[name="${q.id}"]`)?.value.trim() ?? "";
  }
  store.set(KEY, { answers, at, saved: Date.now() });
}

// The same check the server makes, reporting only what's on this step.
function check() {
  const { error, question, step: where } = checkAnswers(answers);
  if (!error || where !== step().id) return true;
  errorBox.textContent = error;
  form.querySelector(`[name="${question}"]`)?.focus();
  return false;
}

// Picking an answer can show or hide a question on the same step (a website's address once they say they have one),
// and picking what they need changes the steps ahead.
form.addEventListener("change", (e) => {
  const input = e.target;
  if (!input.name || input.name === "_honey") return;
  const before = questionsOf(step(), answers).map((q) => q.id).join() + "|" + steps().map((s) => s.id).join();
  collect();
  const after = questionsOf(step(), answers).map((q) => q.id).join() + "|" + steps().map((s) => s.id).join();
  if (before !== after) {
    render();
    form.querySelector(`[name="${input.name}"][value="${CSS.escape(input.value)}"]`)?.focus();
  }
});
form.addEventListener("input", () => { errorBox.textContent = ""; });
prev.addEventListener("click", () => { collect(); at = Math.max(0, at - 1); render({ focus: true }); });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (sending) return;
  collect();
  if (!check()) return;
  if (!step().last) { at++; render({ focus: true }); return; }
  sending = true; next.disabled = true; prev.disabled = true; next.textContent = "Working it out…";
  try {
    const clean = checkAnswers(answers).answers;
    const r = await fetch("/api/quote", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ answers: clean, _honey: form.querySelector(".cr-honey")?.value || "", _e: Date.now() - opened }),
    });
    const data = await r.json();
    if (!r.ok || !data.accepted) {
      if (data.step) { const i = steps().findIndex((s) => s.id === data.step); if (i >= 0 && i !== at) { at = i; render({ focus: true }); } }
      throw new Error(data.message || "That didn't go through. Please try again.");
    }
    const done = { estimate: data.estimate, email: clean.email, name: clean.name, emailed: data.emailed !== false, at: Date.now() };
    store.set(DONE, done);
    showResult(done, { focus: true });
  } catch (err) {
    errorBox.textContent = err instanceof TypeError || err instanceof SyntaxError
      ? "That didn't go through. Check your connection and try again, or email hello@tlt-studios.com." : err.message;
  } finally {
    sending = false; next.disabled = false; prev.disabled = false;
    next.textContent = step().last ? "See my estimate" : "Continue";
  }
});

const ORDINAL = ["1st", "2nd", "3rd", "4th", "5th", "6th"];
function showResult(done, { focus = false } = {}) {
  const est = done.estimate, first = (done.name || "").split(/\s+/)[0];
  const monthly = monthlyLine(est);
  const plan = est.plan && est.plan.count > 1
    ? `<ol class="q-plan" aria-label="Payments" style="--cols:${est.plan.count <= 3 ? est.plan.count : Math.ceil(est.plan.count / 2)}">${Array.from({ length: est.plan.count }, (_, i) =>
      `<li><b>${money(i === 0 ? est.plan.first : est.plan.each)}</b><span>${i === 0 ? "To start" : ORDINAL[i]}</span></li>`).join("")}</ol>` : "";
  result.innerHTML = `<div class="q-result-card">
    <p class="q-result-for">${first ? `${esc(first)}, here’s your estimate` : "Your estimate"}</p>
    <p class="q-price" id="q-price" tabindex="-1">${money(est.total)}</p>
    <p class="q-summary">${esc(est.summary)}</p>
    ${plan}
    ${monthly ? `<p class="q-summary q-monthly">${esc(monthly)}</p>` : ""}
    <h3 class="q-in">What’s in it</h3>
    <table class="q-lines"><tbody>${est.lines.map((l) => `<tr><th scope="row">${esc(l.label)}${l.was ? `<span>Grand opening price, usually ${money(l.was)}</span>` : ""}</th><td>${money(l.amount)}</td></tr>`).join("")}</tbody></table>
    ${est.notes.map((n) => `<p class="q-note">${esc(n)}</p>`).join("")}
    <p class="q-fine">${esc(FINE_PRINT)}</p>
    <p class="q-next">${done.emailed ? `A copy is on its way to ${esc(done.email)}. ` : ""}I’ll email you to talk it over. If you’d like to start sooner, just reply to that email.</p>
    <div class="t-actions"><a class="tlt-btn tlt-btn-primary" href="/work">See my work</a><button class="tlt-btn tlt-btn-secondary" type="button" data-change>Change my answers</button></div>
  </div>`;
  form.hidden = true;
  result.hidden = false;
  if (focus) {
    $("#q-price").focus({ preventScroll: true });
    const top = result.getBoundingClientRect().top + scrollY - 96;
    scrollTo({ top: Math.max(0, top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
}
result.addEventListener("click", (e) => {
  if (!e.target.closest("[data-change]")) return;
  store.drop(DONE);
  result.hidden = true; form.hidden = false;
  at = 0; render({ focus: true });
});

const saved = store.get(KEY);
answers = saved?.answers || {};
at = saved?.at || 0;
const done = store.get(DONE);
if (done?.estimate && Date.now() - (done.at || 0) < 30 * 86400000) { render(); showResult(done); }
else { store.drop(DONE); render(); }
