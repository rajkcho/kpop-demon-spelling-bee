const elements = {
  answerForm: document.getElementById("answer-form"),
  answerInput: document.getElementById("answer-input"),
  currentWord: document.getElementById("current-word"),
  comboScore: document.getElementById("combo-score"),
  scorePoints: document.getElementById("score-points"),
  wordProgress: document.getElementById("word-progress"),
  autoModeBtn: document.getElementById("auto-mode-btn"),
  resetBtn: document.getElementById("reset-btn"),
  musicToggle: document.getElementById("music-toggle"),
  sfxToggle: document.getElementById("sfx-toggle"),
  bonusStatus: document.getElementById("bonus-status"),
  playerNameInput: document.getElementById("player-name"),
  avatarPreview: document.getElementById("avatar-preview"),
  avatarIcon: document.querySelector("#avatar-preview .avatar-icon"),
  avatarName: document.querySelector("#avatar-preview .avatar-name"),
  hunterCard: document.getElementById("hunter-card"),
  hunterName: document.getElementById("hunter-name"),
  hunterAlignment: document.getElementById("hunter-alignment"),
  hunterAvatarIcon: document.querySelector("#hunter-card .hunter-avatar-icon"),
  hunterAvatarGlow: document.querySelector("#hunter-card .hunter-avatar-glow"),
};

const state = {
  letters: [],
  combo: 0,
  score: 0,
  wordQueue: [],
  loadedWords: [],
  currentWord: "",
  currentSentence: "",
  gameReady: false,
  gameActive: false,
  playerName: "",
  playerGender: "neutral",
  playerAvatar: null,
  correctWords: 0,
  presentedWords: 0,
  bonusWords: [],
  bonusActive: false,
  bonusCleared: 0,
  bonusCompleted: false,
  usedSentences: new Set(),
  currentSentencePromise: null,
  currentSentenceWord: "",
};

const libraryCache = new Map();

const genderNameSets = {
  female: new Set([
    "olivia", "emma", "amelia", "ava", "sophia", "isabella", "mia", "evelyn", "luna", "harper",
    "gianna", "nora", "ella", "aria", "scarlett", "violet", "sofia", "hazel", "penelope", "aurora",
    "chloe", "stella", "elinor", "leah", "sienna", "ariah", "freya", "riley", "nova", "adia",
  ]),
  male: new Set([
    "liam", "noah", "elijah", "mateo", "lucas", "asher", "oliver", "leo", "levi", "miles",
    "henry", "julian", "ezra", "kai", "caleb", "isaac", "owen", "jackson", "zayn", "asher",
    "mason", "asher", "beckett", "kian", "xavier", "ryder", "soren", "atlas", "nash", "arlo",
  ]),
};

const pronounMap = {
  female: { subject: "she", object: "her", possessive: "her", reflexive: "herself" },
  male: { subject: "he", object: "him", possessive: "his", reflexive: "himself" },
  neutral: { subject: "they", object: "them", possessive: "their", reflexive: "themselves" },
};

const pronounLabelMap = {
  female: "She/Her",
  male: "He/Him",
  neutral: "They/Them",
};

const avatarThemes = {
  female: [
    {
      icon: "🌟",
      gradient: "linear-gradient(135deg, rgba(255, 128, 210, 0.35), rgba(120, 180, 255, 0.35))",
      glow: "rgba(255, 128, 210, 0.65)",
      alignment: "Celestial Diva",
    },
    {
      icon: "🪽",
      gradient: "linear-gradient(135deg, rgba(255, 183, 107, 0.35), rgba(244, 114, 182, 0.35))",
      glow: "rgba(244, 114, 182, 0.65)",
      alignment: "Seraphic Songstress",
    },
    {
      icon: "🌸",
      gradient: "linear-gradient(135deg, rgba(255, 166, 255, 0.35), rgba(188, 139, 255, 0.35))",
      glow: "rgba(188, 139, 255, 0.65)",
      alignment: "Petalblade Virtuoso",
    },
  ],
  male: [
    {
      icon: "⚔️",
      gradient: "linear-gradient(135deg, rgba(69, 241, 255, 0.35), rgba(0, 178, 255, 0.35))",
      glow: "rgba(69, 241, 255, 0.65)",
      alignment: "Rhythm Vanguard",
    },
    {
      icon: "🐉",
      gradient: "linear-gradient(135deg, rgba(107, 207, 255, 0.35), rgba(90, 108, 255, 0.35))",
      glow: "rgba(107, 207, 255, 0.65)",
      alignment: "Dragonstep Captain",
    },
    {
      icon: "🔥",
      gradient: "linear-gradient(135deg, rgba(255, 99, 71, 0.35), rgba(255, 196, 0, 0.35))",
      glow: "rgba(255, 99, 71, 0.65)",
      alignment: "Inferno Frontliner",
    },
  ],
  neutral: [
    {
      icon: "🛡️",
      gradient: "linear-gradient(135deg, rgba(170, 140, 255, 0.35), rgba(69, 241, 255, 0.35))",
      glow: "rgba(170, 140, 255, 0.65)",
      alignment: "Harmonic Sentinel",
    },
    {
      icon: "🌙",
      gradient: "linear-gradient(135deg, rgba(160, 200, 255, 0.35), rgba(122, 120, 255, 0.35))",
      glow: "rgba(160, 200, 255, 0.65)",
      alignment: "Lunar Synthwalker",
    },
    {
      icon: "⚡️",
      gradient: "linear-gradient(135deg, rgba(255, 255, 255, 0.3), rgba(69, 241, 255, 0.35))",
      glow: "rgba(255, 255, 255, 0.6)",
      alignment: "Voltage Virtuoso",
    },
  ],
};

const sentenceTemplates = [
  "Please spell the word \"{word}.\"",
  "Your word is \"{word}.\"",
  "We need you to spell \"{word}.\"",
  "Kindly spell \"{word}.\"",
  "Spell the word \"{word}\" for us.",
  "Take your time and spell \"{word}.\"",
];

function normalizeName(rawName) {
  return (rawName || "").replace(/\s+/g, " ").trim();
}

function prettifyName(rawName) {
  const normalized = normalizeName(rawName);
  if (!normalized) return "";
  return normalized
    .split(" ")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(" ");
}

function guessGender(rawName) {
  const normalized = normalizeName(rawName);
  if (!normalized) return "neutral";
  const first = normalized.split(" ")[0].replace(/[^a-z]/gi, "").toLowerCase();
  if (!first) return "neutral";
  if (genderNameSets.female.has(first)) return "female";
  if (genderNameSets.male.has(first)) return "male";
  if (first.endsWith("a") || first.endsWith("ia") || first.endsWith("ie")) return "female";
  if (first.endsWith("o") || first.endsWith("son") || first.endsWith("an")) return "male";
  return "neutral";
}

