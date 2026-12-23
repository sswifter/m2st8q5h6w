// ============================================================
//  EVERYTHING YOU WANT TO PERSONALIZE LIVES IN THIS FILE
//  Edit the text between the quotes. Keep the commas and quotes.
//  Lines marked TODO are placeholders for you to replace.
// ============================================================

window.CONTENT = {
  herName: "Fionna",

  // Font style for the whole site: "current", "bubbly", "kawaii", "gummy", "journal", "soft",
  // "storybook", "candy", "playpen", "boba", "kiwi", "doodle", "fuzzy" or "dreamy".
  // Compare them at fonts.html, or try one by adding ?font=kawaii to the address.
  fontSet: "dreamy",
  yourName: "Danny",

  // TODO: the day (and roughly the time) you ask her. Format: YYYY-MM-DDTHH:MM
  // The "together for" counter counts up from this moment.
  dateAsked: "2026-12-05T19:52",

  // Fionna's birthday for the birthday countdown on the Our Story card, as "MM-DD" (e.g. "03-14").
  herBirthday: "07-17",  // July 17
  // Stats on the Our Story card, in order. With more than one they take turns:
  //   "known"    = how long we've known each other (years / months / days / hours)
  //   "birthday" = countdown to her next birthday
  storyStats: ["known", "birthday"],

  // Turn these on later if you change your mind (see initEasterEggs in app.js)
  features: {
    easterEggs: true,
    // "always" = starry night sky all the time, "auto" = only 9pm-6am (her phone's time), "off" = always daytime
    nightMode: "always",
  },

  // Song that starts when she opens the envelope (loops, with a mute button).
  // TODO: put an MP3 in the audio folder with this name. No file = no music, no button.
  music: { src: "audio/our-song.mp3", volume: 0.5 },

  // ---------- Characters ----------
  // Drop PNGs (transparent background works best) into images/characters/
  // with these exact file names. Until then the emoji shows instead.
  characters: {
    goat:  { name: "Lazy Goat",   img: "images/characters/lazy-goat.png",   emoji: "🐐" },
    bear:  { name: "Bartholomew", img: "images/characters/bartholomew.png", emoji: "🧸" },
    lulu:  { name: "Lulu",        img: "images/characters/lulu.png",        emoji: "🦫" },
    panda: { name: "Panda",       img: "images/characters/panda.png",       emoji: "🐼" },
    maltese: { name: "Maltese", img: "images/characters/maltese.png", emoji: "🐶" },
    pomeranian: { name: "Pomeranian", img: "images/characters/pomeranian.png", emoji: "🐕" },
    tomatoCat: { name: "Tomato Cat", img: "images/characters/tomato-cat.png", emoji: "🍅" },
    nailong: { name: "Nailong", img: "images/characters/nailong.png", emoji: "🦖" },
    clueless: { name: "Clueless", img: "images/characters/clueless.png", emoji: "⭐" },
    twinkle: { name: "Twinkle Twinkle", img: "images/characters/twinkle-twinkle.png", emoji: "🧒" },
    pudding: { name: "Pudding", img: "images/characters/pudding.png", emoji: "🐩" },
    niuniu: { name: "Niuniu", img: "images/characters/niuniu.png", emoji: "🐶" },
    fluffy: { name: "Fluffy", img: "images/characters/fluffy.png", emoji: "🐕" },
    braised: { name: "Braised Pork", img: "images/characters/braised.png", emoji: "🥩" },
    durian: { name: "Durian Cat", img: "images/characters/durian.png", emoji: "🐱" },
    hamster: { name: "Boba Hamster", img: "images/characters/hamster.png", emoji: "🐹" },
  },

  // ---------- Envelope intro ----------
  // Who carries the envelope in when the page loads (any key from characters)
  delivery: { char: "fluffy", bubble: "You've got mail! 💌" },

  // Night sky behind the bubble tea: her zodiac sign (worked out from herBirthday)
  // plus characters drawn as constellations that take turns lighting up.
  // "all" cycles through every character above; or list just the ones you want,
  // e.g. ["clueless", "goat", "lulu"]. A new character with no star drawing yet
  // shows as a plain ring of stars.
  sky: { zodiac: true, constellations: ["goat", "bear", "lulu", "panda", "clueless", "twinkle"] },

  // Bottom tabs. "icon" can be:
  //   - an emoji:                      "🏠"
  //   - a character from above:        "pudding"
  //   - your own picture (PNG etc.):   "images/icons/home.png"
  tabs: {
    home:  { icon: "🏠", label: "Home" },
    story: { icon: "📖", label: "Story" },
  },

  intro: {
    question: "Open it?",
    yes: "Yes",
    no: "No",
    popups: [
      { char: "twinkle", text: "Are you sure?", ok: "Okay fine, open it", stillNo: "Still no" },
      { char: "bear", text: "Like… really really sure?", ok: "Fine, I'll open it", stillNo: "Still no!!" },
      // The last popup's No button runs away forever
      { char: "lulu", text: "Okay. I'll just sit here until you say yes. 🍊", ok: "Okay okay, YES", stillNo: "No" },
    ],
    // What the runaway No button says each time she tries to catch it (it loops)
    noLabels: ["No", "nope?", "pls?", "…", "🥺", "so mean"],
  },

  letter: {
    greeting: "Dear {name},",
    paragraphs: [
      "Looks like you said yes to me :). I think I'll be smiling at that for a while.",
      "You don't always say how much you care, but I notice. It's in all the little things you do. You look after everyone else first, so from now on, let me look after you too.",
      "I want to remember all of it. What makes you laugh, what's on your mind, the small things you only mention once and think I forgot. They matter to me because they're part of you.",
      "You never have to ask to be special to me. You already are. And on the days you go quiet, I'll come find you first.",
      "你对我来说很重要. 和你在一起我觉得很放松, 也很开心. 希望以后我们还能一起创造很多值得记住的日子.",
    ],
    signoff: "Yours,",
    // Die-cut stickers stuck on the letter (character keys, up to 3)
    stickers: ["braised", "durian", "hamster"],
    // Little ticket taped above the button. {date} = dateAsked, as MM.DD.YYYY
    ticket: { top: "ADMIT TWO", line: "since {date}", small: "no expiration" },
  },

  // ---------- Home: bubble tea ----------
  // Each entry is one boba pearl, filling the cup from the bottom row up.
  // "char" is a key from characters above. Add or remove entries and the
  // pile adjusts (about 12-15 fit nicely).
  boba: [
    { char: "goat",     text: "i'm your biggest fan" },
    { char: "bear",     text: "*squish* free hug, no refunds 🤗" },
    { char: "lulu",     text: "*yawns* I woke up just for you" },
    { char: "panda",    text: "you're my favorite snack. (after bamboo.)" },
    { char: "maltese",  text: "woof (translation: you're very cute)" },
    { char: "pomeranian", text: "*shakes head* nope, can't stop thinking about you" },
    { char: "tomatoCat", text: "you're the sweetest little tomato 🍅" },
    { char: "nailong",  text: "i miss you? 🥺" },
    { char: "clueless", text: "what's going on" },
    { char: "twinkle",  text: "you're my favorite person" },
    { char: "niuniu",   text: "*tail wag* Niuniu approves of you 🐾" },
  ],

  // ---------- Our story ----------
  // The dotted line is drawn to scale: events far apart in time are far apart on
  // the line. Add as many events as you like, in any order (they get sorted).
  //   date:  "YYYY-MM-DD"
  //   photo: optional, e.g. "images/story/first-encounter.jpg" (leave it out for no photo)
  //   photos: several for one day, e.g. ["images/story/a.jpg", "images/story/b.jpg"]
  //           (she taps or swipes through them; use this instead of photo)
  //           To give a photo its own caption, write it as { src: "...", caption: "..." }.
  //           The caption replaces the title on that photo's polaroid; photos without one
  //           show the title. The title still labels the day on the timeline.
  //             photos: [
  //               { src: "images/story/a.jpg", caption: "you, mid-laugh" },
  //               "images/story/b.jpg",   // no caption is fine too
  //             ]
  // TODO: replace the middle two examples with your real moments.
  timeline: [
    { date: "2019-07-15", title: "Our first encounter", text: "Who knew this would turn into something bigger", photo: "images/story/dcfh-07_15_19.jpg" },
    { date: "2019-07-16", title: "First photo?", text: "i think this is one of the first photo together?.", photo: "images/story/dcfh-07_16_19.jpg" },
    { date: "2019-11-25", title: "Pudding~", text: "Pudding joins the family.", photo: "images/story/dcfh-11_25_19.jpg" },
    { date: "2026-09-08", title: "Second photo", text: "Don't worry I used the picture you preferred", photo: "images/story/dcfh-09_08_26.jpg" },
    { date: "2026-11-15", title: "A little bit of a delay...", text: "This should've been the start but stupid FAA grounding all flights :(" },
    { date: "2026-12-05", title: "The start of something new?", text: "I look forward to our future together :)", 
      photos: [
        {src: "images/story/dcfh-12_05_26_confession.jpg", caption: ""},
        {src: "images/story/dcfh-12_05_26.jpg", caption: "highlight of the aquarium"},
      ]},
    { date: "2026-12-07", title: "Hotpot at home~", text: "definitely didn't have a lot of leftovers",
      photos: [
        { src: "images/story/dcfh-12_07_26.jpg", caption: "" },
      ]},
    { date: "2026-12-08", title: "Common Coffee Date", text: "someone got a little too tipsy later...",
      photos: [
        { src: "images/story/dcfh-12_08_26.jpg", caption: "" },
        { src: "images/story/dcfh-12_08_26_p2.jpg", caption: "a better picture"}
      ]},
    { date: "2026-12-10", title: "Hanshin Pocha", text: "yummy spicy chicken feet ",
      photos: [
        { src: "images/story/dcfh-12_10_26.jpg", caption: "" },
      ]},
    { date: "2026-12-19", title: "My Birthday", text: "cute gifts from my cute girlfriend :)",
      photos: [
        { src: "images/story/dcfh-12_19_26.jpg", caption: "" },
      ]},
  ],

  // Little guys sitting on the Our Story line during the long gap. Tap one for its message.
  // "date" places it on the line (same time scale as the timeline); "char" is a character key.
  storyBuddies: [
    { char: "pudding",    date: "2020-07-01", text: "zzz… wake me up when they meet again" },
    { char: "lulu",    date: "2021-10-01", text: "🍊 just vibing, waiting for you two" },
    { char: "clueless",   date: "2023-05-01", text: "still thinking about that first photo 📸" },
    { char: "bear",    date: "2024-08-01", text: "*squish* almost there…" },
    { char: "maltese", date: "2025-08-01", text: "can you feel it? something's coming" },
  ],
};
