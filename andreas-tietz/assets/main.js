// Ein einziger Buchungslink für die ganze Seite.
// Leer = interner Terminbereich (#termin auf der Seite, sonst auf der Startseite), dort sitzt der Calendly-Kalender.
const BOOKING_URL = "";

// Calendly-Kalender für das Anlaufgespräch: Calendlys eigener Baustein, nur der Akzent im Seitengrün.
const CALENDLY_URL = "https://calendly.com/andreastietz/anlauf?hide_gdpr_banner=1&primary_color=75c44d";

// LinkedIn-Profil
const LINKEDIN_URL = "https://www.linkedin.com/in/andreas-tietz-140300137/";

const bookingHref = BOOKING_URL || (document.getElementById("termin") ? "#termin" : "index.html#termin");
document.querySelectorAll("[data-book]").forEach((a) => { a.href = bookingHref; });
document.querySelectorAll("[data-linkedin]").forEach((a) => { a.href = LINKEDIN_URL; });
document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

// Zeitgesteuert: data-hide-after blendet ab dem Zeitpunkt aus, data-show-after blendet dann ein.
const now = Date.now();
document.querySelectorAll("[data-hide-after]").forEach((el) => { if (now > Date.parse(el.dataset.hideAfter)) el.hidden = true; });
document.querySelectorAll("[data-show-after]").forEach((el) => { el.hidden = now <= Date.parse(el.dataset.showAfter); });

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Menü mobil
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("nav");
if (toggle && nav) {
  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Schließen" : "Menü";
  };
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
}

// Einblenden beim Scrollen
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  });
}, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
document.querySelectorAll(".reveal, .mark, .chapter, .path").forEach((el) => io.observe(el));

// Zahlen zählen hoch
const counter = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    counter.unobserve(e.target);
    const el = e.target, end = Number(el.dataset.count);
    if (calm) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}, { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => { if (!calm) el.textContent = "0"; counter.observe(el); });

// Statement: Wörter leuchten beim Scrollen nacheinander auf
document.querySelectorAll(".words").forEach((block) => {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part.trim()) { frag.append(part); return; }
          const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.classList.contains("rotator")) n.classList.add("w");
      else if (n.nodeType === 1) walk(n);
    });
  };
  walk(block);
});
const words = [...document.querySelectorAll(".words")];

// Header-Linie, Wörter, Parallax beim Scrollen
const header = document.querySelector(".site-header");
const heroImg = document.querySelector(".hero-photo img");
let ticking = false;
const onScroll = () => {
  ticking = false;
  const y = window.scrollY, vh = window.innerHeight;
  header && header.classList.toggle("scrolled", y > 8);
  words.forEach((block) => {
    const r = block.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (r.height + vh * 0.1)));
    const ws = block.querySelectorAll(".w"), lit = Math.round(p * ws.length);
    ws.forEach((w, i) => w.classList.toggle("on", calm || i < lit));
  });
  if (heroImg && !calm) heroImg.style.transform = `scale(1.08) translateY(${Math.min(y, vh) * 0.06}px)`;
};
window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// Geschichte: links wechselt das Bild mit dem Kapitel in der Bildschirmmitte
const media = document.querySelector(".story-media");
const caption = document.querySelector(".story-caption");
if (media) {
  const imgs = [...media.querySelectorAll("img")];
  let current = 0;
  const showMedia = (n, text) => {
    if (n === current) return;
    current = n;
    imgs.forEach((img, k) => img.classList.toggle("active", k === n));
    if (caption) {
      caption.classList.add("fade");
      setTimeout(() => { caption.textContent = text; caption.classList.remove("fade"); }, 250);
    }
  };
  const chapterIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) showMedia(Number(e.target.dataset.media), e.target.dataset.caption || "");
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  document.querySelectorAll(".chapter[data-media]").forEach((c) => chapterIo.observe(c));
}

// Wechselndes Wort: alle 2,2 Sekunden das nächste.
// Das abgelöste Wort springt ohne Übergang zurück nach unten, sonst fliegt es sichtbar durchs Bild.
document.querySelectorAll(".rotator").forEach((r) => {
  const items = [...r.children];
  let i = 0;
  items[0].classList.add("on");
  if (calm || items.length < 2) return;
  const next = () => {
    if (!document.hidden) {
      const prev = items[i];
      i = (i + 1) % items.length;
      prev.classList.replace("on", "out");
      items[i].classList.add("on");
      setTimeout(() => {
        prev.style.transition = "none";
        prev.classList.remove("out");
        void prev.offsetWidth;
        prev.style.transition = "";
      }, 750);
    }
    setTimeout(next, 2200);
  };
  setTimeout(next, 2200);
});