function seededIndex(seedString, length) {
  if (!length) return 0;
  let hash = 0;
  const seed = seedString || "kpop";
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % length;
}

function buildAvatarProfile(rawName) {
  const displayName = prettifyName(rawName);
  const gender = guessGender(displayName);
  const themes = avatarThemes[gender] || avatarThemes.neutral;
  const theme = themes[seededIndex(displayName, themes.length)];
  return {
    displayName: displayName || "Unnamed Hunter",
    gender,
    icon: theme.icon,
    gradient: theme.gradient,
    glow: theme.glow,
    alignment: theme.alignment,
  };
}

function applyAvatarPreview(profile) {
  if (!elements.avatarPreview) return;
  if (profile) {
    elements.avatarPreview.style.background = profile.gradient;
    elements.avatarPreview.style.borderColor = profile.glow;
    if (elements.avatarIcon) {
      elements.avatarIcon.textContent = profile.icon;
    }
    if (elements.avatarName) {
      const pronounLabel = pronounLabelMap[profile.gender] || pronounLabelMap.neutral;
      elements.avatarName.textContent = `${profile.displayName} · ${pronounLabel} · ${profile.alignment}`;
    }
  } else {
    elements.avatarPreview.style.background = "rgba(8, 0, 20, 0.85)";
    elements.avatarPreview.style.borderColor = "rgba(69, 241, 255, 0.2)";
    if (elements.avatarIcon) {
      elements.avatarIcon.textContent = "⚔️";
    }
    if (elements.avatarName) {
      elements.avatarName.textContent = "Awaiting name...";
    }
  }
}

function applyAvatarToStage(profile) {
  if (!elements.hunterCard) return;
  if (!profile) {
    elements.hunterCard.style.background = "linear-gradient(135deg, rgba(69, 241, 255, 0.16), rgba(255, 61, 231, 0.12))";
    elements.hunterCard.style.borderColor = "rgba(69, 241, 255, 0.35)";
    if (elements.hunterAvatarIcon) elements.hunterAvatarIcon.textContent = "⚔️";
    if (elements.hunterAvatarGlow) elements.hunterAvatarGlow.style.background = "radial-gradient(circle, rgba(69, 241, 255, 0.4), transparent 65%)";
    if (elements.hunterName) elements.hunterName.textContent = "Unnamed Hunter";
    if (elements.hunterAlignment) elements.hunterAlignment.textContent = "Awaiting summoning…";
    return;
  }

  elements.hunterCard.style.background = profile.gradient;
  elements.hunterCard.style.borderColor = profile.glow;
  if (elements.hunterAvatarIcon) {
    elements.hunterAvatarIcon.textContent = profile.icon;
  }
  if (elements.hunterAvatarGlow) {
    elements.hunterAvatarGlow.style.background = `radial-gradient(circle, ${profile.glow}, transparent 65%)`;
  }
  if (elements.hunterName) {
    elements.hunterName.textContent = profile.displayName;
  }
  if (elements.hunterAlignment) {
    const pronounLabel = pronounLabelMap[profile.gender] || pronounLabelMap.neutral;
    elements.hunterAlignment.textContent = `${profile.alignment} · ${pronounLabel}`;
  }
}

function getPronouns() {
  return pronounMap[state.playerGender] || pronounMap.neutral;
}

function generateSentenceForWord(word) {
  if (!word) return "";
  const displayWord = word.toLowerCase();
  const templates = [...sentenceTemplates];
  let sentence = "";
  while (templates.length) {
    const index = Math.floor(Math.random() * templates.length);
    const template = templates.splice(index, 1)[0];
    const candidate = template.replace("{word}", displayWord);
    if (!state.usedSentences.has(candidate)) {
      sentence = candidate;
      break;
    }
  }
  if (!sentence) {
    sentence = `Please spell "${displayWord}".`;
  }
  state.usedSentences.add(sentence);
  return sentence;
}

async function fetchExampleSentence(word) {
  const endpoint = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  try {
    const response = await fetch(endpoint, { mode: "cors" });
    if (!response.ok) throw new Error(`Lookup failed with status ${response.status}`);
    const data = await response.json();
    const examples = [];
    (Array.isArray(data) ? data : []).forEach((entry) => {
      (entry.meanings || []).forEach((meaning) => {
        (meaning.definitions || []).forEach((definition) => {
          if (definition.example) {
            examples.push(definition.example);
          }
        });
      });
    });
    const normalizedWord = word.toLowerCase();
    const example = examples.find((sentence) =>
      sentence && sentence.toLowerCase().includes(normalizedWord),
    ) || examples[0];
    if (!example) {
      return null;
    }
    let cleaned = example.trim();
    if (!cleaned.endsWith(".") && !cleaned.endsWith("!") && !cleaned.endsWith("?")) {
      cleaned = `${cleaned}.`;
    }
    return cleaned;
  } catch (error) {
    console.warn("Example lookup failed:", error);
    return null;
  }
}

function loadSentenceForWord(word) {
  if (!word) return Promise.resolve();
  const normalized = word.toLowerCase();
  if (state.currentSentencePromise && state.currentSentenceWord === normalized) {
    return state.currentSentencePromise;
  }

  state.currentSentenceWord = normalized;
  const task = fetchExampleSentence(normalized)
    .then((sentence) => {
      if (state.currentSentenceWord !== normalized) {
        return;
      }
      let resolved = sentence;
      if (!resolved || state.usedSentences.has(resolved)) {
        resolved = generateSentenceForWord(normalized);
      } else {
        state.usedSentences.add(resolved);
      }
      state.currentSentence = resolved;
      broadcastCurrentWord();
    })
    .catch((error) => {
      console.warn("Sentence load failed:", error);
      if (state.currentSentenceWord !== normalized) {
        return;
      }
      state.currentSentence = generateSentenceForWord(normalized);
      broadcastCurrentWord();
    })
    .finally(() => {
      state.currentSentencePromise = null;
    });

  state.currentSentencePromise = task;
  return task;
}

function setBonusStatus(message) {
  if (elements.bonusStatus) {
    elements.bonusStatus.textContent = message;
  }
}

