// Die fünf Baumfragen, Fassung 3 vom 9.12.2026 (Andreas).
// Eine Frage pro Karte, Fortschrittsbalken, Zahl als Knöpfe 1 bis 10, Stichworte freiwillig.
// Antworten bleiben im Browser. Nur "Ergebnis per Mail" schickt sie ab (Netlify Forms, Formular "baumfragen").

// Buchung: Solange Calendly nicht verbunden ist, öffnet der Knopf eine Mail. Danach auf true stellen.
const BF_CALENDLY_READY = false;
const BF_CALENDLY_URL = "https://calendly.com/andreastietz/anlauf";
const BF_MAIL = "andreas@livingreboot.de";

// Frage A steuert ein Wort: Krone und Ansprache in der Auswertung.
const ANLASS = [
  { id: "uebergabe", label: "Übergabe und Nachfolge", noun: "die Übergabe", title: "Dein Baum, deine <em>Übergabe.</em>", when: "in drei Jahren" },
  { id: "fuehrung", label: "Neue Führung oder Führungswechsel", noun: "der Führungswechsel", title: "Dein Baum, dein <em>Führungswechsel.</em>", when: "in drei Jahren" },
  { id: "veraenderung", label: "Ein Projekt oder eine Veränderung", noun: "die Veränderung", title: "Dein Baum, deine <em>Veränderung.</em>", when: "in einem Jahr" },
];
const ROLLE = ["Ich übergebe", "Ich übernehme", "Ich führe", "Ich begleite", "Ich denke darüber nach, ob und wann"];

// Lage der Zahlen im Baumbild, in Prozent des Ausschnitts ohne Überschrift (siehe .bf-tree im CSS)
const PINS = [
  { x: 39.9, y: 83.2 },
  { x: 51.4, y: 63.8 },
  { x: 59.3, y: 43.8 },
  { x: 65.0, y: 63.0 },
  { x: 49.9, y: 12.0 },
];

const QUESTIONS = [
  { key: "wurzeln", name: "Wurzeln", where: "Unter der Erde, wo alles beginnt",
    q: () => "Welche Werte sollen bleiben, egal wer führt und was sich verändert?",
    scale: "Wie klar sind diese Werte ausgesprochen?",
    weak: "Was bleiben soll, ist noch nicht ausgesprochen. Wer die Werte nicht kennt, kann sie nicht weitertragen." },
  { key: "stamm", name: "Stamm", where: "Der alte Stamm, der alles trägt",
    q: () => "Was hat dieses Unternehmen stark gemacht, und was davon trägt auch morgen noch?",
    scale: "Wie gut kennen alle Beteiligten diese Stärken?",
    weak: "Die Stärken sind da, aber nicht bei allen bekannt. Was nicht gesehen wird, geht beim Wechsel leicht verloren." },
  { key: "veredelung", name: "Veredelung", where: "Der neue, helle Ast",
    q: () => "Was muss neu wachsen, und wer darf es wachsen lassen?",
    scale: "Wie klar ist, was neu kommt und wer es verantwortet?",
    weak: "Das Neue hat noch keinen Gärtner. Erst wenn klar ist, wer es verantwortet, kann es wachsen." },
  { key: "geruest", name: "Gerüst", where: "Die Stütze am Stamm",
    q: () => "Was hält den Betrieb stabil, während umgebaut wird?",
    scale: "Wie stabil läuft der Alltag gerade, auch wenn du nicht da bist?",
    weak: "Der Alltag hängt noch an dir. Das ist die häufigste Bremse jeder Veränderung, und sie lässt sich lösen." },
  { key: "krone", name: "Krone", where: "Ganz oben, das Ziel",
    q: (a) => `Woran merkst du ${a.when}, dass ${a.noun} gelungen ist, für das Unternehmen und für dich?`,
    scale: "Wie klar ist dieses Bild heute?",
    weak: "Das Ziel ist noch unscharf. Ohne Bild der Krone wächst jeder Ast in eine andere Richtung." },
];