// Typische Situationen: immer die Zeile in der Bildschirmmitte hervorheben
const lines = [...document.querySelectorAll(".lines li")];
if (lines.length) {
  lines[0].classList.add("active");
  const lineIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) lines.forEach((li) => li.classList.toggle("active", li === e.target));
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  lines.forEach((li) => lineIo.observe(li));
}

// Stimmen: wechseln automatisch, Punkte zum Umschalten
document.querySelectorAll("[data-voices]").forEach((wrap) => {
  const items = [...wrap.querySelectorAll(".voices > figure")];
  const dots = wrap.querySelector(".voice-dots");
  if (items.length < 2 || !dots) return;
  let i = 0, timer;
  const show = (n) => {
    i = n;
    items.forEach((f, k) => f.classList.toggle("active", k === i));
    [...dots.children].forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
  };
  items.forEach((_, k) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", `Stimme ${k + 1}`);
    b.addEventListener("click", () => { show(k); clearInterval(timer); });
    dots.append(b);
  });
  show(0);
  if (!calm) timer = setInterval(() => show((i + 1) % items.length), 7000);
});

// Anmeldung Impulsabend: sendet an die action des Formulars (vorerst Netlify Forms).
// Für ein anderes Anmelde-Tool nur action und Feldnamen im HTML anpassen.
document.querySelectorAll("form[data-signup]").forEach((form) => {
  const done = document.getElementById(form.dataset.signup);
  const error = form.querySelector(".form-error");
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const btn = form.querySelector("[type=submit]");
    btn.disabled = true;
    if (error) error.hidden = true;
    try {
      const res = await fetch(form.getAttribute("action") || "/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.hidden = true;
      if (done) { done.hidden = false; done.focus(); }
    } catch (e) {
      if (error) error.hidden = false;
      btn.disabled = false;
    }
  });
});

// Calendly erst nach Klick laden (DSGVO: vorher keine Verbindung zu Calendly).
// Wer einmal zugestimmt hat, bekommt den Kalender in dieser Sitzung auch auf anderen Seiten direkt.
const calSlots = [...document.querySelectorAll("[data-calendly]")];
if (calSlots.length) {
  let script;
  const CAL_OK = "lr-calendly-ok";
  const remember = () => { try { sessionStorage.setItem(CAL_OK, "1"); } catch (e) {} };
  const agreed = () => { try { return sessionStorage.getItem(CAL_OK) === "1"; } catch (e) { return false; } };
  const loadScript = () => script || (script = new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "https://assets.calendly.com/assets/external/widget.js";
    s.async = true; s.onload = ok; s.onerror = fail;
    document.head.append(s);
  }));
  const embed = (slot) => {
    if (slot.dataset.loaded) return;
    slot.dataset.loaded = "1";
    const consent = slot.querySelector(".cal-consent");
    if (consent) consent.remove();
    const box = document.createElement("div");
    box.className = "calendly-box";
    slot.prepend(box);
    slot.classList.add("embed");
    loadScript().then(() => window.Calendly.initInlineWidget({ url: CALENDLY_URL, parentElement: box, resize: true }))
      .catch(() => { box.remove(); slot.classList.remove("embed"); });
  };
  calSlots.forEach((slot) => {
    if (agreed()) { embed(slot); return; }
    const c = document.createElement("div");
    c.className = "cal-consent";
    c.innerHTML = '<button type="button" class="btn green" data-umami-event="Kalender laden">Termin im Kalender wählen</button>' +
      '<p>Der Kalender kommt von Calendly. Erst mit dem Klick wird er geladen, dabei gehen Daten an Calendly in den USA. Mehr dazu in der <a href="datenschutz.html#calendly">Datenschutzerklärung</a>.</p>';
    c.querySelector("button").addEventListener("click", () => { remember(); calSlots.forEach(embed); });
    slot.prepend(c);
  });
  // Gebuchter Termin als Umami-Ereignis
  addEventListener("message", (e) => {
    if (e.origin === "https://calendly.com" && e.data && e.data.event === "calendly.event_scheduled" && window.umami) window.umami.track("Anlaufgespräch gebucht");
  });
}