function generateBonusWords() {
  if (!state.loadedWords.length) return [];
  const uniqueWords = Array.from(new Set(state.loadedWords));
  if (uniqueWords.length <= 2) {
    const base = [...uniqueWords];
    while (base.length < 2 && uniqueWords.length) {
      base.push(uniqueWords[0]);
    }
    return base.slice(0, 2);
  }

  const lengths = uniqueWords.map((word) => word.length).sort((a, b) => a - b);
  const median = lengths[Math.floor(lengths.length / 2)] || lengths[0];
  const filtered = uniqueWords.filter((word) => Math.abs(word.length - median) <= 1);
  const pool = filtered.length >= 2 ? filtered : uniqueWords;
  const picks = new Set();
  let attempts = 0;

  while (picks.size < 2 && attempts < pool.length * 3) {
    const choice = pool[Math.floor(Math.random() * pool.length)];
    picks.add(choice);
    attempts += 1;
  }

  if (picks.size < 2) {
    uniqueWords.forEach((word) => picks.add(word));
  }

  const result = Array.from(picks).slice(0, 2);
  while (result.length < 2 && uniqueWords.length) {
    result.push(uniqueWords[Math.floor(Math.random() * uniqueWords.length)]);
  }
  return result.slice(0, 2);
}

function completeBonusStage() {
  state.bonusActive = false;
  state.bonusCompleted = true;
  state.wordQueue = [];
  setBonusStatus("Bonus stage cleared! Demon defeated!");
  triggerDemonSlayAnimation(() => {
    finishBattle();
  });
}

function triggerDemonSlayAnimation(onComplete) {
  const existing = document.querySelector(".demon-battle");
  if (existing) {
    existing.remove();
  }

  const profile = state.playerAvatar || buildAvatarProfile(state.playerName || "Hunter");
  const battle = document.createElement("div");
  battle.className = "demon-battle";

  const stage = document.createElement("div");
  stage.className = "battle-stage";

  const hunter = document.createElement("div");
  hunter.className = "hunter";
  hunter.textContent = profile.icon || "⚔️";
  hunter.dataset.name = profile.displayName || "Hunter";

  const demon = document.createElement("div");
  demon.className = "demon";
  demon.textContent = "👹";

  const flash = document.createElement("div");
  flash.className = "battle-flash";

  const caption = document.createElement("div");
  caption.className = "battle-caption";
  caption.textContent = "Demon down! The fandom is safe.";

  stage.append(hunter, demon, flash, caption);
  battle.appendChild(stage);
  document.body.appendChild(battle);

  setTimeout(() => {
    battle.remove();
    if (typeof onComplete === "function") {
      onComplete();
    }
  }, 1800);
}

function showAwesomeBanner() {
  const existing = document.querySelector(".awesome-banner");
  if (existing) {
    existing.remove();
  }
  const banner = document.createElement("div");
  banner.className = "awesome-banner";
  const text = document.createElement("div");
  text.className = "awesome-text";
  text.textContent = "Awesome!";
  banner.appendChild(text);
  document.body.appendChild(banner);
  setTimeout(() => {
    banner.remove();
  }, 1450);
}

const speechEngine = {
  voice: null,
  voiceReady: false,
  awaitingResolvers: [],

  init() {
    if (!("speechSynthesis" in window)) return;
    const handleVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) {
        return;
      }
      this.voice = this.selectVoice(voices);
      this.voiceReady = true;
      this.awaitingResolvers.forEach((resolve) => resolve());
      this.awaitingResolvers = [];
    };

    const available = window.speechSynthesis.getVoices();
    if (available.length) {
      handleVoices();
    } else {
      window.speechSynthesis.addEventListener("voiceschanged", handleVoices, { once: true });
    }
  },

  ensureReady() {
    if (this.voiceReady || !("speechSynthesis" in window)) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.awaitingResolvers.push(resolve);
    });
  },

  selectVoice(voices) {
    if (!voices || !voices.length) return null;
    const englishVoices = voices.filter((voice) => /^en(-|_)/i.test(voice.lang));
    const northAmerican = englishVoices.filter((voice) => /en[-_]US/i.test(voice.lang));
    const actorNames = [
      "aria", "jenny", "guy", "brandon", "ava", "sara", "samantha", "allison", "karen",
      "michelle", "michael", "joey", "beth", "claire", "john",
    ];
    const preferred = northAmerican.find((voice) =>
      actorNames.some((name) => voice.name.toLowerCase().includes(name))
    ) || northAmerican.find((voice) =>
      /Natural|WaveNet|Neural|US|Google\sUS\sEnglish|Microsoft|Apple/i.test(voice.name),
    );
    return preferred || northAmerican[0] || englishVoices[0] || voices[0];
  },

  speak(word, sentence) {
    if (!("speechSynthesis" in window) || !word) return;
    const speakNow = () => {
      const utterances = [];
      const wordUtter = new SpeechSynthesisUtterance(word);
      wordUtter.rate = 0.88;
      wordUtter.pitch = 1.08;
      wordUtter.lang = "en-US";
      if (this.voice) wordUtter.voice = this.voice;
      utterances.push(wordUtter);

      if (sentence) {
        const sentenceUtter = new SpeechSynthesisUtterance(sentence);
        sentenceUtter.rate = 0.9;
        sentenceUtter.pitch = 1.05;
        sentenceUtter.lang = "en-US";
        if (this.voice) sentenceUtter.voice = this.voice;
        utterances.push(sentenceUtter);
      }

      const repeatUtter = new SpeechSynthesisUtterance(word);
      repeatUtter.rate = 0.78;
      repeatUtter.pitch = 1;
      repeatUtter.lang = "en-US";
      if (this.voice) repeatUtter.voice = this.voice;
      utterances.push(repeatUtter);

      window.speechSynthesis.cancel();
      utterances.forEach((utterance) => window.speechSynthesis.speak(utterance));
    };

    if (!this.voiceReady) {
      this.ensureReady().then(() => speakNow());
      return;
    }
    speakNow();
  },
};

speechEngine.init();