const BANDS = [
  { min: 40, name: "Starker Baum", text: "Dein Baum kann wachsen. Halte das Gerüst, bis der neue Ast trägt. Ein Anlaufgespräch hilft, den Weg abzusichern." },
  { min: 25, name: "Baum braucht Halt", text: "Gute Wurzeln, aber offene Stellen. Im Anlaufgespräch schauen wir, wo genau. Der Eingangs Check zeigt es im Detail." },
  { min: 0, name: "Sturmgefahr", text: "Jetzt ist der richtige Moment für ein Gespräch, bevor Entscheidungen drängen." },
];

// Karten: A, B, fünf Baumfragen, Schluss
const STEPS = ["A", "B", 0, 1, 2, 3, 4, "end"];

(() => {
  const check = document.getElementById("check");
  const result = document.getElementById("auswertung");
  if (!check || !result) return;

  const card = check.querySelector(".bf-card");
  const label = check.querySelector(".bf-step-label");
  const bar = check.querySelector(".bf-progress-bar");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const track = (name, data) => { try { window.umami && window.umami.track(name, data); } catch (e) {} };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  let state, step, started;
  const reset = () => {
    state = { anlass: null, rolle: null, scores: [null, null, null, null, null], notes: ["", "", "", "", ""], last: "" };
    step = 0; started = false;
  };
  reset();

  const anlass = () => ANLASS.find((a) => a.id === state.anlass) || ANLASS[0];

  const treeInner = (active) => `
      <img src="assets/img/baumfragen-baum.jpg" alt="" width="1122" height="1234">
      ${PINS.map((p, i) => `<span class="bf-pin${i === active ? " on" : ""}" style="--x:${p.x}%;--y:${p.y}%"></span>`).join("")}`;
  const tree = (active) => `<div class="bf-tree" aria-hidden="true">${treeInner(active)}</div>`;

  const nav = (canNext, nextText = "Weiter") => `
    <div class="bf-nav">
      ${step > 0 ? '<button type="button" class="bf-back">Zurück</button>' : "<span></span>"}
      <button type="button" class="btn green bf-next-btn"${canNext ? "" : " disabled"}>${nextText}</button>
    </div>`;

  const choice = (kicker, question, options, current) => `
    <div class="bf-q bf-choice">
      <p class="bf-kicker">${kicker}</p>
      <h2 class="bf-qtext" tabindex="-1">${question}</h2>
      <div class="bf-options" role="radiogroup" aria-label="${esc(question)}">
        ${options.map((o) => `<button type="button" class="bf-opt" role="radio" aria-checked="${o.value === current}" data-value="${esc(o.value)}">${o.label}</button>`).join("")}
      </div>
      ${nav(current != null)}
    </div>`;

  const render = () => {
    const s = STEPS[step];
    bar.style.transform = `scaleX(${(step + 1) / (STEPS.length + 1)})`;

    if (s === "A") {
      label.textContent = "Vorab · 1 von 2";
      card.innerHTML = choice("Damit die Fragen zu deiner Lage passen", "Worum geht es bei dir?",
        ANLASS.map((a) => ({ value: a.id, label: a.label })), state.anlass);
    } else if (s === "B") {
      label.textContent = "Vorab · 2 von 2";
      card.innerHTML = choice("Damit die Fragen zu deiner Lage passen", "Wer beantwortet die Fragen?",
        ROLLE.map((r) => ({ value: r, label: r })), state.rolle);
    } else if (s === "end") {
      label.textContent = "Zum Schluss";
      card.innerHTML = `
        <div class="bf-q bf-last">
          <p class="bf-kicker">Zum Schluss, freiwillig</p>
          <h2 class="bf-qtext" tabindex="-1">Welche Frage beschäftigt dich gerade am meisten?</h2>
          <label class="bf-notes"><span class="sr-only">Deine Antwort, freiwillig</span><textarea rows="4" data-last>${esc(state.last)}</textarea></label>
          ${nav(true, "Auswertung zeigen")}
        </div>`;
    } else {
      const q = QUESTIONS[s];
      const val = state.scores[s];
      label.textContent = `Frage ${s + 1} von 5`;
      card.innerHTML = `
        <div class="bf-qgrid">
          ${tree(s)}
          <div class="bf-q">
            <p class="bf-kicker"><span class="bf-level">${q.name}</span> · ${q.where}</p>
            <h2 class="bf-qtext" tabindex="-1"><span class="bf-qno">${s + 1}</span>${esc(q.q(anlass()))}</h2>
            <label class="bf-notes"><span>Stichworte, freiwillig</span><textarea rows="3" data-notes>${esc(state.notes[s])}</textarea></label>
            <fieldset class="bf-scale">
              <legend>${q.scale}</legend>
              <div class="bf-scale-btns" role="radiogroup" aria-label="${esc(q.scale)} 1 bis 10">
                ${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button type="button" role="radio" aria-checked="${n === val}" data-score="${n}">${n}</button>`).join("")}
              </div>
              <div class="bf-scale-ends" aria-hidden="true"><span>1 · gar nicht</span><span>10 · voll und ganz</span></div>
            </fieldset>
            ${nav(val != null)}
          </div>
        </div>`;
    }
  };

  const go = (n, focus = true) => {
    step = Math.max(0, Math.min(STEPS.length - 1, n));
    render();
    if (!focus) return;
    const top = check.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * 0.4) check.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    const h = card.querySelector(".bf-qtext");
    h && h.focus({ preventScroll: true });
  };

  // Eingaben auf der Karte
  card.addEventListener("click", (e) => {
    const s = STEPS[step];
    const opt = e.target.closest(".bf-opt");
    if (opt) {
      if (s === "A") {
        state.anlass = opt.dataset.value;
        if (!started) { started = true; track("Baumfragen gestartet", { anlass: state.anlass }); }
      } else state.rolle = opt.dataset.value;
      card.querySelectorAll(".bf-opt").forEach((b) => b.setAttribute("aria-checked", String(b === opt)));
      card.querySelector(".bf-next-btn").disabled = false;
      setTimeout(() => go(step + 1), calm ? 0 : 260);
      return;
    }
    const sc = e.target.closest("[data-score]");
    if (sc) {
      state.scores[s] = Number(sc.dataset.score);
      card.querySelectorAll("[data-score]").forEach((b) => b.setAttribute("aria-checked", String(b === sc)));
      card.querySelector(".bf-next-btn").disabled = false;
      return;
    }
    if (e.target.closest(".bf-back")) { go(step - 1); return; }
    if (e.target.closest(".bf-next-btn")) {
      if (s === "end") showResult();
      else go(step + 1);
    }
  });
  card.addEventListener("input", (e) => {
    if (e.target.matches("[data-notes]")) state.notes[STEPS[step]] = e.target.value;
    if (e.target.matches("[data-last]")) state.last = e.target.value;
  });
  // Pfeiltasten in den Knopfgruppen
  card.addEventListener("keydown", (e) => {
    const group = e.target.closest("[role=radiogroup]");
    if (!group || !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    const items = [...group.querySelectorAll("[role=radio]")];
    const i = items.indexOf(e.target);
    const next = items[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
    e.preventDefault(); next.focus();
  });

  // Auswertung
  const summary = () => {
    const sum = state.scores.reduce((a, b) => a + b, 0);
    const band = BANDS.find((b) => sum >= b.min);
    let weak = 0;
    state.scores.forEach((v, i) => { if (v < state.scores[weak]) weak = i; });
    return { sum, band, weak };
  };

  const fill = (key, html) => { const el = result.querySelector(`[data-bf="${key}"]`); if (el) el.innerHTML = html; };

  const showResult = () => {
    const { sum, band, weak } = summary();
    const a = anlass();
    result.querySelector(".bf-result-title").innerHTML = a.title;
    fill("sum", sum);
    fill("band", band.name);
    fill("bandText", band.text);
    fill("bars", QUESTIONS.map((q, i) => `
      <li class="${i === weak ? "weak" : ""}"><span class="k">${i + 1} ${q.name}</span><span class="b"><i style="width:${state.scores[i] * 10}%"></i></span><span class="v">${state.scores[i]}</span></li>`).join(""));
    fill("tree", treeInner(weak));
    fill("weakName", `${weak + 1} ${QUESTIONS[weak].name}`);
    fill("weakText", QUESTIONS[weak].weak);

    // Formularfelder für "Ergebnis per Mail"
    const f = result.querySelector(".bf-mailform");
    const set = (n, v) => { const el = f.elements[n]; if (el) el.value = v; };
    set("anlass", a.label); set("rolle", state.rolle || "");
    set("summe", String(sum)); set("ergebnis", band.name); set("schwaechster-ast", `${weak + 1} ${QUESTIONS[weak].name}`);
    QUESTIONS.forEach((q, i) => { set(q.key, String(state.scores[i])); set(`${q.key}-stichworte`, state.notes[i]); });
    set("frage-am-meisten", state.last);

    // Buchung
    const book = result.querySelector("[data-bf-book]");
    if (BF_CALENDLY_READY) {
      book.href = BF_CALENDLY_URL; book.target = "_blank"; book.rel = "noopener";
    } else {
      book.href = mailto("Anlaufgespräch Baumfragen",
        `Hallo Andreas,\n\nich habe die fünf Baumfragen beantwortet und hätte gern ein Anlaufgespräch.\n\n${resultText(false)}\nMögliche Termine:\n\n\nViele Grüße\n`);
    }

    check.hidden = true;
    result.hidden = false;
    result.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
    result.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    result.querySelector(".bf-result-title").focus({ preventScroll: true });
    track("Baumfragen abgeschlossen", { anlass: state.anlass, ergebnis: band.name });
  };

  const resultText = (withNotes) => {
    const { sum, band, weak } = summary();
    const lines = [
      `Anlass: ${anlass().label}`,
      `Ich: ${state.rolle || "keine Angabe"}`,
      `Summe: ${sum} von 50 (${band.name})`,
      `Schwächster Ast: ${weak + 1} ${QUESTIONS[weak].name}`,
      "",
      ...QUESTIONS.map((q, i) => `${i + 1} ${q.name}: ${state.scores[i]}${withNotes && state.notes[i].trim() ? ` · ${state.notes[i].trim()}` : ""}`),
    ];
    if (state.last.trim()) lines.push("", `Beschäftigt mich am meisten: ${state.last.trim()}`);
    return lines.join("\n").slice(0, 1600) + "\n";
  };
  const mailto = (subject, body) => `mailto:${BF_MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  result.addEventListener("click", (e) => {
    if (e.target.closest("[data-bf-book]")) track("Baumfragen Anlaufgespräch", { anlass: state.anlass });
    if (e.target.closest("[data-bf-mail-open]")) {
      const f = result.querySelector(".bf-mailform");
      f.hidden = false;
      f.querySelector("input[name=name]").focus();
    }
    const fb = e.target.closest("[data-bf-mail-fallback]");
    if (fb) {
      e.preventDefault();
      location.href = mailto("Mein Ergebnis der Baumfragen", `Hallo Andreas,\n\nbitte schick mir mein Ergebnis der fünf Baumfragen.\n\n${resultText(true)}\nViele Grüße\n`);
    }
    if (e.target.closest("[data-bf-restart]")) {
      reset();
      result.hidden = true;
      check.hidden = false;
      const f = result.querySelector(".bf-mailform");
      f.reset(); f.hidden = true;
      result.querySelector("#bf-thanks").hidden = true;
      go(0);
    }
  });

  // Ergebnis per Mail: an Netlify Forms, bei Fehler Mail als Rückfallebene
  const form = result.querySelector(".bf-mailform");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = form.querySelector("[type=submit]");
    const err = form.querySelector(".form-error");
    btn.disabled = true; err.hidden = true;
    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.hidden = true;
      const t = result.querySelector("#bf-thanks");
      t.hidden = false; t.focus();
      track("Baumfragen Ergebnis per Mail", { anlass: state.anlass });
    } catch (x) {
      err.hidden = false;
      btn.disabled = false;
    }
  });

  // Start aus dem Einstieg
  document.querySelectorAll("[data-bf-start]").forEach((b) => b.addEventListener("click", () => {
    check.hidden = false; result.hidden = true; go(step);
  }));

  check.hidden = false;
  render();
})();
