// ============================================================
//  Font sets. Pick one with fontSet in content.js, or try one on the
//  fly by adding ?font=<name> to the address (e.g. index.html?font=kawaii).
//  See fonts.html to compare them all side by side.
// ============================================================
(() => {
  const G = "https://fonts.googleapis.com/css2?display=swap&";
  const SETS = {
    current: {
      label: "Current", feel: "what it is now",
      url: G + "family=Fredoka:wght@400;500;600;700&family=Gaegu:wght@400;700",
      display: "Fredoka", body: "Fredoka", hand: "Gaegu", letter: "Fredoka", letterSize: "18px",
    },
    bubbly: {
      label: "Bubbly", feel: "round, puffy, candy-like",
      url: G + "family=Cherry+Bomb+One&family=Quicksand:wght@400;500;600;700&family=Gaegu:wght@400;700",
      display: "Cherry Bomb One", body: "Quicksand", hand: "Gaegu", letter: "Gaegu", letterSize: "22px",
    },
    kawaii: {
      label: "Kawaii", feel: "Japanese-stationery cute",
      url: G + "family=Mochiy+Pop+One&family=Zen+Maru+Gothic:wght@400;500;700&family=Yomogi",
      display: "Mochiy Pop One", body: "Zen Maru Gothic", hand: "Yomogi", letter: "Yomogi", letterSize: "18px",
    },
    gummy: {
      label: "Gummy", feel: "soft, squishy, playful",
      url: G + "family=Sour+Gummy:wght@400;500;600;700&family=Nunito:wght@400;600;700&family=Mali:wght@400;500;600",
      display: "Sour Gummy", body: "Nunito", hand: "Mali", letter: "Mali", letterSize: "17px",
    },
    journal: {
      label: "Journal", feel: "cozy handwritten diary",
      url: G + "family=Grandstander:wght@400;500;600;700&family=Mali:wght@400;500;600&family=Gaegu:wght@400;700",
      display: "Grandstander", body: "Mali", hand: "Gaegu", letter: "Gaegu", letterSize: "22px",
    },
    soft: {
      label: "Soft", feel: "warm and rounded, cozier than now",
      url: G + "family=Baloo+2:wght@400;500;600;700&family=Nunito:wght@400;600;700&family=Patrick+Hand",
      display: "Baloo 2", body: "Nunito", hand: "Patrick Hand", letter: "Patrick Hand", letterSize: "20px",
    },
    storybook: {
      label: "Storybook", feel: "picture-book friendly",
      url: G + "family=Sniglet:wght@400;800&family=Varela+Round&family=Patrick+Hand",
      display: "Sniglet", body: "Varela Round", hand: "Patrick Hand", letter: "Patrick Hand", letterSize: "20px",
    },
    candy: {
      label: "Candy", feel: "chewy and sweet, like a sticker",
      url: G + "family=Chewy&family=Nunito:wght@400;600;700&family=Gaegu:wght@400;700",
      display: "Chewy", body: "Nunito", hand: "Gaegu", letter: "Gaegu", letterSize: "22px",
    },
    playpen: {
      label: "Playpen", feel: "neat, friendly handwriting everywhere",
      url: G + "family=Playpen+Sans:wght@400;500;600;700",
      display: "Playpen Sans", body: "Playpen Sans", hand: "Playpen Sans", letter: "Playpen Sans", letterSize: "17px",
    },
    boba: {
      label: "Boba Shop", feel: "drippy cafe-menu titles",
      url: G + "family=Darumadrop+One&family=M+PLUS+Rounded+1c:wght@400;500;700&family=Klee+One:wght@400;600",
      display: "Darumadrop One", body: "M PLUS Rounded 1c", hand: "Klee One", letter: "Klee One", letterSize: "17px",
    },
    kiwi: {
      label: "Kiwi", feel: "soft rounded, a little vintage",
      url: G + "family=Kiwi+Maru:wght@400;500&family=Klee+One:wght@400;600",
      display: "Kiwi Maru", body: "Kiwi Maru", hand: "Klee One", letter: "Klee One", letterSize: "17px",
    },
    doodle: {
      label: "Doodle", feel: "marker doodles in a notebook",
      url: G + "family=Gochi+Hand&family=Itim",
      display: "Gochi Hand", body: "Itim", hand: "Gochi Hand", letter: "Gochi Hand", letterSize: "21px",
    },
    fuzzy: {
      label: "Fuzzy", feel: "fluffy, like a plushie",
      url: G + "family=Fuzzy+Bubbles:wght@400;700&family=Quicksand:wght@400;500;600;700",
      display: "Fuzzy Bubbles", body: "Quicksand", hand: "Fuzzy Bubbles", letter: "Fuzzy Bubbles", letterSize: "17px",
    },
    dreamy: {
      label: "Dreamy", feel: "swirly script titles, love-letter vibe",
      url: G + "family=Pacifico&family=Quicksand:wght@400;500;600;700&family=Caveat:wght@400;700",
      display: "Pacifico", body: "Quicksand", hand: "Caveat", letter: "Caveat", letterSize: "23px",
    },
  };

  const stack = (name, fallback) => `"${name}", ${fallback}`;

  function applyFontSet(key, root = document.documentElement) {
    const s = SETS[key] || SETS.current;
    let link = document.getElementById("fontLink");
    if (!link) {
      link = document.createElement("link");
      link.id = "fontLink";
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    link.href = s.url;
    root.style.setProperty("--font-display", stack(s.display, "system-ui, sans-serif"));
    root.style.setProperty("--font-body", stack(s.body, "system-ui, sans-serif"));
    root.style.setProperty("--font-hand", stack(s.hand, "cursive"));
    root.style.setProperty("--font-letter", stack(s.letter, "system-ui, sans-serif"));
    root.style.setProperty("--letter-size", s.letterSize);
  }

  // ?font=<name> wins (and is remembered for this visit), then content.js, then "current"
  let key = new URLSearchParams(location.search).get("font");
  try {
    if (key) sessionStorage.setItem("olw:font", key);
    else key = sessionStorage.getItem("olw:font");
  } catch { /* private mode */ }
  if (!SETS[key]) key = window.CONTENT?.fontSet;
  if (!SETS[key]) key = "current";

  window.FONT_SETS = SETS;
  window.applyFontSet = applyFontSet;
  if (!document.documentElement.hasAttribute("data-no-font-apply")) applyFontSet(key);
})();