function injectOverlayStyles() {
  if (document.getElementById("kpop-overlay-styles")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "kpop-overlay-styles";
  style.textContent = `
    #start-overlay {
      position: fixed;
      inset: 0;
      background: radial-gradient(circle at top, rgba(26, 9, 46, 0.96), rgba(5, 2, 12, 0.96));
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      color: #f6f0ff;
      padding: 2.5rem 1.5rem;
      transition: opacity 260ms ease, transform 360ms ease;
    }

    #start-overlay.hidden {
      pointer-events: none;
      opacity: 0;
      transform: scale(1.02);
    }

    #start-overlay .overlay-panel {
      max-width: 640px;
      width: 100%;
      text-align: center;
      background: linear-gradient(145deg, rgba(30, 9, 54, 0.92), rgba(14, 4, 28, 0.94));
      border: 1px solid rgba(208, 129, 255, 0.42);
      border-radius: 24px;
      padding: 2rem;
      box-shadow: 0 40px 90px rgba(85, 0, 170, 0.35);
      position: relative;
      overflow: hidden;
    }

    #start-overlay .overlay-panel::before,
    #start-overlay .overlay-panel::after {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(circle at 40% 20%, rgba(255, 83, 203, 0.18), transparent 55%),
                  radial-gradient(circle at 70% 75%, rgba(83, 176, 255, 0.16), transparent 55%);
      mix-blend-mode: screen;
    }

    #start-overlay .overlay-title {
      font-size: clamp(1.8rem, 2.4vw, 2.4rem);
      letter-spacing: 0.12em;
      margin-bottom: 0.5rem;
      text-transform: uppercase;
      font-weight: 700;
    }

    #start-overlay .overlay-subtitle {
      font-size: 1rem;
      margin-bottom: 1.6rem;
      opacity: 0.84;
      line-height: 1.5;
    }

    #start-overlay .player-setup {
      text-align: left;
      display: grid;
      gap: 0.75rem;
      margin-bottom: 1.25rem;
    }

    #start-overlay .upload-label {
      display: block;
      margin-bottom: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    #start-overlay .text-input {
      width: 100%;
      padding: 0.7rem 0.95rem;
      border-radius: 0.85rem;
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: rgba(13, 7, 24, 0.82);
      color: inherit;
      font-size: 1rem;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    #start-overlay .text-input:focus {
      outline: none;
      border-color: rgba(69, 241, 255, 0.8);
      box-shadow: 0 0 0 2px rgba(69, 241, 255, 0.35);
    }

    #start-overlay .file-input {
      width: 100%;
      margin: 0 auto 1.1rem;
      border-radius: 14px;
      padding: 0.85rem 1rem;
      background: rgba(13, 7, 24, 0.82);
      border: 1px dashed rgba(208, 129, 255, 0.6);
      color: inherit;
      cursor: pointer;
    }

    #start-overlay .file-input::-webkit-file-upload-button {
      color: #130321;
      font-weight: 600;
      background: rgba(255, 210, 255, 0.8);
      border: none;
      border-radius: 12px;
      margin-right: 0.75rem;
      padding: 0.55rem 0.9rem;
      cursor: pointer;
    }

    #start-overlay .file-status {
      font-size: 0.95rem;
      min-height: 1.4rem;
      margin-bottom: 1rem;
      color: rgba(229, 215, 255, 0.88);
    }

    #start-overlay .file-status[data-variant="success"] {
      color: #90ffd8;
    }

    #start-overlay .file-status[data-variant="error"] {
      color: #ff92b6;
    }

    #start-overlay .overlay-actions {
      display: flex;
      flex-direction: column;
      gap: 0.8rem;
      margin-top: 1.1rem;
    }

    #start-overlay button.primary {
      font-size: 1.05rem;
      padding: 0.85rem;
    }

    #start-overlay .tip {
      font-size: 0.85rem;
      opacity: 0.75;
    }

    #start-overlay .avatar-preview {
      position: relative;
      display: grid;
      grid-template-columns: auto 1fr;
      align-items: center;
      gap: 1rem;
      padding: 0.85rem 1rem;
      border-radius: 1rem;
      background: rgba(8, 0, 20, 0.85);
      border: 1px solid rgba(69, 241, 255, 0.2);
    }

    #start-overlay .avatar-icon {
      position: relative;
      font-size: 1.8rem;
      z-index: 1;
    }

    #start-overlay .avatar-name {
      font-size: 0.95rem;
      opacity: 0.8;
    }

    .letter-card.concealed .letter {
      color: rgba(255, 255, 255, 0.25);
    }

  `;
  document.head.appendChild(style);
}

function loadRemoteLibrary(key, url, globalName) {
  if (libraryCache.has(key)) {
    return libraryCache.get(key);
  }

  const promise = new Promise((resolve, reject) => {
    if (globalName && window[globalName]) {
      resolve(window[globalName]);
      return;
    }

    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      if (!globalName) {
        resolve();
      } else if (window[globalName]) {
        resolve(window[globalName]);
      } else {
        reject(new Error(`Library ${globalName} failed to load.`));
      }
    };
    script.onerror = () => reject(new Error(`Unable to load ${url}`));
    document.head.appendChild(script);
  });

  libraryCache.set(key, promise);
  return promise;
}

async function ensurePdfJs() {
  const pdfjsLib = await loadRemoteLibrary(
    "pdfjs",
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.10.111/pdf.min.js",
    "pdfjsLib",
  );
  if (pdfjsLib?.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.10.111/pdf.worker.min.js";
    pdfjsLib.workerSrc = pdfjsLib.GlobalWorkerOptions.workerSrc;
  }
  return pdfjsLib;
}

async function ensureTesseract() {
  const Tesseract = await loadRemoteLibrary(
    "tesseract",
    "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js",
    "Tesseract",
  );
  return Tesseract;
}

async function extractPdfText(file) {
  const pdfjsLib = await ensurePdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data, useWorker: false }).promise;
  let combined = "";

  for (let pageIndex = 1; pageIndex <= pdf.numPages; pageIndex += 1) {
    const page = await pdf.getPage(pageIndex);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => (typeof item.str === "string" ? item.str : ""))
      .filter(Boolean);
    combined += `${strings.join(" ")}\n`;
  }

  return combined;
}

