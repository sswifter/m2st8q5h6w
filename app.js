(() => {
  const C = window.CONTENT;
  const $ = (sel, root = document) => root.querySelector(sel);

  // ---------- Small helpers ----------
  const askedAt = new Date(C.dateAsked);
  const prettyDate = isNaN(askedAt) ? C.dateAsked
    : askedAt.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  const fill = (s) => String(s).replaceAll("{name}", C.herName).replaceAll("{date}", prettyDate);

  // Character image with emoji fallback until the real PNG is added
  function makeArt(key, cls = "") {
    const ch = C.characters[key];
    const wrap = document.createElement("span");
    wrap.className = "art " + cls;
    const showEmoji = () => { wrap.innerHTML = `<span class="emoji">${ch.emoji}</span>`; };
    const img = new Image();
    img.alt = "";
    img.onerror = showEmoji;
    img.src = ch.img;
    wrap.appendChild(img);
    return wrap;
  }

  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener("animationend", () => el.classList.remove(cls), { once: true });
  }

  function burst(opts = {}) {
    if (!window.confetti) return;
    const base = {
      particleCount: 80, spread: 80, origin: { y: 0.6 }, disableForReducedMotion: true,
      colors: ["#8ecaf5", "#bfe3ff", "#ffc8dd", "#ff8fb8", "#ffffff"],
    };
    confetti({ ...base, ...opts });
    try {
      const heart = confetti.shapeFromText({ text: "💙", scalar: 2 });
      confetti({ ...base, particleCount: 20, shapes: [heart], scalar: 2, ...opts });
    } catch { /* older confetti build */ }
  }

  // buttons: [{ label, cls, onClick }]; returns a close function
  function showModal({ char, artCls = "", title, subtitle, text, img, buttons }) {
    const root = $("#modalRoot");
    root.innerHTML = "";
    const modal = document.createElement("div");
    modal.className = "modal";
    const box = document.createElement("div");
    box.className = "card modal-box";
    if (char) box.appendChild(makeArt(char, artCls));
    if (title) {
      const h = document.createElement("h3");
      h.textContent = title;
      box.appendChild(h);
    }
    if (subtitle) {
      const s = document.createElement("div");
      s.className = "modal-sub";
      s.textContent = subtitle;
      box.appendChild(s);
    }
    if (img) {
      const photo = new Image();
      photo.className = "modal-photo";
      photo.alt = "";
      photo.onerror = () => photo.remove();
      photo.src = img;
      box.appendChild(photo);
    }
    const p = document.createElement("p");
    p.textContent = text;
    box.appendChild(p);
    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const close = () => modal.remove();
    for (const b of buttons) {
      const btn = document.createElement("button");
      btn.className = "btn " + (b.cls || "");
      btn.textContent = b.label;
      btn.addEventListener("click", () => {
        if (b.keepOpen) return b.onClick?.();
        close();
        b.onClick?.();
      });
      actions.appendChild(btn);
      b.ref?.(btn);
    }
    box.appendChild(actions);
    modal.appendChild(box);
    root.appendChild(modal);
    return close;
  }

  // ---------- Music ----------
  // Starts on the tap that opens the envelope (phones only allow sound after a tap)
  const music = (() => {
    const btn = $("#musicBtn");
    if (!C.music?.src) return { start() {} };
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    let available = true, playing = false;
    audio.addEventListener("error", () => { available = false; btn.hidden = true; });
    audio.src = C.music.src;

    const fadeIn = () => {
      const target = C.music.volume ?? 0.5;
      audio.volume = 0;
      const id = setInterval(() => {
        audio.volume = Math.min(target, audio.volume + target / 20);
        if (audio.volume >= target) clearInterval(id);
      }, 100);
    };

    btn.addEventListener("click", () => {
      audio.muted = !audio.muted;
      btn.classList.toggle("muted", audio.muted);
      btn.setAttribute("aria-label", audio.muted ? "Unmute music" : "Mute music");
    });
    // pause while the phone is locked or she switches apps
    document.addEventListener("visibilitychange", () => {
      if (!playing) return;
      if (document.hidden) audio.pause();
      else audio.play().catch(() => {});
    });

    return {
      start() {
        if (!available || playing) return;
        audio.play().then(() => {
          playing = true;
          btn.hidden = false;
          fadeIn();
        }).catch(() => {});
      },
    };
  })();

  // ---------- Envelope intro ----------
  function initIntro() {
    const I = C.intro;
    const yesBtn = $("#yesBtn");
    const noBtn = $("#noBtn");
    const envelope = $("#envelope");

    $("#forLine").textContent = `For ${C.herName}`;

    // Postmark: "FROM DANNY", "NOV 15", "2026"
    $("#pmFrom").textContent = `FROM ${C.yourName.toUpperCase()}`;
    if (!isNaN(askedAt)) {
      $("#pmDay").textContent = askedAt.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase();
      $("#pmYear").textContent = askedAt.getFullYear();
    }
    $("#question").textContent = I.question;
    yesBtn.textContent = I.yes;
    noBtn.textContent = I.no;

    let opened = false;

    function openEnvelope() {
      if (opened) return;
      opened = true;
      music.start();
      $("#modalRoot").innerHTML = "";
      $("#choiceRow").classList.add("gone");
      $("#question").classList.add("gone");
      envelope.classList.add("open");
      burst({ particleCount: 120, origin: { y: 0.45 } });
      // flap opens → letter rises out → envelope fades → full letter appears
      setTimeout(() => $("#intro").classList.add("leaving"), 1200);
      setTimeout(showLetter, 1400);
    }

    // Each "Still no" opens the next popup; on the last one, No runs away forever
    function showPopup(stage) {
      const p = I.popups[stage];
      const last = stage === I.popups.length - 1;
      let okBtn;
      showModal({
        char: p.char,
        artCls: stage > 0 ? "puppy" : "",
        text: p.text,
        buttons: [
          { label: p.ok, onClick: openEnvelope, ref: (b) => { okBtn = b; } },
          last
            ? { label: p.stillNo, cls: "ghost", keepOpen: true, ref: (b) => makeRunaway(b, okBtn) }
            : { label: p.stillNo, cls: "ghost", onClick: () => showPopup(stage + 1) },
        ],
      });
    }

    function makeRunaway(btn, okBtn) {
      let dodges = 0;

      // Jump somewhere random on screen, staying clear of the yes button
      // (and of the mouse, if we know where it is)
      const hop = (avoid) => {
        if (!btn.classList.contains("runaway")) {
          // keep No's spot in the row with an invisible stand-in, so Yes doesn't
          // slide over into the place her finger just was
          const spacer = document.createElement("span");
          spacer.className = "btn ghost runaway-spacer";
          spacer.textContent = btn.textContent;
          spacer.setAttribute("aria-hidden", "true");
          btn.replaceWith(spacer);
          spacer.closest(".modal").appendChild(btn);  // fixed positioning needs an untransformed parent
          btn.classList.add("runaway");
        }
        const w = btn.offsetWidth, h = btn.offsetHeight;
        const ok = okBtn.getBoundingClientRect();
        let x, y, n = 0;
        do {
          x = 16 + Math.random() * Math.max(0, innerWidth - w - 32);
          y = 16 + Math.random() * Math.max(0, innerHeight - h - 32);
          const overYes = x < ok.right + 12 && x + w > ok.left - 12 && y < ok.bottom + 12 && y + h > ok.top - 12;
          const nearMouse = avoid && Math.hypot(x + w / 2 - avoid.x, y + h / 2 - avoid.y) < 160;
          if (!overYes && !nearMouse) break;
        } while (++n < 40);
        btn.style.left = x + "px";
        btn.style.top = y + "px";
      };

      // A tap aimed at No must never count as Yes: Yes grows right where her finger
      // is, and the phone sends the tap to whatever is under it when she lets go.
      // So for a moment after each dodge, taps on Yes are ignored.
      let guardUntil = 0;
      okBtn.addEventListener("click", (e) => {
        if (Date.now() < guardUntil) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      }, true);

      // Yes grows from its centre, so it can only grow as far as the popup's
      // nearest edge allows (up to 1.6x); otherwise it spills out of the box
      const maxYesScale = () => {
        const box = okBtn.closest(".modal-box").getBoundingClientRect();
        const r = okBtn.getBoundingClientRect();   // scaling keeps the centre in place
        const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
        const PAD = 10;
        const room = Math.min(
          (Math.min(cx - box.left, box.right - cx) - PAD) / (okBtn.offsetWidth / 2),
          (Math.min(cy - box.top, box.bottom - cy) - PAD) / (okBtn.offsetHeight / 2));
        return Math.max(1, Math.min(1.6, room));
      };

      const dodge = (avoid) => {
        guardUntil = Date.now() + 600;
        dodges++;
        btn.textContent = I.noLabels[dodges % I.noLabels.length];
        btn.style.transform = `scale(${Math.max(0.75, 1 - dodges * 0.05)})`;
        okBtn.style.transform = `scale(${Math.min(maxYesScale(), 1 + dodges * 0.08)})`;
        hop(avoid);
      };

      // Phone: runs away the moment she tries to tap it
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        dodge({ x: e.clientX, y: e.clientY });
      });
      // Computer: runs away when the mouse gets close (it only moves when chased)
      let lastDodge = 0;
      const onMouseMove = (e) => {
        if (!btn.isConnected) return document.removeEventListener("pointermove", onMouseMove);
        if (e.pointerType !== "mouse" || Date.now() - lastDodge < 350) return;
        const r = btn.getBoundingClientRect();
        const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
        const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
        if (Math.hypot(dx, dy) < 40) {
          lastDodge = Date.now();
          dodge({ x: e.clientX, y: e.clientY });
        }
      };
      document.addEventListener("pointermove", onMouseMove);
    }

    noBtn.addEventListener("click", () => {
      $("#intro").classList.add("asking");   // the popup asks now, so hide the buttons behind it
      showPopup(0);
    });
    deliver();

    yesBtn.addEventListener("click", openEnvelope);
    envelope.addEventListener("click", () => {
      if (opened) return;
      replay(envelope, "wiggle");
      replay(yesBtn, "pulse");
    });
  }

  // The row of houses behind the mail street: a fixed pattern of heights and
  // roofs, with warm windows (a few switch off and on now and then)
  function initStreet() {
    const svg = $("#houses");
    if (!svg) return;   // the street is parked (commented out in index.html)
    const rnd = (k) => { const x = Math.sin(k * 78.233) * 43758.5453; return x - Math.floor(x); };
    let html = "", x = 0, i = 0;
    while (x < 1600) {
      const w = 84 + Math.round(rnd(i) * 50);
      const top = 92 + Math.round(rnd(i + 7) * 46);
      const gable = rnd(i + 3) > 0.45;
      const peak = top - 26 - Math.round(rnd(i + 5) * 14);
      const shade = i % 2 ? "house" : "house alt";
      if (rnd(i + 9) > 0.5) {
        const cx = x + w * (gable ? 0.68 : 0.3);
        html += `<rect class="${shade}" x="${cx}" y="${(gable ? peak + 10 : top) - 22}" width="12" height="30"/>`;
      }
      html += gable
        ? `<path class="${shade}" d="M${x} 220 V${top} L${x + w / 2} ${peak} L${x + w} ${top} V220Z"/>`
        : `<rect class="${shade}" x="${x}" y="${top}" width="${w}" height="${220 - top}"/>`;
      if (gable) html += `<circle class="win${rnd(i + 11) > 0.4 ? " lit" : ""}" cx="${x + w / 2}" cy="${(top + peak) / 2 + 4}" r="5"/>`;
      // two rows of windows, and a door on some
      const cols = w > 110 ? 3 : 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < cols; c++) {
          const k = i * 10 + r * 3 + c;
          const wx = x + (w / (cols + 1)) * (c + 1) - 7;
          const wy = top + 18 + r * 40;
          if (wy + 18 > 200) continue;
          const lit = rnd(k) > 0.3;
          const blink = lit && rnd(k + 0.5) > 0.82 ? " blink" : "";
          html += `<rect class="win${lit ? " lit" : ""}${blink}" x="${wx}" y="${wy}" width="14" height="18" rx="2" style="animation-delay:${(-rnd(k + 1) * 20).toFixed(1)}s"/>`;
        }
      }
      if (rnd(i + 13) > 0.5) html += `<rect class="door" x="${x + w / 2 - 9}" y="194" width="18" height="26" rx="8"/>`;
      x += w + 4 + Math.round(rnd(i + 2) * 22);
      i++;
    }
    svg.innerHTML = html;

    // Easter egg: the round attic window nearest the middle of the street
    // (always on screen) blinks her name in Morse code, over and over
    const attics = [...svg.querySelectorAll("circle.win")];
    if (!attics.length) return;
    const lamp = attics.reduce((a, b) => (Math.abs(b.cx.baseVal.value - 800) < Math.abs(a.cx.baseVal.value - 800) ? b : a));
    lamp.setAttribute("class", "win morse");
    const CODE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..",
      J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...",
      T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--.." };
    // standard timing: dot 1 unit, dash 3, gap inside a letter 1, between letters 3
    const UNIT = 260, steps = [];
    [...C.herName.toUpperCase()].filter((ch) => CODE[ch]).forEach((ch, li) => {
      if (li) steps[steps.length - 1][1] += 2 * UNIT;   // 1 + 2 = 3 units between letters
      [...CODE[ch]].forEach((s) => steps.push([s === "-" ? 3 * UNIT : UNIT, UNIT]));
    });
    if (!steps.length) return;
    steps[steps.length - 1][1] = 12 * UNIT;              // long pause before it repeats
    let n = 0;
    const blink = () => {
      if ($("#intro").hidden) return;
      const [on, off] = steps[n++ % steps.length];
      lamp.classList.add("on");
      setTimeout(() => { lamp.classList.remove("on"); setTimeout(blink, off); }, on);
    };
    setTimeout(blink, 2500);
  }

  // A little courier waddles in with the envelope, sets it down, says hi,
  // waves and trots off. Then "Open it?" fades in. A tap anywhere skips it.
  function deliver() {
    const intro = $("#intro");
    const wrap = $("#envWrap");
    const courier = $("#courier");
    const say = $("#courierSay");
    const D = C.delivery;
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));

    function finish() {
      timers.forEach(clearTimeout);
      document.removeEventListener("pointerdown", finish, true);
      intro.classList.add("skip", "lamps-on");
      wrap.classList.remove("carrying", "set-down");
      courier.remove();
      intro.classList.remove("delivering");
    }

    if (!D || !C.characters[D.char] || matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();

    const art = makeArt(D.char);
    courier.prepend(art);
    // Bubble text is laid out up front (each letter hidden) so the bubble keeps
    // its size while the letters appear one by one
    const letters = Array.from(D.bubble || "").map((ch) => {
      const span = document.createElement("span");
      span.textContent = ch;
      return span;
    });
    const text = document.createElement("span");
    text.className = "say-text";
    text.append(...letters);
    say.append(text);
    say.insertAdjacentHTML("beforeend", `
      <svg class="tail-side" viewBox="0 0 34 26" aria-hidden="true">
        <path d="M30 4 C26 12 18 20 2 25 C12 15 15 10 15 4"/><path d="M16 1 H29 V7 H16Z" stroke="none"/></svg>
      <svg class="tail-down" viewBox="0 0 24 22" aria-hidden="true">
        <path d="M4 2 C8 8 11 14 12 21 C13 14 16 8 20 2"/><path d="M5 -1 H19 V5 H5Z" stroke="none"/></svg>`);

    // Put the bubble to the courier's right if it fits on screen; otherwise
    // (phones) right above its head, tucked against the right edge of the screen.
    // Measured in the courier's own pixels (its box is 78 x 78).
    function placeBubble() {
      const box = courier.getBoundingClientRect();
      const HEAD_X = box.width / 2, MARGIN = 8;
      say.className = "courier-say side";
      say.style.cssText = "";
      const w = say.offsetWidth;
      if (box.left + box.width - 6 + w <= innerWidth - MARGIN) {
        say.style.left = box.width - 6 + "px";
        say.style.bottom = box.height - 30 + "px";
        return;
      }
      say.className = "courier-say above";
      const aw = say.offsetWidth;
      const right = Math.min(innerWidth - MARGIN - box.left, HEAD_X + aw / 2);
      const left = right - aw;
      say.style.left = left + "px";
      say.style.bottom = box.height + 2 + "px";
      say.style.setProperty("--tail-x", Math.max(16, Math.min(aw - 16, HEAD_X - left)) + "px");
    }
    courier.classList.add("walking");
    wrap.classList.add("carrying");
    intro.classList.add("lamps-on");       // street lamps flicker on as it walks past
    document.addEventListener("pointerdown", finish, true);

    at(1400, () => {                       // sets it down with a hop
      courier.classList.remove("walking");
      wrap.classList.replace("carrying", "set-down");
      replay(art, "bounce");
    });
    // ...then says it: the bubble pops out and the words appear while it talks
    const SAY_AT = 1750, PER_LETTER = 35;
    const talkEnd = SAY_AT + 150 + letters.length * PER_LETTER;
    if (letters.length) {
      at(SAY_AT, () => {
        placeBubble();
        say.classList.add("show");
        courier.classList.add("talking");
      });
      letters.forEach((span, i) => at(SAY_AT + 150 + i * PER_LETTER, () => span.classList.add("on")));
      at(talkEnd, () => courier.classList.remove("talking"));
    }
    const fade = talkEnd + 800;
    at(fade, () => say.classList.remove("show"));          // bubble fades away
    at(fade + 300, () => replay(art, "wiggle"));            // waves bye
    at(fade + 700, () => courier.classList.add("leaving", "walking"));
    at(fade + 1000, () => {                                 // "Open it?" appears
      intro.classList.remove("delivering");
      document.removeEventListener("pointerdown", finish, true);
    });
    at(fade + 1900, () => courier.remove());
  }

  // Chinese in the letter: the letter's English font has no Chinese, so those
  // characters would fall back to a plain system font at a different size. Instead
  // they get a matching handwritten Chinese font (only the characters actually
  // used are downloaded) and are sized to sit evenly with the English.
  const CJK = /([⺀-鿿豈-﫿＀-￯]+)/;
  function loadLetterCjkFont() {
    const L = C.letter;
    const text = [L.greeting, ...L.paragraphs, L.signoff].map(fill).join("");
    const chars = [...new Set(text.match(new RegExp(CJK.source, "g"))?.join("") || "")].join("");
    if (!chars) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=Long+Cang&display=swap&text=${encodeURIComponent(chars)}`;
    document.head.appendChild(link);
  }
  function setLetterText(el, text) {
    text.split(CJK).forEach((part, i) => {
      if (!part) return;
      if (i % 2) {
        const span = document.createElement("span");
        span.className = "cjk";
        span.textContent = part;
        el.appendChild(span);
      } else el.append(part);
    });
  }

  function showLetter() {
    const L = C.letter;
    const sheet = document.createElement("div");
    sheet.className = "letter-sheet";
    const letter = document.createElement("div");
    letter.className = "letter";
    const add = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      setLetterText(el, text);
      letter.appendChild(el);
      return el;
    };
    const greeting = add("div", "greeting", fill(L.greeting));
    L.paragraphs.forEach((p) => add("p", "", fill(p)));
    const sign = add("div", "sign", fill(L.signoff));
    sign.appendChild(document.createElement("br"));
    sign.append(C.yourName + " :)");

    // Scrapbook bits: a ticket stub dated the day you asked, taped above the button...
    let ticket = null;
    if (L.ticket) {
      const met = String(C.dateAsked || "").slice(0, 10);
      const [y, m, d] = met.split("-");
      const metText = met ? `${m}.${d}.${y}` : "";
      ticket = document.createElement("div");
      ticket.className = "ticket";
      ticket.innerHTML = `<span class="tape"></span>
        <div class="ticket-main"><b></b><span class="ticket-line"></span><small></small></div>
        <div class="ticket-no"></div>`;
      $("b", ticket).textContent = L.ticket.top || "";
      $(".ticket-line", ticket).textContent = (L.ticket.line || "").replace(/\{(met|date)\}/, metText);
      $("small", ticket).textContent = L.ticket.small || "";
      $(".ticket-no", ticket).textContent = met ? `No. ${m}${d}${y.slice(2)}` : "";
      letter.appendChild(ticket);
    }
    // ...and die-cut character stickers in the spots with no writing
    const spots = [[greeting, "s-top"], [sign, "s-sign"], [ticket, "s-ticket"]].filter(([el]) => el);
    (L.stickers || []).filter((k) => C.characters[k]).slice(0, spots.length).forEach((key, i) => {
      const sticker = makeArt(key, "sticker " + spots[i][1]);
      sticker.addEventListener("click", () => replay(sticker, "wiggle"));
      spots[i][0].appendChild(sticker);
    });

    // The button sits under the paper rather than inside it, so it's always on
    // screen even when the letter is taller than the phone and has to scroll
    const btn = document.createElement("button");
    btn.className = "btn letter-next";
    btn.textContent = "Click for more surprises";
    btn.addEventListener("click", () => {
      $("#tabbar").appendChild($("#musicBtn"));   // the mute note moves to its spot between the tabs
      sheet.remove();
      enterWorld();
    });
    const foot = document.createElement("div");
    foot.className = "letter-foot";
    foot.append(btn, $("#musicBtn"));
    sheet.append(letter, foot);
    document.body.appendChild(sheet);
  }

  function enterWorld() {
    $("#intro").hidden = true;
    $("#world").hidden = false;
    showPage("home");
  }

  // ---------- Navigation ----------
  function showPage(name) {
    document.querySelectorAll("#world .page").forEach((p) => { p.hidden = p.dataset.page !== name; });
    document.querySelectorAll("#tabbar button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    window.scrollTo({ top: 0, behavior: "instant" });
    document.dispatchEvent(new CustomEvent("olw:page", { detail: name }));
  }

  function initTabs() {
    // Icons and labels come from "tabs" in content.js
    document.querySelectorAll("#tabbar button[data-tab]").forEach((b) => {
      const t = C.tabs?.[b.dataset.tab];
      if (!t) return;
      if (t.label) b.querySelector(".label").textContent = t.label;
      const ico = b.querySelector(".ico");
      if (!t.icon) return;
      if (C.characters[t.icon]) {
        ico.replaceChildren(makeArt(t.icon));
      } else if (/\.(png|jpe?g|gif|webp|svg)$/i.test(t.icon)) {
        const img = new Image();
        img.alt = "";
        img.src = t.icon;
        img.onerror = () => { ico.textContent = b.dataset.tab === "home" ? "🏠" : "📖"; };
        ico.replaceChildren(img);
      } else {
        ico.textContent = t.icon;
      }
    });

    $("#tabbar").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-tab]");
      if (b) showPage(b.dataset.tab);
    });
  }

  // ---------- Home: the cup's face ----------
  // Eyes follow her finger, it blinks and glances around on its own,
  // blushes when tapped, and goes dizzy after the tea is stirred
  function initCupFace() {
    const svg = $(".cup-front");
    const face = $("#cupFace");
    const look = $("#faceLook");
    const mouth = $("#faceMouth");
    const hearts = $("#faceHearts");
    const MOUTH = {
      normal: "M140 207 Q150 218 160 207",
      happy: "M136 205 Q150 225 164 205",
      wavy: "M136 211 q3.5 -5 7 0 t7 0 t7 0 t7 0",
    };
    const EYES = { x: 150, y: 196 }; // middle of the two eyes, in the SVG's 300 x 420 units
    const SVG_NS = "http://www.w3.org/2000/svg";
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let blushing = false, dizzy = false, lastInput = 0;

    const setMouth = () => mouth.setAttribute("d", dizzy ? MOUTH.wavy : blushing ? MOUTH.happy : MOUTH.normal);

    // Shift the eyes up to 3.5 units toward a point in SVG units
    const lookAt = (x, y) => {
      const dx = x - EYES.x, dy = y - EYES.y, len = Math.hypot(dx, dy) || 1;
      const m = Math.min(3.5, len / 20);
      look.style.transform = `translate(${(dx / len) * m}px, ${(dy / len) * m}px)`;
    };
    const follow = (e) => {
      if ($("#page-home").hidden) return;
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      lastInput = Date.now();
      lookAt(((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 420);
    };
    document.addEventListener("pointermove", follow);
    document.addEventListener("pointerdown", follow);

    if (!still) {
      // blink every 3-6 seconds
      const blink = () => {
        if (!$("#page-home").hidden && !dizzy) replay(face, "blink");
        setTimeout(blink, 3000 + Math.random() * 3000);
      };
      setTimeout(blink, 2500);
      // when she isn't touching anything, glance around now and then
      setInterval(() => {
        if (Date.now() - lastInput < 3000) return;
        if (Math.random() < 0.4) lookAt(EYES.x, EYES.y);
        else lookAt(EYES.x + (Math.random() - 0.5) * 200, EYES.y + (Math.random() - 0.3) * 160);
      }, 2200);
    }

    // Tap the face: blush, big smile, little hearts
    let blushTimer;
    $("#faceHit").addEventListener("click", () => {
      blushing = true;
      face.classList.add("blushing");
      setMouth();
      for (let i = 0; i < 3; i++) {
        const h = document.createElementNS(SVG_NS, "text");
        h.setAttribute("class", "face-heart");
        h.setAttribute("x", 128 + i * 22 + (Math.random() - 0.5) * 10);
        h.setAttribute("y", 186);
        h.style.animationDelay = i * 0.15 + "s";
        h.textContent = "♥";
        hearts.appendChild(h);
        setTimeout(() => h.remove(), 1900);
      }
      clearTimeout(blushTimer);
      blushTimer = setTimeout(() => {
        blushing = false;
        face.classList.remove("blushing");
        setMouth();
      }, 1600);
    });

    let dizzyTimer;
    return {
      dizzy() {
        dizzy = true;
        face.classList.add("dizzy");
        setMouth();
        clearTimeout(dizzyTimer);
        dizzyTimer = setTimeout(() => {
          dizzy = false;
          face.classList.remove("dizzy");
          setMouth();
        }, 2600);
      },
    };
  }

  // ---------- Home: bubble tea with little-guy boba pearls ----------
  function initBoba(cupFace) {
    const tea = $("#teaLayer");
    const say = $("#bobaSay");
    const items = C.boba;

    // Cup geometry in the SVG's 300 x 420 viewBox: inner walls slope in toward the bottom
    const VB_W = 300, VB_H = 420, BOTTOM = 404, SURFACE = 168, D = 46;
    const R = D * 0.44; // pearl radius (pictures are 88% of D wide)
    const wallLeft = (y) => 40 + ((y - 130) * 24) / 262;

    // Starting pile: rows from the bottom, nestled into each other's gaps
    const spots = [];
    let prevCount = 0;
    for (let row = 0; spots.length < items.length; row++) {
      const y = BOTTOM - D / 2 - row * D * 0.86;
      const width = VB_W - 2 * wallLeft(y) - 8;
      let count = Math.max(1, Math.floor(width / D));
      if (count === prevCount && count > 1) count--;
      count = Math.min(count, items.length - spots.length);
      for (let i = 0; i < count; i++) spots.push([VB_W / 2 + (i - (count - 1) / 2) * D, y]);
      prevCount = count;
    }

    // The message hides after 7 seconds, or as soon as she switches pages
    let active, sayTimer;
    const hideSay = () => {
      clearTimeout(sayTimer);
      say.classList.remove("show");
      active?.el.classList.remove("active");
      active = null;
    };
    document.addEventListener("olw:page", hideSay);

    const pearls = items.map((item, k) => {
      const [x, y] = spots[k];
      const el = document.createElement("button");
      el.className = "pearl";
      el.setAttribute("aria-label", C.characters[item.char].name);
      el.style.width = ((2 * R) / VB_W) * 100 + "%";
      el.style.animationDelay = `${k * 60}ms`;
      const art = makeArt(item.char);
      el.appendChild(art);
      const p = { el, x, y, vx: 0, vy: 0, rot: 0 };
      el.addEventListener("click", () => {
        active?.el.classList.remove("active");
        active = p;
        el.classList.add("active");
        replay(art, "bounce");
        say.textContent = item.text;
        say.classList.add("show");
        replay(say, "say-pop");
        clearTimeout(sayTimer);
        sayTimer = setTimeout(hideSay, 7000);
        // hop up through the tea and drift back down
        p.vy -= 170;
        p.vx += (Math.random() - 0.5) * 80;
      });
      tea.appendChild(el);
      return p;
    });

    const render = () => {
      for (const p of pearls) {
        p.el.style.left = (p.x / VB_W) * 100 + "%";
        p.el.style.top = (p.y / VB_H) * 100 + "%";
        p.el.style.transform = `rotate(${p.rot}deg)`;
      }
    };
    // Physics: like real boba, pearls sink and rest at the bottom. Tapping the
    // straw stirs the tea, swirling them up and around before they settle again
    let t = 0, stirUntil = 0;
    const step = (dt) => {
      t += dt;
      const stirring = t < stirUntil;
      for (const p of pearls) {
        let fx = 0, fy = 160; // gravity
        if (stirring) {
          // clockwise swirl around the middle of the tea, with some lift
          const dx = p.x - 150, dy = p.y - 310, len = Math.hypot(dx, dy) || 1;
          fx += (-dy / len) * 320 + (Math.random() - 0.5) * 120;
          fy += (dx / len) * 320 - 150;
        }
        p.vx += fx * dt;
        p.vy += fy * dt;
        const drag = Math.max(0, 1 - 1.4 * dt);
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += ((p.vx * dt) / R) * 57;
      }
      // pearls bump into each other
      for (let i = 0; i < pearls.length; i++) {
        for (let j = i + 1; j < pearls.length; j++) {
          const a = pearls[i], b = pearls[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 2 * R) {
            const nx = dx / dist, ny = dy / dist, push = (2 * R - dist) / 2;
            a.x -= nx * push; a.y -= ny * push;
            b.x += nx * push; b.y += ny * push;
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rel < 0) {
              const k = rel * 0.6;
              a.vx += nx * k; a.vy += ny * k;
              b.vx -= nx * k; b.vy -= ny * k;
            }
          }
        }
      }
      // ...and off the cup walls, bottom and tea surface
      for (const p of pearls) {
        if (p.y > BOTTOM - R) { p.y = BOTTOM - R; p.vy *= -0.3; p.vx *= 0.9; } // settle, don't slide
        if (p.y < SURFACE + R) { p.y = SURFACE + R; p.vy = Math.abs(p.vy) * 0.3; }
        const left = wallLeft(p.y) + R + 3, right = VB_W - wallLeft(p.y) - R - 3;
        if (p.x < left) { p.x = left; p.vx = Math.abs(p.vx) * 0.4; }
        if (p.x > right) { p.x = right; p.vx = -Math.abs(p.vx) * 0.4; }
      }
    };

    // Let the starting pile come to rest before she sees it
    for (let i = 0; i < 1200; i++) step(1 / 120);
    t = 0;
    render();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Tap the straw to stir
    const cupEl = $("#bobaCup");
    let stirTimer;
    $("#strawHit").addEventListener("click", () => {
      stirUntil = t + 1.6;
      cupFace.dizzy();
      cupEl.classList.remove("stirring");
      void cupEl.offsetWidth;
      cupEl.classList.add("stirring");
      clearTimeout(stirTimer);
      stirTimer = setTimeout(() => cupEl.classList.remove("stirring"), 1700);
    });

    // Only animate while the home page is showing
    let raf = 0, last = 0;
    const loop = (now) => {
      if ($("#page-home").hidden) { raf = 0; return; }
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      step(dt / 2);
      step(dt / 2);
      render();
      raf = requestAnimationFrame(loop);
    };
    document.addEventListener("olw:page", (e) => {
      if (e.detail === "home" && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
  }

  // ---------- Our story ----------
  function initStory() {
    // Dotted line where distance = time: each day is PX_PER_DAY pixels tall
    const tl = $("#timeline");
    const PX_PER_DAY = 0.75, TOP = 34, LINE_X = 64, CARD_X = 92, GAP = 10, DAY = 86400000;
    const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    const events = C.timeline
      .map((e) => ({
        ...e,
        d: new Date(e.date + "T12:00"),
        // one photo (photo: "...") or several (photos: ["...", "..."])
        // each photo is "path.jpg" or { src: "path.jpg", caption: "..." }
        pics: (Array.isArray(e.photos) ? e.photos : [])
          .concat(e.photo ? [e.photo] : [])
          .map((p) => (typeof p === "string" ? { src: p, caption: "" } : { src: p?.src, caption: p?.caption || "" }))
          .filter((p) => p.src),
      }))
      .filter((e) => !isNaN(e.d))
      .sort((a, b) => a.d - b.d);

    if (events.length) {
      const start = events[0].d;
      const yOf = (d) => TOP + ((d - start) / DAY) * PX_PER_DAY;
      const lineEnd = yOf(events[events.length - 1].d);

      const line = document.createElement("div");
      line.className = "tl-line";
      line.style.top = TOP + "px";
      line.style.height = lineEnd - TOP + "px";
      const tail = document.createElement("div"); // short faint line into "to be continued…"
      tail.className = "tl-line tl-line-future";
      const links = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      links.classList.add("tl-links");
      const stars = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      stars.classList.add("tl-stars");
      tl.append(line, tail, stars, links);

      // Year markers so the spacing reads as time
      for (let y = start.getFullYear() + 1; y <= events[events.length - 1].d.getFullYear(); y++) {
        const tick = document.createElement("div");
        tick.className = "tl-year";
        tick.style.top = yOf(new Date(y, 0, 1)) + "px";
        tick.textContent = y;
        tl.appendChild(tick);
      }

      const items = events.map((e, i) => {
        const dot = document.createElement("button");
        dot.className = "tl-dot";
        dot.setAttribute("aria-label", fill(e.title));
        const card = document.createElement("button");
        card.className = "tl-event";
        card.innerHTML = `<span class="date"></span><span class="title"></span>`;
        card.querySelector(".date").textContent =
          fmt(e.d) + (e.pics.length > 1 ? `  📷 ${e.pics.length}` : e.pics.length ? "  📷" : "");
        card.querySelector(".title").textContent = fill(e.title);
        dot.addEventListener("click", () => openStory(i));
        card.addEventListener("click", () => openStory(i));
        tl.append(dot, card);
        return { dotY: yOf(e.d), dot, card };
      });

      const ending = document.createElement("div");
      ending.className = "tl-end";
      ending.textContent = "to be continued…";
      tl.appendChild(ending);

      // Little guys sitting on the line through the long gap. Each one says its
      // message by itself when scrolled into the middle of the screen, then fades
      // after a few seconds or as soon as it's scrolled away. Tapping one says it again.
      const lastDate = events[events.length - 1].d;
      const buddies = (C.storyBuddies || [])
        .map((b) => ({ ...b, d: new Date(b.date + "T12:00") }))
        .filter((b) => !isNaN(b.d) && C.characters[b.char] && b.d > start && b.d < lastDate)
        .map((b, i) => {
          const btn = document.createElement("button");
          btn.className = "tl-buddy";
          btn.style.top = yOf(b.d) + "px";
          btn.style.animationDelay = `${-i * 0.7}s`;
          btn.setAttribute("aria-label", C.characters[b.char].name);
          const art = makeArt(b.char);
          btn.appendChild(art);
          const say = document.createElement("div");
          say.className = "tl-buddy-say";
          say.textContent = b.text;
          say.style.top = yOf(b.d) + "px";
          const buddy = { y: yOf(b.d), art, say, timer: 0, inView: false };
          btn.addEventListener("click", () => {
            if (say.classList.contains("show")) return hideSay(buddy);
            showSay(buddy);
          });
          tl.append(btn, say);
          return buddy;
        });
      function showSay(b) {
        replay(b.art, "bounce");
        clearTimeout(b.timer);
        b.say.classList.remove("show");
        void b.say.offsetWidth;
        b.say.classList.add("show");
        b.timer = setTimeout(() => hideSay(b), 5000);
      }
      function hideSay(b) {
        clearTimeout(b.timer);
        b.say.classList.remove("show");
      }
      // "In view" = within the middle part of the screen. Entering it says the
      // message once; it won't repeat until the buddy has left and come back.
      function watchBuddies() {
        if (tl.offsetParent === null) return;
        const top = tl.getBoundingClientRect().top;
        buddies.forEach((b) => {
          const y = top + b.y;
          const inView = y > innerHeight * 0.2 && y < innerHeight * 0.75;
          if (inView && !b.inView) showSay(b);
          if (!inView && b.inView) hideSay(b);
          b.inView = inView;
        });
      }
      addEventListener("scroll", watchBuddies, { passive: true });
      document.addEventListener("olw:page", (e) => {
        buddies.forEach((b) => { hideSay(b); b.inView = false; });
        if (e.detail === "story") requestAnimationFrame(watchBuddies);
      });

      // Cards sit beside their dot, nudged down only when they'd overlap.
      // After the last one, a short faint line leads into "to be continued…".
      const layout = () => {
        if (tl.offsetParent === null) return;
        let prevBottom = -GAP, paths = "";
        for (const it of items) {
          const h = it.card.offsetHeight;
          const top = Math.max(it.dotY - h / 2, prevBottom + GAP);
          it.dot.style.top = it.dotY + "px";
          it.card.style.top = top + "px";
          it.top = top;
          prevBottom = top + h;
          it.bottom = prevBottom;
          const mid = top + h / 2;
          paths += `<path d="M ${LINE_X} ${it.dotY} C ${LINE_X + 18} ${it.dotY}, ${CARD_X - 18} ${mid}, ${CARD_X} ${mid}"/>`;
        }
        const endTop = Math.max(lineEnd, prevBottom) + 30;
        tail.style.top = lineEnd + "px";
        tail.style.height = endTop - lineEnd + "px";
        ending.style.top = endTop + "px";
        const height = endTop + 60;
        tl.style.height = height + "px";
        links.setAttribute("height", height);
        links.setAttribute("width", CARD_X);
        links.innerHTML = paths;
        drawStars(height);
      };

      // A constellation through every long gap: stars that light up one by one
      // as she scrolls, joined by faint dotted lines (the last one a little bigger)
      const SPARKLE = "M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8Z";
      const rnd = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
      let starPts = [], starEls = [], lineEls = [];
      function drawStars(height) {
        const w = tl.clientWidth;
        const xMin = CARD_X + 24, xMax = w - 28;
        stars.setAttribute("width", w);
        stars.setAttribute("height", height);
        starPts = [];
        const lines = [];
        for (let i = 0; i < items.length - 1; i++) {
          const from = items[i].bottom + 80, to = items[i + 1].top - 70;
          if (to - from < 320) continue;   // only the long gaps (~1.5 years or more)
          const n = Math.max(5, Math.min(12, Math.round((to - from) / 220)));
          const first = starPts.length;
          for (let k = 0; k <= n; k++) {
            const last = k === n;
            const side = k % 2 ? 0.55 : 0.05;   // zig-zag between the two halves
            const x = last ? (xMin + xMax) / 2 : xMin + (side + rnd(i * 31 + k) * 0.4) * (xMax - xMin);
            const y = from + ((to - from) * k) / n;
            starPts.push({ x, y, size: last ? 1.9 : 1 + rnd(i * 17 + k) * 0.6 });
            if (k) lines.push([first + k - 1, first + k]);
          }
        }
        stars.innerHTML =
          lines.map(([a, b]) => `<line class="ln" x1="${starPts[a].x}" y1="${starPts[a].y}" x2="${starPts[b].x}" y2="${starPts[b].y}"/>`).join("") +
          starPts.map((p) => `<g transform="translate(${p.x} ${p.y}) scale(${p.size})"><path class="st" d="${SPARKLE}"/></g>`).join("");
        starEls = [...stars.querySelectorAll(".st")];
        lineEls = [...stars.querySelectorAll(".ln")].map((el, i) => ({ el, a: lines[i][0], b: lines[i][1] }));
        lightStars();
      }
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      function lightStars() {
        if (tl.offsetParent === null || !starEls.length) return;
        const line = innerHeight * 0.6 - tl.getBoundingClientRect().top;
        const lit = starPts.map((p) => still || p.y < line);
        starEls.forEach((el, i) => el.classList.toggle("lit", lit[i]));
        lineEls.forEach(({ el, a, b }) => el.classList.toggle("lit", lit[a] && lit[b]));
      }
      addEventListener("scroll", lightStars, { passive: true });
      addEventListener("resize", layout);
      document.addEventListener("olw:page", (e) => { if (e.detail === "story") requestAnimationFrame(layout); });
    }

    // Polaroid-style popup; swipe or use the arrows to flip through moments
    function openStory(i) {
      const root = $("#modalRoot");
      const show = (idx, dir, atEnd) => {
        const e = events[idx];
        const pics = e.pics;
        let pi = atEnd ? Math.max(0, pics.length - 1) : 0;
        root.innerHTML = "";
        const modal = document.createElement("div");
        modal.className = "modal";
        const box = document.createElement("div");
        box.className = "story-pop" + (dir ? ` slide-${dir}` : "");
        const pol = document.createElement("div");
        pol.className = "polaroid" + (pics.length ? "" : " note");
        const tilt = idx % 2 ? 2 : -2;
        pol.style.setProperty("--tilt", tilt + "deg");
        pol.innerHTML = `<div class="tape"></div>`;
        // Several photos: a fanned stack of polaroids peeks out behind this one
        const wrap = document.createElement("div");
        wrap.className = "pol-wrap";
        for (let k = Math.min(pics.length - 1, 2); k >= 1; k--) {
          const under = document.createElement("div");
          under.className = "pol-under";
          under.style.setProperty("--tilt", tilt + (k === 1 ? -5 : 6) * Math.sign(tilt) + "deg");
          wrap.appendChild(under);
        }
        let img = null, dotsEl = null, capEl = null;
        const setPhoto = (n, dirCls) => {
          pi = n;
          img.src = pics[pi].src;
          if (capEl) {
            // a photo's own caption replaces the day's title on the polaroid
            const t = fill(pics[pi].caption || e.title);
            if (dirCls && capEl.textContent !== t) { capEl.classList.remove("fade"); void capEl.offsetWidth; capEl.classList.add("fade"); }
            capEl.textContent = t;
          }
          if (dirCls) {
            img.classList.remove("flip-next", "flip-prev");
            void img.offsetWidth;
            img.classList.add(dirCls);
          }
          if (dotsEl) [...dotsEl.children].forEach((d, k) => d.classList.toggle("on", k === pi));
        };
        if (pics.length) {
          img = new Image();
          img.className = "pol-photo";
          img.alt = "";
          img.onerror = () => {
            if (pics.length === 1) { img.remove(); pol.classList.add("note"); }
          };
          pol.appendChild(img);
          if (pics.length > 1) {
            img.classList.add("tappable");
            img.addEventListener("click", () => setPhoto((pi + 1) % pics.length, "flip-next"));
            dotsEl = document.createElement("div");
            dotsEl.className = "pol-dots";
            dotsEl.setAttribute("aria-label", `${pics.length} photos`);
            pics.forEach(() => dotsEl.appendChild(document.createElement("i")));
          }
          setPhoto(pi);
        }
        const cap = document.createElement("div");
        cap.className = "pol-caption";
        cap.textContent = fill((pics[pi] && pics[pi].caption) || e.title);
        capEl = cap;
        const date = document.createElement("div");
        date.className = "pol-date";
        date.textContent = fmt(e.d);
        pol.append(cap, date);
        if (dotsEl) pol.appendChild(dotsEl);
        wrap.appendChild(pol);
        const text = document.createElement("p");
        text.className = "pol-text";
        text.textContent = fill(e.text);

        const nav = document.createElement("div");
        nav.className = "pol-nav";
        const prev = document.createElement("button");
        prev.className = "pol-arrow";
        prev.textContent = "‹";
        prev.setAttribute("aria-label", "Previous");
        prev.disabled = idx === 0;
        const count = document.createElement("span");
        count.textContent = `${idx + 1} / ${events.length}`;
        const next = document.createElement("button");
        next.className = "pol-arrow";
        next.textContent = "›";
        next.setAttribute("aria-label", "Next");
        next.disabled = idx === events.length - 1;
        nav.append(prev, count, next);
        const close = document.createElement("button");
        close.className = "btn";
        close.textContent = "Close";

        // Arrows jump between days
        const go = (d) => {
          const n = idx + d;
          if (n >= 0 && n < events.length) show(n, d > 0 ? "next" : "prev", d < 0 && fromSwipe);
        };
        let fromSwipe = false;
        // Swipes flip through this day's photos first, then move to the next/previous day
        const swipe = (d) => {
          const n = pi + d;
          if (n >= 0 && n < pics.length) return setPhoto(n, d > 0 ? "flip-next" : "flip-prev");
          fromSwipe = true;
          go(d);
          fromSwipe = false;
        };
        prev.addEventListener("click", () => go(-1));
        next.addEventListener("click", () => go(1));
        close.addEventListener("click", () => modal.remove());
        modal.addEventListener("click", (ev) => { if (ev.target === modal) modal.remove(); });
        let startX = null;
        box.addEventListener("pointerdown", (ev) => { startX = ev.clientX; });
        box.addEventListener("pointerup", (ev) => {
          if (startX === null) return;
          const dx = ev.clientX - startX;
          startX = null;
          if (Math.abs(dx) > 50) swipe(dx < 0 ? 1 : -1);
        });

        box.append(wrap, text, nav, close);
        modal.appendChild(box);
        root.appendChild(modal);
      };
      show(i);
    }

    // Stats card: rotating cute stats, days since we met, and (after the big day) together/monthiversary.
    // Add ?today=YYYY-MM-DD to the address to preview the counters on another day.
    const fake = new URLSearchParams(location.search).get("today");
    const now = () => (fake ? new Date(fake + "T12:00") : new Date());
    const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);
    const vals = [0, 1, 2, 3].map((i) => $("#cVal" + i));
    const labs = [0, 1, 2, 3].map((i) => $("#cLab" + i));
    const card = $("#page-story .counter"), label = $("#counterLabel"), dots = $("#statDots");
    const togetherChip = $("#togetherChip"), monthChip = $("#monthChip");
    const met = events.length ? midnight(events[0].d) : null;
    const plural = (n, word) => (n === 1 ? word : word + "s");

    function nextMonthiversary(today) {
      const day = askedAt.getDate();
      const onDay = (y, m) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
      let cand = onDay(today.getFullYear(), today.getMonth());
      if (midnight(cand) < midnight(today)) cand = onDay(today.getFullYear(), today.getMonth() + 1);
      const months = (cand.getFullYear() - askedAt.getFullYear()) * 12 + cand.getMonth() - askedAt.getMonth();
      return { days: daysBetween(today, cand), months };
    }

    // Her next birthday at local midnight (a Feb 29 birthday is Mar 1 in other years)
    const bday = /^\d{2}-\d{2}$/.test(C.herBirthday || "") ? C.herBirthday.split("-").map(Number) : null;
    function nextBirthday(today) {
      const [m, d] = bday;
      const on = (y) => (m === 2 && d === 29 && new Date(y, 1, 29).getMonth() !== 1)
        ? new Date(y, 2, 1) : new Date(y, m - 1, d);
      let b = on(today.getFullYear());
      if (midnight(b) < midnight(today)) b = on(today.getFullYear() + 1);
      return b;
    }

    // Days together count from the day you asked, starting at day 1
    const asked = !isNaN(askedAt);
    const isTogether = (t) => asked && midnight(t) >= midnight(askedAt);
    const togetherDays = (t) => Math.max(1, daysBetween(askedAt, t) + 1);

    // The stats the card can show (picked and ordered by storyStats in content.js)
    const STATS = {
      // time since the moment you asked (dateAsked), like a stopwatch: days, hours, min, sec
      together: asked && ((t) => {
        const s = Math.max(0, Math.floor((t - askedAt) / 1000));
        return {
          label: "Officially together 💕",
          nums: [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60],
          words: ["day", "hour", "min", "sec"],
        };
      }),
      known: met && ((t) => {
        // calendar years / months / days since we met, plus hours into today
        let y = t.getFullYear() - met.getFullYear();
        let m = t.getMonth() - met.getMonth();
        let d = t.getDate() - met.getDate();
        if (d < 0) { m--; d += new Date(t.getFullYear(), t.getMonth(), 0).getDate(); }
        if (m < 0) { y--; m += 12; }
        return { label: "We've known each other 🐼", nums: [y, m, d, t.getHours()], words: ["year", "month", "day", "hour"] };
      }),
      birthday: bday && ((t) => {
        const b = nextBirthday(t);
        if (daysBetween(t, b) === 0) {
          return { label: `Happy birthday, ${C.herName}! 🎂`, nums: [0, 0, 0, 0], words: ["day", "hour", "min", "sec"], party: true };
        }
        const s = Math.max(0, Math.floor((b - t) / 1000));
        return {
          label: "Until your birthday 🎂",
          nums: [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60],
          words: ["day", "hour", "min", "sec"],
        };
      }),
    };
    let active, cur = 0, partied = false;
    function buildActive() {
      active = [...(isTogether(now()) ? ["together"] : []), ...(C.storyStats || ["known"])]
        .filter((k, i, all) => STATS[k] && all.indexOf(k) === i);
      dots.innerHTML = active.length > 1 ? active.map(() => "<span></span>").join("") : "";
    }
    buildActive();

    function tick() {
      const t = now();

      // once she's said yes: which day together we're on + the next monthiversary
      const together = isTogether(t);
      togetherChip.hidden = !together;
      monthChip.hidden = true;
      if (together) {
        togetherChip.textContent = `💕 Day ${togetherDays(t).toLocaleString()} together`;
        const { days, months } = nextMonthiversary(t);
        monthChip.hidden = months < 1;
        monthChip.textContent = days === 0
          ? `🎉 ${months} ${plural(months, "month")} together today!`
          : `🎉 ${months} ${plural(months, "month")} in ${days} ${plural(days, "day")}`;
      }

      if (!active.length) return;
      const r = STATS[active[cur]](t);
      label.textContent = r.label;
      r.nums.forEach((n, i) => {
        vals[i].textContent = n.toLocaleString();
        labs[i].textContent = plural(n, r.words[i]);
      });
      [...dots.children].forEach((dot, i) => dot.classList.toggle("on", i === cur));
      if (r.party && !partied && !$("#page-story").hidden) {
        partied = true;
        burst();
      }
    }

    // take turns every 6 s (tap the card to switch straight away)
    let rotateTimer;
    const next = () => {
      if (active.length < 2) return;
      card.classList.add("swap");
      setTimeout(() => {
        cur = (cur + 1) % active.length;
        tick();
        card.classList.remove("swap");
      }, 300);
    };
    const restartRotation = () => {
      clearInterval(rotateTimer);
      if (active.length > 1) rotateTimer = setInterval(() => { if (!$("#page-story").hidden) next(); }, 6000);
    };
    card.addEventListener("click", () => { next(); restartRotation(); });

    restartRotation();
    tick();
    setInterval(tick, 1000);
  }

  // ---------- Scroll lock ----------
  // While the letter or a popup is open, the page behind it stays still
  // (otherwise iPhone scrolls the page when you swipe inside the letter)
  function initScrollLock() {
    const update = () => document.documentElement.classList.toggle(
      "scroll-lock", !!document.querySelector("#modalRoot .modal, .letter-sheet"));
    const mo = new MutationObserver(update);
    mo.observe($("#modalRoot"), { childList: true });
    mo.observe(document.body, { childList: true });
  }

  // ---------- Night mode ----------
  // Starry night sky: always, or only 9pm-6am ("auto"), set by nightMode in content.js.
  // Add ?night=1 (or ?night=0) to the address to preview either look.
  function initNight() {
    const forced = new URLSearchParams(location.search).get("night");
    const mode = C.features?.nightMode ?? "auto";
    const update = () => {
      const h = new Date().getHours();
      const night = forced !== null ? forced === "1"
        : mode === "always" || (mode === "auto" && (h >= 21 || h < 6));
      document.documentElement.classList.toggle("night", night);
      $("#themeColor").setAttribute("content", night ? "#141d44" : "#bfe3ff");
    };
    update();
    setInterval(update, 60000);
  }

  // ---------- Night sky behind the bubble tea ----------
  // Her zodiac sign stays drawn in the top-left; the characters, traced in
  // stars, take turns lighting up below the cup. Only shows on Home.
  function initStarSky() {
    const sky = $("#starSky");
    const S = C.sky || {};
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const NS = "http://www.w3.org/2000/svg";

    // A shape is drawn in a 100 x 100 box from "lines" (open strokes), "loops"
    // (closed strokes) and lone "dots" ([x, y, size]). Points shared by
    // strokes become one star.
    function makeShape(cls, shape, x, y) {
      const pts = [], links = [], index = new Map();
      const star = ([px, py, r = pts.length % 5 ? 1.6 : 2.4]) => {
        const key = px + "," + py;
        if (!index.has(key)) { index.set(key, pts.length); pts.push([px, py, r]); }
        return index.get(key);
      };
      const stroke = (line, closed) => {
        const ids = line.map(star);
        ids.slice(1).forEach((id, i) => { if (id !== ids[i]) links.push([ids[i], id]); });
        if (closed && ids[0] !== ids[ids.length - 1]) links.push([ids[ids.length - 1], ids[0]]);
      };
      (shape.loops || []).forEach((l) => stroke(l, true));
      (shape.lines || []).forEach((l) => stroke(l, false));
      (shape.dots || []).forEach(star);

      const box = document.createElement("div");
      box.className = "sky-shape " + cls;
      box.style.left = x + "%";
      box.style.top = y + "%";
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      // stars pop in over ~1.2s, then the lines draw over ~1.4s, however many there are
      const starGap = Math.min(0.2, 1.2 / pts.length), lineGap = Math.min(0.3, 1.4 / links.length);
      links.forEach(([a, b], i) => {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", `M${pts[a][0]} ${pts[a][1]} L${pts[b][0]} ${pts[b][1]}`);
        p.setAttribute("pathLength", "1");
        p.style.setProperty("--d", (1 + i * lineGap).toFixed(2) + "s");
        svg.appendChild(p);
      });
      pts.forEach(([cx, cy, r], i) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", cx);
        c.setAttribute("cy", cy);
        c.setAttribute("r", r);
        c.style.setProperty("--i", i);
        c.style.setProperty("--d", (i * starGap).toFixed(2) + "s");
        svg.appendChild(c);
      });
      box.appendChild(svg);
      sky.appendChild(box);
      return box;
    }

    // Zodiac: only Cancer's star pattern is drawn so far (her sign, July 17)
    const SIGNS = [["capricorn", 120], ["aquarius", 219], ["pisces", 320], ["aries", 420], ["taurus", 521],
      ["gemini", 621], ["cancer", 722], ["leo", 823], ["virgo", 923], ["libra", 1023], ["scorpio", 1122],
      ["sagittarius", 1222], ["capricorn", 1231]];
    const ZODIAC = {
      // ι Cnc, Asellus Borealis, Asellus Australis, then Acubens and Al Tarf: an upside-down Y
      cancer: { lines: [[[44, 8, 3], [52, 36, 2.6], [56, 52, 3.4], [28, 86, 3]], [[56, 52, 3.4], [88, 80, 3.6]]] },
    };
    const [mm, dd] = String(C.herBirthday || "").split("-").map(Number);
    const sign = mm && SIGNS.find(([, end]) => mm * 100 + dd <= end)?.[0];
    const zodiacBox = S.zodiac !== false && ZODIAC[sign] ? makeShape("zodiac", ZODIAC[sign], 19, 9) : null;

    // Characters traced in stars from their pictures (outline every ~7 units,
    // plus their main features). Any other character gets a simple ring.
    const TRACES = {
      // outline, ears, eye patches, waving arm, legs and nose
      panda: {
        loops: [[[39,4],[33,7],[32,13],[32,19],[28,24],[27,31],[23,33],[17,31],[14,36],[15,42],[19,48],[23,53],[25,58],[24,65],[24,72],[24,79],[25,85],[26,92],[31,96],[37,94],[40,88],[44,86],[51,87],[53,93],[58,96],[64,93],[66,87],[66,80],[71,80],[76,78],[77,71],[75,65],[72,60],[70,54],[75,50],[78,45],[80,39],[82,33],[86,28],[85,22],[80,18],[74,19],[68,16],[63,13],[56,11],[50,10],[45,6]],
          [[25,74],[24,80],[25,86],[26,92],[30,96],[36,95],[39,90],[39,84],[34,82],[29,78]],
          [[63,33],[61,37],[63,40],[62,44],[68,45],[70,40],[69,35]],
          [[17,31],[14,35],[15,41],[18,46],[21,50],[25,55],[30,56],[36,56],[42,57],[47,59],[53,60],[58,62],[61,67],[64,72],[63,77],[59,81],[54,84],[51,87],[53,92],[57,96],[62,94],[65,89],[66,84],[67,78],[72,80],[76,78],[77,72],[76,66],[73,61],[70,56],[65,54],[59,54],[54,54],[48,52],[43,50],[38,48],[33,45],[30,40],[28,35],[23,32]],
          [[41,26],[37,28],[35,33],[39,36],[43,34],[44,30],[46,27]],
          [[76,18],[73,22],[76,26],[78,31],[82,33],[86,28],[86,23],[82,19]],
          [[39,4],[34,7],[32,12],[34,17],[39,15],[44,12],[48,10],[45,5]]],
        dots: [[51,41,2.8]],
      },
      // fluffy head with its swirl on top, horns, face, eyes and nose
      goat: {
        loops: [[[45,4],[42,9],[36,12],[32,17],[27,22],[21,21],[15,20],[8,20],[8,24],[14,27],[18,32],[14,36],[12,42],[11,48],[11,55],[13,61],[16,67],[20,71],[25,75],[25,79],[21,84],[21,90],[26,88],[28,90],[28,96],[36,96],[42,96],[49,96],[57,96],[64,96],[71,96],[75,93],[73,87],[78,84],[84,81],[88,76],[90,70],[89,63],[90,57],[87,51],[90,46],[86,41],[86,35],[87,29],[93,26],[91,23],[84,23],[78,25],[73,22],[67,18],[62,14],[56,11],[50,8]],
          [[86,23],[81,24],[84,29],[87,28],[92,25],[92,23]],
          [[11,20],[6,22],[10,24],[15,27],[19,31],[23,33],[27,30],[27,25],[22,22],[17,20]],
          [[57,26],[51,27],[45,29],[41,34],[38,39],[36,45],[36,52],[36,59],[38,65],[42,68],[49,68],[56,68],[63,68],[70,68],[77,68],[84,68],[88,65],[83,61],[81,54],[84,49],[89,46],[84,42],[79,39],[75,33],[70,29],[64,27]]],
        dots: [[63,51,3.2], [73,44,3.2], [48,42,3.2]],
      },
      // fuzzy outline with ears and arms, eyes and nose
      bear: {
        loops: [[[32,4],[27,7],[23,12],[25,17],[27,22],[25,27],[24,33],[24,39],[28,44],[27,48],[22,51],[17,56],[15,61],[17,66],[23,67],[27,68],[25,74],[25,80],[27,86],[32,90],[38,92],[43,95],[49,96],[55,95],[61,94],[66,92],[72,93],[78,92],[84,90],[86,84],[82,80],[81,74],[79,68],[75,65],[81,63],[84,58],[82,53],[78,49],[73,46],[76,41],[77,35],[77,28],[78,23],[82,18],[80,12],[76,8],[70,7],[65,10],[60,12],[54,11],[48,12],[42,11],[38,6]]],
        dots: [[53,40,3.2], [62,33,3.2], [44,32,3.2]],
      },
      // outline, hair, face, runny nose, shirt and eyes
      clueless: {
        loops: [[[50,4],[44,6],[38,10],[34,15],[30,20],[27,26],[24,33],[21,38],[24,44],[29,48],[33,54],[29,60],[28,66],[27,73],[26,80],[27,86],[29,92],[34,96],[41,96],[48,96],[55,96],[62,96],[69,96],[74,92],[76,86],[79,80],[78,74],[77,67],[76,60],[73,54],[72,48],[74,42],[76,36],[76,29],[74,22],[72,16],[68,11],[63,6],[57,4]],
          [[50,4],[45,6],[41,8],[36,12],[33,16],[30,21],[30,25],[35,24],[38,19],[41,15],[46,14],[50,11],[55,12],[60,13],[63,10],[62,6],[56,4]],
          [[64,13],[57,14],[51,14],[46,19],[40,22],[37,27],[34,33],[28,36],[26,40],[31,44],[34,50],[38,55],[40,59],[45,56],[52,56],[56,60],[62,59],[67,56],[67,50],[70,44],[72,37],[72,30],[71,24],[68,18]],
          [[67,57],[61,59],[55,61],[48,61],[42,60],[36,59],[31,63],[30,70],[30,76],[32,81],[34,75],[38,74],[37,81],[38,87],[44,87],[51,87],[58,86],[64,85],[70,83],[71,77],[71,70],[72,64],[73,58]],
          [[55,35],[54,38],[54,42],[55,46],[58,45],[58,41],[58,37]]],
        dots: [[51,29,3.2], [60,27,3.2]],
      },
      // pointy hat with the star on its tip, round face, eyes and mouth
      twinkle: {
        loops: [[[18,5],[14,10],[18,13],[22,12],[26,10],[32,13],[34,19],[35,26],[36,32],[38,38],[40,45],[41,51],[42,57],[43,64],[41,70],[38,76],[37,83],[38,89],[41,94],[47,96],[54,96],[60,96],[67,95],[73,94],[79,94],[82,88],[83,81],[81,75],[79,69],[79,64],[83,58],[86,53],[86,46],[81,42],[79,36],[76,30],[71,26],[66,21],[60,19],[54,17],[48,15],[42,11],[37,8],[30,6],[24,7]],
          [[26,8],[28,10],[30,10],[31,9],[29,8]],
          [[19,8],[17,10],[18,12],[20,12],[21,10]],
          [[60,26],[54,28],[49,32],[46,38],[44,44],[44,51],[46,57],[50,62],[56,65],[62,66],[69,66],[75,66],[80,61],[84,56],[86,50],[84,44],[79,40],[78,33],[73,29],[67,26]]],
        dots: [[73,43,3], [68,36,3], [76,36,3]],
      },
      // outline with the little orange on its head, big muzzle, sleepy eyes, open mouth and pink shorts
      lulu: {
        loops: [[[46,5],[41,9],[37,13],[36,19],[33,23],[28,26],[21,27],[17,31],[19,37],[16,42],[14,48],[14,55],[16,62],[20,66],[25,70],[21,76],[18,82],[17,88],[23,91],[28,93],[34,96],[41,96],[47,94],[54,94],[61,94],[67,94],[74,96],[81,95],[84,91],[84,84],[82,78],[80,72],[77,66],[81,62],[85,56],[86,50],[85,44],[82,38],[78,33],[78,26],[74,22],[68,23],[62,21],[56,18],[56,12],[51,8]],
          [[43,8],[38,10],[36,14],[36,19],[39,22],[44,21],[49,20],[54,20],[54,15],[52,11],[48,9]],
          [[49,34],[43,36],[37,38],[31,41],[26,44],[21,49],[20,56],[19,62],[22,68],[24,74],[30,76],[37,77],[44,77],[51,77],[58,76],[64,77],[70,75],[75,75],[75,69],[79,64],[82,58],[80,52],[79,46],[74,41],[68,38],[62,36],[56,35]],
          [[54,75],[49,78],[42,79],[36,80],[30,82],[26,87],[27,92],[31,88],[36,86],[42,87],[46,92],[51,93],[58,92],[64,94],[68,91],[72,86],[76,83],[72,79],[66,77],[60,78]]],
        dots: [[34,34,2.8], [65,31,2.8], [51,62,3.4], [46,6,2.4]],
      },
      // the two pups cuddling: the outline, the white one in front, and the collar
      maltese: {
        loops: [[[54,15],[48,17],[42,20],[36,23],[31,27],[28,32],[27,38],[26,45],[21,48],[16,51],[9,51],[4,54],[5,61],[10,64],[13,70],[11,76],[14,82],[20,85],[27,85],[33,84],[40,83],[46,80],[51,76],[57,76],[64,75],[69,71],[75,69],[81,70],[88,72],[94,69],[96,63],[93,58],[89,52],[86,46],[86,41],[85,35],[79,32],[77,27],[73,22],[67,18],[61,16]],
          [[49,35],[46,39],[41,39],[35,40],[31,42],[27,47],[22,49],[18,52],[12,52],[7,53],[6,59],[10,62],[14,66],[16,71],[13,76],[16,81],[21,83],[27,83],[32,83],[38,82],[43,80],[48,76],[52,73],[55,68],[58,63],[63,62],[69,62],[72,57],[71,52],[66,51],[60,50],[56,46],[52,42],[54,37]]],
        dots: [[66,40,2.6]],
      },
      // fluffy head in profile with its ears up, eye, nose and mouth
      pomeranian: {
        loops: [[[50,4],[45,8],[40,13],[34,15],[28,11],[23,7],[16,6],[12,10],[10,17],[12,24],[10,29],[7,36],[6,42],[6,49],[8,55],[10,61],[10,68],[7,73],[5,79],[9,84],[14,88],[20,90],[27,90],[31,96],[38,96],[45,96],[52,96],[59,96],[66,96],[73,96],[80,96],[87,96],[94,96],[96,90],[96,83],[96,76],[96,69],[96,62],[96,55],[96,48],[95,42],[90,37],[86,32],[81,27],[76,23],[72,17],[67,13],[63,8],[57,5]]],
        dots: [[31,85,3.2], [9,80,3.2], [30,66,3.2], [25,66,3.2]],
      },
      // round tomato with its stem, the cat's face peeking out, and the big yawn
      tomatoCat: {
        loops: [[[43,4],[42,10],[35,11],[30,14],[25,19],[20,23],[15,28],[11,33],[7,39],[4,45],[4,52],[5,58],[6,64],[8,71],[11,77],[14,83],[18,88],[23,92],[29,95],[36,95],[43,95],[50,96],[56,94],[61,91],[67,86],[73,85],[79,83],[85,79],[90,75],[93,69],[95,63],[96,56],[96,49],[95,43],[93,36],[91,30],[87,25],[83,20],[77,15],[72,11],[66,8],[60,7],[54,5],[48,8]],
          [[58,32],[52,34],[46,35],[40,39],[34,38],[28,40],[21,39],[17,44],[18,50],[16,57],[14,63],[14,69],[18,75],[24,78],[29,81],[35,85],[40,90],[45,95],[50,97],[55,95],[60,91],[65,86],[68,80],[71,74],[74,68],[76,62],[76,56],[74,50],[69,46],[66,40],[64,34]],
          [[31,85],[30,90],[30,95],[34,97],[39,97],[44,97],[42,94],[38,91],[35,87]],
          [[40,54],[40,57],[41,61],[37,63],[35,66],[35,71],[36,76],[39,79],[42,82],[46,85],[51,85],[56,84],[60,83],[61,79],[63,75],[63,70],[62,65],[58,63],[54,60],[50,60],[46,58],[45,54]]],
      },
      // round body, cream belly, big eyes and the little claws on its cheeks
      nailong: {
        loops: [[[46,4],[40,6],[34,8],[28,12],[24,17],[21,23],[19,29],[18,36],[17,42],[18,49],[20,55],[18,62],[14,67],[12,73],[14,80],[16,85],[14,91],[15,96],[22,96],[29,96],[36,96],[43,96],[50,96],[57,96],[64,96],[71,96],[78,96],[85,96],[86,91],[84,85],[87,80],[88,73],[85,67],[81,62],[81,55],[82,48],[82,42],[81,35],[80,29],[78,22],[75,16],[71,12],[65,8],[59,5],[53,4]],
          [[45,80],[39,82],[33,86],[29,90],[28,96],[34,96],[42,96],[48,96],[56,96],[63,96],[70,96],[73,93],[70,88],[64,84],[58,82],[52,80]]],
        dots: [[66,33,3.4], [37,32,3.4], [79,53,2], [21,52,2]],
      },
      // sitting puppy with floppy ears, eyes and nose
      pudding: {
        loops: [[[64,8],[59,11],[54,14],[50,20],[46,25],[41,30],[38,36],[32,38],[27,42],[21,46],[17,51],[12,56],[8,61],[5,67],[4,74],[5,80],[8,86],[15,87],[21,90],[27,91],[34,92],[40,92],[42,86],[46,83],[52,83],[56,88],[62,90],[69,90],[74,88],[81,90],[88,89],[89,84],[83,80],[81,74],[79,68],[83,63],[86,57],[89,51],[90,45],[91,39],[91,32],[95,29],[91,24],[88,18],[83,13],[78,9],[71,8]]],
        dots: [[67,36,3.2], [59,29,3.2], [74,26,3.2]],
      },
      // curly poodle head and ears, eyes and nose
      niuniu: {
        loops: [[[43,5],[37,8],[33,12],[29,17],[24,18],[21,24],[19,30],[15,35],[15,41],[18,45],[18,51],[22,57],[27,61],[28,68],[30,74],[32,80],[35,86],[37,92],[42,94],[45,89],[46,82],[51,85],[53,91],[57,95],[61,92],[62,85],[66,80],[69,74],[70,68],[70,61],[76,58],[82,55],[85,50],[87,43],[86,36],[83,31],[80,25],[78,19],[74,14],[68,11],[62,8],[56,5],[50,5]]],
        dots: [[46,50,3.2], [69,37,3.2], [63,33,3.2], [35,33,3.2]],
      },
      // propeller cap, floppy ears, eyes, nose and apron
      fluffy: {
        loops: [[[53,4],[47,7],[41,10],[36,13],[30,15],[33,17],[29,22],[24,26],[20,31],[16,36],[13,42],[14,49],[15,55],[17,61],[21,66],[21,70],[17,76],[13,81],[10,87],[8,92],[10,96],[17,96],[24,96],[31,96],[38,96],[45,96],[52,96],[59,96],[65,96],[72,96],[79,96],[86,96],[93,96],[91,90],[88,84],[84,78],[80,73],[77,68],[78,65],[82,61],[84,55],[86,49],[86,42],[83,37],[79,31],[74,27],[69,22],[64,19],[58,16],[52,12],[47,10],[53,8]],
          [[45,11],[48,12],[48,16],[44,19],[40,21],[37,18],[39,14],[36,14],[32,18],[31,23],[33,27],[38,27],[42,25],[47,23],[51,21],[54,18],[54,14],[50,11]],
          [[22,69],[20,75],[19,81],[18,88],[17,94],[22,96],[29,96],[36,96],[43,96],[50,96],[57,96],[62,94],[66,93],[69,96],[74,93],[74,87],[73,81],[74,76],[70,78],[65,81],[58,81],[52,79],[46,76],[41,73],[35,72],[29,70]]],
        dots: [[48,53,3.4], [37,38,3.4], [60,38,3.4]],
      },
    };
    const WOBBLE = [3, -4, 2, -2, 4, -3, 1];
    const RING = { loops: [WOBBLE.map((w, i) => {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      return [+(50 + (40 + w) * Math.cos(a)).toFixed(1), +(50 + (40 + w) * Math.sin(a)).toFixed(1), i % 3 === 0 ? 3 : 2.3];
    })] };
    // Spots in the sky (% of the screen) that peek out around the cup; the
    // characters take turns using them
    const SLOTS = [[22, 83], [78, 83]];
    const list = Array.isArray(S.constellations) ? S.constellations : Object.keys(C.characters);
    const chars = list.filter((k) => C.characters[k]);
    const shapes = chars.map((key) => makeShape("buddy", TRACES[key] || RING, 0, 0));
    const place = (box, [x, y]) => { box.style.left = x + "%"; box.style.top = y + "%"; };

    if (still) {
      zodiacBox?.classList.add("on");
      shapes.slice(0, SLOTS.length).forEach((b, i) => { place(b, SLOTS[i]); b.classList.add("on"); });
      return;
    }

    // While Home is showing, a new one lights up every few seconds (so two can
    // overlap); it stops when she switches tabs and picks up again when she's back
    const SHOW_FOR = 6000, EVERY = shapes.length > 1 ? 3600 : 7600;
    let timer = 0, k = 0;
    const next = () => {
      const box = shapes[k % shapes.length];
      place(box, SLOTS[k % SLOTS.length]);
      k++;
      box.classList.add("on");
      setTimeout(() => box.classList.remove("on"), SHOW_FOR);
      timer = setTimeout(next, EVERY);
    };
    document.addEventListener("olw:page", (e) => {
      const home = e.detail === "home";
      sky.hidden = !home;
      clearTimeout(timer);
      if (!home) return;
      zodiacBox?.classList.add("on");
      if (shapes.length) timer = setTimeout(next, 900);
    });
  }

  // ---------- The moon, as it looked on the day you asked ----------
  // Moon age from a known new moon (Jan 6, 2000 18:14 UTC); good to within a day.
  // Lit on the right while waxing, on the left while waning (as seen from the
  // northern hemisphere). Nov 15, 2026 is a waxing crescent, about 36% lit.
  function initMoon() {
    const el = $(".sky-decor .moon");
    const when = isNaN(askedAt) ? new Date() : askedAt;
    const MONTH = 29.530588853;
    const age = ((((when - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % MONTH) + MONTH) % MONTH;
    const lit = (1 - Math.cos((2 * Math.PI * age) / MONTH)) / 2;   // 0 = new, 1 = full
    const waxing = age < MONTH / 2;
    const R = 20, rx = (R * Math.abs(1 - 2 * lit)).toFixed(2);
    // outer edge on the lit side, then back up along the terminator
    const outer = waxing ? 1 : 0;
    const inner = (lit < 0.5) === waxing ? 0 : 1;
    const d = `M0 ${-R} A${R} ${R} 0 0 ${outer} 0 ${R} A${rx} ${R} 0 0 ${inner} 0 ${-R}Z`;
    el.setAttribute("title", `the moon on ${prettyDate}`);
    el.innerHTML = `
      <svg viewBox="-24 -24 48 48" width="46" height="46" aria-hidden="true">
        <defs><clipPath id="moonLit"><path d="${d}"/></clipPath></defs>
        <circle r="${R}" fill="rgba(200, 210, 240, 0.16)"/>
        <g clip-path="url(#moonLit)">
          <circle r="${R}" fill="#fff4c9"/>
          <circle cx="8" cy="-7" r="3.4" fill="#f1e2a8"/>
          <circle cx="12" cy="6" r="2.2" fill="#f1e2a8"/>
          <circle cx="3" cy="11" r="2.8" fill="#f1e2a8"/>
          <circle cx="-8" cy="-4" r="3" fill="#f1e2a8"/>
          <circle cx="-10" cy="9" r="2" fill="#f1e2a8"/>
        </g>
      </svg>`;
  }

  // ---------- Easter eggs (parked; flip features.easterEggs in content.js) ----------
  function initEasterEggs() {
    // Ideas for later: shake the phone for raining hearts (needs
    // DeviceMotionEvent.requestPermission() on iOS), tap the moon 5x
    // for a hidden note, a special message on monthly anniversaries.
  }


  initStarSky();
  initStreet();
  loadLetterCjkFont();
  initIntro();
  initTabs();
  initBoba(initCupFace());
  initStory();
  initNight();
  initMoon();
  initScrollLock();
  if (C.features?.easterEggs) initEasterEggs();
})();