async function extractImageText(file, onProgress) {
  const Tesseract = await ensureTesseract();
  const imageUrl = URL.createObjectURL(file);
  try {
    const result = await Tesseract.recognize(imageUrl, "eng", {
      logger: (message) => {
        if (typeof onProgress === "function" && message?.status === "recognizing text") {
          onProgress(Math.round((message.progress || 0) * 100));
        }
      },
    });
    return result.data.text || "";
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function extractTextFromFile(file, onProgress) {
  if (!file) {
    return "";
  }

  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return extractPdfText(file);
  }

  if (file.type.startsWith("image/")) {
    return extractImageText(file, onProgress);
  }

  throw new Error("Supported formats: PDF or image files only.");
}

function sanitizeExtractedWords(text) {
  if (!text) {
    return [];
  }

  const raw = text
    .replace(/[^a-zA-Z0-9\s'-]/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 1 && /[a-zA-Z]/.test(word));

  const unique = Array.from(new Set(raw.map((word) => word.toLowerCase())));
  return unique.map((word) => word.toLowerCase());
}

function shuffleWords(words) {
  const pool = [...words];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

function updateOverlayStatus(message, variant = "info") {
  if (!elements.overlayStatus) {
    const overlay = elements.overlay || document.getElementById("start-overlay");
    if (overlay) {
      elements.overlayStatus = overlay.querySelector(".file-status");
    }
  }
  if (!elements.overlayStatus) return;
  elements.overlayStatus.textContent = message;
  elements.overlayStatus.dataset.variant = variant;
}

function setStartButtonState(enabled) {
  if (!elements.startButton) {
    const overlay = elements.overlay || document.getElementById("start-overlay");
    if (overlay) {
      elements.startButton = overlay.querySelector("#begin-battle");
    }
  }
  if (!elements.startButton) return;
  const allow = enabled && Boolean(state.playerName);
  elements.startButton.disabled = !allow;
  elements.startButton.classList.toggle("primary", allow);
  elements.startButton.classList.toggle("secondary", !allow);
}

async function processSelectedFiles(fileList) {
  if (!fileList || !fileList.length) {
    return;
  }

  updateOverlayStatus("Summoning lyrics from your grimoire…");
  setStartButtonState(false);
  state.gameReady = false;

  try {
    let combined = "";
    for (const file of fileList) {
      updateOverlayStatus(`Decoding ${file.name}…`, "info");
      // eslint-disable-next-line no-await-in-loop
      const text = await extractTextFromFile(file, (progress) => {
        updateOverlayStatus(`Decoding demon glyphs… ${progress}%`);
      });
      combined += `\n${text}`;
    }

    const words = sanitizeExtractedWords(combined);
    if (!words.length) {
      updateOverlayStatus(
        "No spell-worthy words detected. Make sure the PDF has selectable text or use a clear image.",
        "error",
      );
      return;
    }

    state.loadedWords = words;
    state.wordQueue = shuffleWords(words);
    state.gameReady = true;
    state.combo = 0;
    state.score = 0;
    state.correctWords = 0;
    state.presentedWords = 0;
    state.bonusWords = [];
    state.bonusActive = false;
    state.bonusCleared = 0;
    state.bonusCompleted = false;
    updateScores({ resetCombo: true });
    updateScores();
    setBonusStatus("Clear the setlist to unlock bonus foes.");
    const chantCount = words.length;
    if (!state.playerName) {
      updateOverlayStatus(
        `Summoned ${chantCount} battle chants. Claim your battle name to enter the arena.`,
        "success",
      );
      setStartButtonState(false);
      if (elements.startButton) {
        elements.startButton.textContent = "Enter the Arena";
      }
      return;
    }

    updateOverlayStatus(`Summoned ${chantCount} battle chants. Launching the arena…`, "success");
    setStartButtonState(true);
    if (elements.startButton) {
      elements.startButton.textContent = "Enter the Arena";
    }
    setTimeout(() => {
      hideStartOverlay();
      startBattle();
    }, 380);
  } catch (error) {
    console.error(error);
    let msg = error.message || "Something disrupted the ritual.";
    if (/Unable to load/i.test(msg)) {
      msg = "Could not load the word-decoder libraries. Check your internet connection or run the app from a local server.";
    }
    updateOverlayStatus(msg, "error");
  }
}

function hideStartOverlay() {
  if (!elements.overlay) return;
  elements.overlay.classList.add("hidden");
}

function showStartOverlay() {
  if (!elements.overlay) return;
  elements.overlay.classList.remove("hidden");
  if (elements.startButton) {
    elements.startButton.textContent = state.gameActive ? "Resume Hunt" : "Enter the Arena";
  }
  setStartButtonState(state.gameReady);
  if (!state.gameReady) {
    updateOverlayStatus("Awaiting your summoning scroll… (PDF or image)");
  } else if (!state.playerName) {
    updateOverlayStatus("Setlist ready. Claim your battle name to enter!", "success");
  } else {
    updateOverlayStatus("Ready to rejoin the hunt!", "success");
  }
  if (state.playerAvatar) {
    applyAvatarPreview(state.playerAvatar);
  }
}

function setupStartOverlay() {
  injectOverlayStyles();
  let overlay = document.getElementById("start-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "start-overlay";
    overlay.innerHTML = `
      <div class="overlay-panel">
        <h2 class="overlay-title">K·POP Demon Hunters</h2>
        <p class="overlay-subtitle">
          Drop a PDF or image packed with vocabulary. We’ll extract every word and launch the hunt automatically.
        </p>
        <div class="player-setup">
          <label class="upload-label" for="player-name">Battle name</label>
          <input id="player-name" class="text-input" type="text" maxlength="24" placeholder="e.g. Nova Slayer" autocomplete="off">
          <div class="avatar-preview" id="avatar-preview" aria-live="polite">
            <div class="avatar-glow"></div>
            <span class="avatar-icon" aria-hidden="true">⚔️</span>
            <span class="avatar-name">Awaiting name...</span>
          </div>
        </div>
        <label class="upload-label" for="word-upload">Summon your setlist</label>
        <input id="word-upload" class="file-input" type="file" accept=".pdf,image/*" multiple>
        <div class="file-status" data-variant="info">Awaiting your summoning scroll… (PDF or image)</div>
        <div class="overlay-actions">
          <button id="begin-battle" class="btn secondary" type="button" disabled>Enter the Arena</button>
          <p class="tip">
            Tip: Clear, high-contrast images or text-heavy PDFs work best. We'll shuffle the words into demon duet challenges.
          </p>
        </div>
      </div>
    `;
    document.body.insertAdjacentElement("afterbegin", overlay);
  }

  elements.overlay = overlay;
  elements.overlayStatus = overlay.querySelector(".file-status");
  elements.startButton = overlay.querySelector("#begin-battle");
  elements.uploadInput = overlay.querySelector("#word-upload");
  elements.playerNameInput = overlay.querySelector("#player-name");
  elements.avatarPreview = overlay.querySelector("#avatar-preview");
  elements.avatarIcon = overlay.querySelector("#avatar-preview .avatar-icon");
  elements.avatarName = overlay.querySelector("#avatar-preview .avatar-name");
  applyAvatarPreview(state.playerAvatar);

  elements.uploadInput.addEventListener("change", (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length) {
      processSelectedFiles(files);
    }
    event.target.value = "";
  });

  elements.startButton.addEventListener("click", () => {
    if (!state.gameReady) {
      updateOverlayStatus("Upload a spell scroll first!", "error");
      return;
    }
    if (!state.playerName) {
      updateOverlayStatus("Name yourself before entering the arena!", "error");
      if (elements.playerNameInput) {
        elements.playerNameInput.focus();
      }
      return;
    }
    hideStartOverlay();
    startBattle();
  });
}

function startBattle() {
  if (!state.playerName) {
    updateOverlayStatus("Name yourself before entering the arena!", "error");
    showStartOverlay();
    if (elements.playerNameInput) {
      elements.playerNameInput.focus();
    }
    return;
  }
  if (!state.loadedWords.length) {
    updateOverlayStatus("We need a fresh setlist to begin!", "error");
    showStartOverlay();
    return;
  }

  if (!state.playerAvatar) {
    state.playerAvatar = buildAvatarProfile(state.playerName);
    applyAvatarPreview(state.playerAvatar);
  }
  applyAvatarToStage(state.playerAvatar);

  state.wordQueue = shuffleWords(state.loadedWords);
  state.combo = 0;
  state.score = 0;
  state.correctWords = 0;
  state.presentedWords = 0;
  state.bonusWords = [];
  state.bonusActive = false;
  state.bonusCleared = 0;
  state.bonusCompleted = false;
  state.usedSentences = new Set();
  state.currentSentencePromise = null;
  state.currentSentenceWord = "";
  updateScores({ resetCombo: true });
  updateScores();
  setBonusStatus("Clear the setlist to unlock bonus foes.");

  state.gameActive = true;
  const answerField = elements.answerInput;
  if (answerField) {
    answerField.value = "";
    answerField.placeholder = "Type the chant exactly as you hear it";
    answerField.disabled = false;
  }
  if (elements.autoModeBtn) {
    elements.autoModeBtn.disabled = false;
  }
  prepareNextWord();
}

function prepareNextWord() {
  if (!state.wordQueue.length) {
    if (!state.bonusActive && !state.bonusCompleted) {
      const bonusSet = generateBonusWords();
      if (bonusSet.length) {
        state.bonusWords = bonusSet;
        state.wordQueue = [...bonusSet];
        state.bonusActive = true;
        state.bonusCleared = 0;
        setBonusStatus("Bonus round! Two demon duets await.");
      } else {
        finishBattle();
        return;
      }
    } else if (state.bonusActive && state.bonusCleared >= state.bonusWords.length) {
      completeBonusStage();
      return;
    } else {
      finishBattle();
      return;
    }
  }

  if (!state.wordQueue.length) {
    finishBattle();
    return;
  }

  state.currentWord = state.wordQueue.shift();
  renderWord(state.currentWord, { reveal: false });
  state.currentSentence = "";
  state.currentSentenceWord = "";
  updateScores({ presentedDelta: 1 });
  loadSentenceForWord(state.currentWord);
  if (elements.answerInput) {
    elements.answerInput.disabled = false;
  }
  audioEngine.unlockContext();
  if (elements.autoModeBtn) {
    elements.autoModeBtn.disabled = false;
  }
  updateOverlayStatus(state.bonusActive ? "Bonus duel underway!" : "Battle underway!");
}

function finishBattle() {
  state.gameActive = false;
  state.currentWord = "";
  state.wordQueue = [];
  state.currentSentence = "";
  state.currentSentenceWord = "";
  state.currentSentencePromise = null;
  clearCurrentWord("Upload a demon setlist to begin the hunt.");
  if (elements.answerInput) {
    elements.answerInput.placeholder = "Upload a new setlist to continue";
    elements.answerInput.disabled = true;
  }
  if (elements.autoModeBtn) {
    elements.autoModeBtn.disabled = true;
  }
  setBonusStatus(state.bonusCompleted
    ? "Bonus stage cleared! Upload a new setlist to continue."
    : "Setlist complete! Upload a new setlist to continue.");
  revealTooltip("Flawless victory! Upload again for a new hunt.", elements.answerForm || elements.autoModeBtn);
  showStartOverlay();
  elements.startButton.textContent = "Replay the Hunt";
  updateOverlayStatus("Select a new setlist or replay the hunt!", "success");
  setStartButtonState(state.gameReady);
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.backingTimer = null;
    this.sequenceIndex = 0;
    this.progression = [
      [0, 7, 12],
      [2, 9, 14],
      [-1, 7, 11],
      [4, 11, 16],
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  async unlockContext() {
    if (!this.ctx) {
      this.ensureContext();
    }
    if (this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch (err) {
        console.warn("Audio resume blocked:", err);
      }
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopBackingTrack();
    } else if (state.gameActive) {
      this.startBackingTrack();
    }
  }

  playLetterTone(char, intensity = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    const letter = char.toLowerCase();
    if (!/[a-z0-9]/.test(letter)) return;

    this.unlockContext();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const base = letter.charCodeAt(0) - 97;
    const frequency = base >= 0
      ? 220 * Math.pow(2, (base % 12) / 12)
      : 440;

    osc.frequency.value = frequency;
    osc.type = "triangle";
    gain.gain.value = 0;

    osc.connect(gain);
    gain.connect(this.masterGain);

    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.18 * intensity, now + 0.02);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.35);

    osc.start(now);
    osc.stop(now + 0.38);
  }

  playPercussiveHit() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    this.unlockContext();

    const bufferSize = ctx.sampleRate * 0.12;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      const decay = 1 - i / bufferSize;
      data[i] = (Math.random() * 2 - 1) * decay * 0.6;
    }

    const noise = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 6;

    const gain = ctx.createGain();
    gain.gain.value = 0.22;

    noise.buffer = buffer;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start();
  }

  startBackingTrack() {
    if (!this.musicEnabled || this.backingTimer) return;
    this.ensureContext();
    this.unlockContext();
    let beat = 0;

    this.backingTimer = setInterval(() => {
      if (!this.musicEnabled) return;
      const chord = this.progression[this.sequenceIndex % this.progression.length];
      this.sequenceIndex += 1;
      chord.forEach((interval, idx) => {
        const intensity = idx === 0 ? 0.4 : 0.22;
        this.playTone(130.81 * Math.pow(2, interval / 12), intensity, 0.55);
      });

      if (beat % 2 === 0) {
        this.playPercussiveHit();
      }

      beat += 1;
    }, 620);
  }

  stopBackingTrack() {
    if (this.backingTimer) {
      clearInterval(this.backingTimer);
      this.backingTimer = null;
    }
  }

  playTone(frequency, level = 0.25, duration = 0.5) {
    const ctx = this.ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.value = frequency;
    gain.gain.value = 0;

    osc.connect(gain);
    gain.connect(this.masterGain);

    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }
}

const audioEngine = new AudioEngine();

function clearCurrentWord(message) {
  elements.currentWord.innerHTML = "";
  const placeholder = document.createElement("p");
  placeholder.className = "placeholder";
  placeholder.textContent = message
    || (state.gameActive
      ? "The stage fog swirls as the next chant readies…"
      : "Upload a demon setlist to begin the hunt.");
  elements.currentWord.appendChild(placeholder);
  state.letters = [];
  state.currentSentence = "";
}

function createLetterCard(char, index, { reveal = false } = {}) {
  const template = document.getElementById("letter-template");
  const clone = template.content.firstElementChild.cloneNode(true);
  const letterSpan = clone.querySelector(".letter");
  const isSpace = char === " " || char === "\u00a0";
  const displayChar = isSpace ? "✶" : char.toUpperCase();
  const placeholderChar = "✹";

  clone.dataset.index = index;
  clone.dataset.char = char;
  clone.dataset.revealed = reveal ? "true" : "false";

  if (isSpace) {
    clone.classList.add("space");
    letterSpan.textContent = displayChar;
    clone.setAttribute("aria-label", "dramatic pause");
    clone.tabIndex = -1;
  } else {
    letterSpan.textContent = reveal ? displayChar : placeholderChar;
    if (reveal) {
      clone.setAttribute("aria-label", `Glyph ${displayChar}`);
      clone.tabIndex = 0;
      clone.addEventListener("click", () => energizeLetter(clone, true));
      clone.addEventListener("keydown", (event) => {
        if (event.code === "Enter" || event.code === "Space") {
          event.preventDefault();
          energizeLetter(clone, true);
        }
      });
    } else {
      clone.classList.add("concealed");
      clone.setAttribute("aria-label", "Concealed glyph");
      clone.tabIndex = -1;
    }
  }

  return clone;
}

function renderWord(word, { reveal = true } = {}) {
  if (!word) {
    clearCurrentWord();
    return;
  }

  elements.currentWord.innerHTML = "";
  const fragment = document.createDocumentFragment();
  const letters = [];

  [...word].forEach((char, index) => {
    const letterNode = createLetterCard(char, index, { reveal });
    fragment.appendChild(letterNode);
    if (!letterNode.classList.contains("space")) {
      letters.push(letterNode);
    }
  });

  if (!letters.length) {
    clearCurrentWord();
    return;
  }

  state.letters = letters;
  elements.currentWord.appendChild(fragment);
  if (reveal) {
    spawnSigilBackdrop(word);
  }
}

function revealCurrentWord() {
  if (!state.letters.length) return;

  state.letters.forEach((letterEl) => {
    if (!letterEl || letterEl.classList.contains("space")) return;
    const char = letterEl.dataset.char || "";
    const letterSpan = letterEl.querySelector(".letter");
    if (letterSpan) {
      letterSpan.textContent = char.toUpperCase();
    }
    letterEl.dataset.revealed = "true";
    letterEl.classList.remove("concealed");
    letterEl.setAttribute("aria-label", `Glyph ${char.toUpperCase()}`);
    letterEl.tabIndex = 0;
    if (!letterEl.dataset.boundClick) {
      letterEl.dataset.boundClick = "true";
      letterEl.addEventListener("click", () => energizeLetter(letterEl, true));
      letterEl.addEventListener("keydown", (event) => {
        if (event.code === "Enter" || event.code === "Space") {
          event.preventDefault();
          energizeLetter(letterEl, true);
        }
      });
    }
  });
  if (state.currentWord) {
    spawnSigilBackdrop(state.currentWord);
  }
}

function broadcastCurrentWord() {
  if (!state.currentWord) return;
  if (!state.currentSentence) {
    state.currentSentence = generateSentenceForWord(state.currentWord);
  }
  speechEngine.speak(state.currentWord, state.currentSentence);
}

function energizeLetter(letterEl, fromUser = false) {
  if (!letterEl || letterEl.classList.contains("space")) return;

  letterEl.classList.add("active");
  setTimeout(() => letterEl.classList.remove("active"), 220);

  const char = letterEl.dataset.char || "";
  audioEngine.playLetterTone(char, fromUser ? 1.2 : 0.9);
  spawnRune(letterEl);
}

function spawnRune(letterEl) {
  const rune = document.createElement("span");
  rune.className = "sigil-rune";
  rune.textContent = randomRune();

  const rect = letterEl.getBoundingClientRect();
  const containerRect = elements.currentWord.getBoundingClientRect();
  rune.style.left = `${rect.left - containerRect.left + rect.width / 2}px`;
  rune.style.top = `${rect.top - containerRect.top}px`;

  elements.currentWord.appendChild(rune);

  requestAnimationFrame(() => {
    rune.style.transform = "translate(-50%, -120%) scale(1)";
    rune.style.opacity = "0";
  });

  setTimeout(() => rune.remove(), 700);
}

function randomRune() {
  const runes = ["✦", "⚔", "♬", "✧", "☽", "✪"];
  return runes[Math.floor(Math.random() * runes.length)];
}

function spawnSigilBackdrop(word) {
  const sigil = document.createElement("div");
  sigil.className = "sigil-backdrop";
  sigil.textContent = word.toUpperCase();
  elements.currentWord.appendChild(sigil);
  requestAnimationFrame(() => {
    sigil.style.opacity = "0.04";
    sigil.style.transform = "scale(1.05)";
  });
  setTimeout(() => sigil.remove(), 1500);
}

function updateScores({
  comboDelta = 0,
  resetCombo = false,
  scoreDelta = 0,
  correctDelta = 0,
  presentedDelta = 0,
} = {}) {
  if (resetCombo) {
    state.combo = 0;
  } else {
    state.combo = Math.max(0, state.combo + comboDelta);
  }

  if (scoreDelta) {
    state.score = Math.max(0, state.score + scoreDelta);
  }

  if (correctDelta) {
    state.correctWords = Math.max(0, state.correctWords + correctDelta);
  }

  if (presentedDelta) {
    state.presentedWords = Math.max(0, state.presentedWords + presentedDelta);
  }

  if (elements.comboScore) {
    elements.comboScore.textContent = `${Math.max(state.combo, 0)}×`;
  }
  if (elements.scorePoints) {
    elements.scorePoints.textContent = state.score.toLocaleString("en-US");
  }
  if (elements.wordProgress) {
    const total = Math.max(state.presentedWords, state.correctWords);
    elements.wordProgress.textContent = `${state.correctWords.toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`;
  }
}

function revealTooltip(message, anchor) {
  const note = document.createElement("div");
  note.className = "tooltip";
  note.textContent = message;
  document.body.appendChild(note);

  const rect = anchor.getBoundingClientRect();
  note.style.left = `${rect.left + rect.width / 2}px`;
  note.style.top = `${rect.top - 12}px`;

  requestAnimationFrame(() => {
    note.style.transform = "translate(-50%, -100%) scale(1)";
    note.style.opacity = "1";
  });

  setTimeout(() => {
    note.style.opacity = "0";
    setTimeout(() => note.remove(), 200);
  }, 1400);
}

function resetArena() {
  audioEngine.stopBackingTrack();

  state.combo = 0;
  state.score = 0;
  state.correctWords = 0;
  state.presentedWords = 0;
  state.bonusWords = [];
  state.bonusActive = false;
  state.bonusCleared = 0;
  state.bonusCompleted = false;
  state.currentSentence = "";
  state.usedSentences = new Set();
  state.currentSentencePromise = null;
  state.currentSentenceWord = "";
  updateScores({ resetCombo: true });
  updateScores();

  if (elements.answerInput) {
    elements.answerInput.value = "";
    elements.answerInput.disabled = !state.loadedWords.length;
  }
  if (elements.autoModeBtn) {
    elements.autoModeBtn.disabled = !state.loadedWords.length;
  }
  setBonusStatus(state.loadedWords.length
    ? "Setlist reset. Ready when you are!"
    : "Upload a new setlist to restart the hunt.");

  if (state.loadedWords.length) {
    state.wordQueue = shuffleWords(state.loadedWords);
    state.gameActive = true;
    prepareNextWord();
  } else {
    state.gameActive = false;
    clearCurrentWord();
    showStartOverlay();
    updateOverlayStatus("Upload a new setlist to restart the hunt.", "info");
  }
}

function handlePlayerNameInput(event) {
  const rawName = event.target.value;
  const normalized = normalizeName(rawName);
  if (!normalized) {
    state.playerName = "";
    state.playerGender = "neutral";
    state.playerAvatar = null;
    applyAvatarPreview(null);
    applyAvatarToStage(null);
    setStartButtonState(false);
    if (state.gameReady) {
      updateOverlayStatus("Setlist ready. Enter your battle name to continue!", "success");
    } else {
      updateOverlayStatus("Awaiting your summoning scroll… (PDF or image)", "info");
    }
    return;
  }

  const profile = buildAvatarProfile(normalized);
  state.playerName = profile.displayName;
  state.playerGender = profile.gender;
  state.playerAvatar = profile;
  applyAvatarPreview(profile);
  applyAvatarToStage(profile);
  if (state.gameReady) {
    updateOverlayStatus(`Setlist ready. Step in when you’re ready, ${profile.displayName}!`, "success");
    setStartButtonState(true);
    const overlayVisible = elements.overlay && !elements.overlay.classList.contains("hidden");
    if (!state.gameActive && overlayVisible) {
      setTimeout(() => {
        hideStartOverlay();
        startBattle();
      }, 380);
    }
  } else {
    setStartButtonState(false);
  }
}

function handleAnswerSubmit(event) {
  event.preventDefault();
  if (!elements.answerInput) return;
  const guess = elements.answerInput.value.trim();

  if (!state.gameActive || !state.currentWord) {
    revealTooltip("Summon a demon setlist to start the battle!", elements.answerForm || elements.autoModeBtn);
    return;
  }

  if (!guess) {
    revealTooltip("Chant the word to banish the demon!", elements.answerInput);
    audioEngine.playPercussiveHit();
    return;
  }

  const cleanedGuess = guess.replace(/[\s'-]/g, "").toLowerCase();
  const cleanedTarget = state.currentWord.replace(/[\s'-]/g, "").toLowerCase();

  if (cleanedGuess === cleanedTarget) {
    revealCurrentWord();
    audioEngine.playPercussiveHit();
    showAwesomeBanner();
    const baseScore = 150 + Math.max(state.combo, 0) * 40;
    const bonusReward = state.bonusActive ? 200 : 0;
    updateScores({
      comboDelta: 1,
      correctDelta: 1,
      scoreDelta: baseScore + bonusReward,
    });
    if (state.bonusActive) {
      state.bonusCleared += 1;
      if (state.bonusCleared >= state.bonusWords.length) {
        setBonusStatus("Bonus cleared! Prepare for the finisher!");
      } else {
        setBonusStatus("One demon left! Keep spelling strong!");
      }
    }
    elements.answerInput.value = "";
    elements.answerInput.disabled = true;
    setTimeout(() => {
      prepareNextWord();
    }, 1100);
  } else {
    updateScores({ resetCombo: true });
    revealTooltip("Not quite! Listen and try again.", elements.answerInput);
    if (!state.currentSentence) {
      loadSentenceForWord(state.currentWord);
    } else {
      broadcastCurrentWord();
    }
    elements.answerInput.select();
  }
}

function attachEventListeners() {
  if (elements.playerNameInput) {
    elements.playerNameInput.addEventListener("input", handlePlayerNameInput);
  }
  if (elements.answerForm) {
    elements.answerForm.addEventListener("submit", handleAnswerSubmit);
  }
  if (elements.autoModeBtn) {
    elements.autoModeBtn.textContent = "Hear Word Again";
    elements.autoModeBtn.classList.remove("secondary");
    elements.autoModeBtn.classList.add("primary");
    elements.autoModeBtn.addEventListener("click", () => {
      if (!state.currentWord) {
        revealTooltip("Start a hunt first!", elements.autoModeBtn);
        return;
      }
      audioEngine.unlockContext();
      broadcastCurrentWord();
    });
  }
  if (elements.resetBtn) {
    elements.resetBtn.addEventListener("click", () => {
      audioEngine.unlockContext();
      resetArena();
    });
  }
  if (elements.musicToggle) {
    elements.musicToggle.addEventListener("change", (event) => {
      audioEngine.unlockContext();
      audioEngine.setMusicEnabled(event.target.checked);
      if (event.target.checked && state.gameActive) {
        audioEngine.startBackingTrack();
      } else if (!event.target.checked) {
        audioEngine.stopBackingTrack();
      }
    });
  }
  if (elements.sfxToggle) {
    elements.sfxToggle.addEventListener("change", (event) => {
      audioEngine.setSfxEnabled(event.target.checked);
    });
  }
}

function init() {
  setupStartOverlay();
  attachEventListeners();
  applyAvatarPreview(state.playerAvatar);
  applyAvatarToStage(state.playerAvatar);
  if (elements.answerInput) {
    elements.answerInput.value = "";
    elements.answerInput.disabled = true;
  }
  if (elements.autoModeBtn) {
    elements.autoModeBtn.disabled = true;
  }
  clearCurrentWord("Upload a demon setlist to begin the hunt.");
  updateScores();
  showStartOverlay();
  if (!elements.musicToggle.checked) {
    audioEngine.setMusicEnabled(false);
  }
  if (!elements.sfxToggle.checked) {
    audioEngine.setSfxEnabled(false);
  }
}

document.addEventListener("DOMContentLoaded", init);
