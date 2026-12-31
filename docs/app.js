"use strict";

const LANG = ["lang", "Reply language", { en: "English", hi: "Hindi" }];

// Option values must match the ones in worker/src/index.js.
const TOOLS = {
  summary: {
    name: "Summary", title: "Summarise text", go: "Summarise",
    about: "Paste an article, notes or a message and get the short version.", label: "Your text",
    options: [
      ["length", "Style", { short: "Short (2-3 sentences)", points: "Bullet points", long: "Detailed" }],
      ["lang", "Reply language", { same: "Same as the text", en: "English", hi: "Hindi" }],
    ],
  },
  translate: {
    name: "Translate", title: "Hindi-English translation", go: "Translate",
    about: "Hindi can be typed in Devanagari or in English letters.", label: "Text to translate",
    options: [["dir", "Direction", { "hi-en": "Hindi to English", "en-hi": "English to Hindi" }]],
  },
  grammar: {
    name: "Grammar", title: "Fix grammar", go: "Fix it",
    about: "Correct the mistakes, or have the whole text rewritten.", label: "Your text",
    options: [["style", "How much to change", { fix: "Only fix mistakes", pro: "Make it professional", simple: "Make it short and simple" }]],
  },
  quiz: {
    name: "Quiz", title: "Make a quiz", go: "Make quiz",
    about: "Enter a topic or paste your study notes, then play the quiz here.", label: "Topic or notes",
    options: [
      ["count", "Questions", { 5: "5", 10: "10" }],
      ["level", "Difficulty", { easy: "Easy", medium: "Medium", hard: "Hard" }],
      LANG,
    ],
  },
  email: {
    name: "Email and message", title: "Write an email or message", go: "Write",
    about: "Say who it is for and what it is about.", label: "Who is it for, and what should it say?",
    options: [
      ["kind", "Type", { email: "Email", message: "WhatsApp message", letter: "Formal application" }],
      ["tone", "Tone", { formal: "Formal", friendly: "Friendly", firm: "Firm but polite" }],
      LANG,
    ],
  },
  bio: {
    name: "Resume and bio", title: "Write a resume or profile bio", go: "Create",
    about: "Use your real details. Anything missing is left in [ ] for you to fill in.", label: "Education, work, skills, projects",
    options: [
      ["kind", "Type", { resume: "Resume", linkedin: "LinkedIn profile", social: "Instagram/YouTube bio" }],
      LANG,
    ],
  },
  voice: {
    name: "Voice to text", title: "Voice to text", go: "Convert to text",
    about: "Speak or choose an audio file and get it as text.",
    options: [["lang", "Spoken language", { auto: "Detect automatically", en: "English", hi: "Hindi" }]],
  },
  script: {
    name: "Video script", title: "Video scripts and ideas", go: "Create",
    about: "For Shorts, Reels or long videos.", label: "What is the video about?",
    options: [
      ["kind", "Type", { short: "Short/Reel script", long: "Long video outline", ideas: "10 video ideas" }],
      ["lang", "Reply language", { en: "English", hi: "Hindi", hinglish: "Hinglish" }],
    ],
  },
  hashtags: {
    name: "Hashtags", title: "Hashtags and keywords", go: "Suggest",
    about: "These are AI suggestions, not trend or search data.", label: "What is the post or video about?",
    options: [["platform", "Platform", { instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn" }]],
  },
};

const ERRORS = {
  empty: "Enter some text or choose audio first.",
  too_long: "Keep the text under 5000 characters.",
  audio_too_big: "Keep the audio under 10 MB.",
  no_speech: "No speech was recognised. Record again closer to the microphone.",
  slow_down: "Too many requests in one minute. Wait a minute and try again.",
  ai_limit: "The free AI limit is used up for now. Try again later or tomorrow.",
  no_key: "The AI is not connected to this website yet.",
  bad_key: "The website's AI key is not working.",
  offline: "Could not reach the server. Check your internet and try again.",
  other: "Could not create a reply. Please try again.",
};

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const drafts = {};
let current;
let audioBlob = null;
let recorder = null;
let request = null;
let copyText = "";

for (const [id, t] of Object.entries(TOOLS)) $("tools").append(el("a", { href: "#" + id, textContent: t.name }));

function show(id) {
  if (current) drafts[current] = $("text").value;
  request?.abort();
  if (recorder?.state === "recording") recorder.stop();
  current = id;
  const t = TOOLS[id];
  for (const a of $("tools").children) {
    if (a.hash === "#" + id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  $("title").textContent = t.title;
  $("about").textContent = t.about;
  $("go").textContent = t.go;
  $("options").replaceChildren(
    ...t.options.map(([name, label, values]) => {
      const select = el("select", { name });
      // Integer-like keys (5, 10) keep ascending order, which is what we want.
      for (const [value, text] of Object.entries(values)) select.append(el("option", { value, textContent: text }));
      const wrap = el("label", { textContent: label });
      wrap.append(select);
      return wrap;
    }),
  );
  $("textArea").hidden = id === "voice";
  $("voiceArea").hidden = id !== "voice";
  $("textLabel").textContent = t.label || "";
  $("text").value = drafts[id] || "";
  updateCount();
  $("error").hidden = true;
  $("result").hidden = true;
}

function updateCount() {
  $("count").textContent = `${$("text").value.length} / 5000`;
}

function fail(code) {
  $("error").textContent = ERRORS[code] || ERRORS.other;
  $("error").hidden = false;
}

async function call(path, init) {
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  if (!window.API_BASE && !local) throw new Error("no_key");
  let res;
  try {
    res = await fetch((window.API_BASE || "") + path, { method: "POST", ...init });
  } catch (e) {
    throw e.name === "AbortError" ? e : new Error("offline");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "other");
  return data;
}

function showQuiz(questions) {
  copyText = questions
    .map((q, i) => `${i + 1}. ${q.q}\n${q.options.map((o, n) => `   ${"ABCD"[n]}) ${o}`).join("\n")}\n   Answer: ${"ABCD"[q.answer]}`)
    .join("\n\n");
  let done = 0;
  let score = 0;
  const total = el("p", { className: "why" });
  const sets = questions.map((q, i) => {
    const set = el("fieldset");
    set.append(el("legend", { textContent: `${i + 1}. ${q.q}` }));
    const buttons = q.options.map((o, n) => {
      const b = el("button", { type: "button", className: "opt", textContent: `${"ABCD"[n]}) ${o}` });
      b.onclick = () => {
        buttons.forEach((x) => (x.disabled = true));
        buttons[q.answer].classList.add("right");
        if (n === q.answer) score++;
        else b.classList.add("wrong");
        set.append(el("p", { className: "why", textContent: (n === q.answer ? "Correct! " : "Wrong. ") + q.why }));
        if (++done === questions.length) total.textContent = `Your score: ${score} / ${questions.length}`;
      };
      return b;
    });
    set.append(...buttons);
    return set;
  });
  $("output").replaceChildren(...sets, total);
}

$("form").onsubmit = async (e) => {
  e.preventDefault();
  $("error").hidden = true;
  const options = Object.fromEntries([...$("options").querySelectorAll("select")].map((s) => [s.name, s.value]));
  const text = $("text").value.trim();
  const voice = current === "voice";
  if (recorder?.state === "recording") return fail("empty");
  if (voice ? !audioBlob : !text) return fail("empty");
  if (voice && audioBlob.size > 10 * 1024 * 1024) return fail("audio_too_big");

  const mine = (request = new AbortController());
  $("go").disabled = true;
  $("go").textContent = "Working…";
  $("result").hidden = true;
  try {
    let data;
    if (voice) {
      const form = new FormData();
      const ext = audioBlob.type.includes("mp4") ? "mp4" : audioBlob.type.includes("ogg") ? "ogg" : "webm";
      form.append("file", audioBlob, audioBlob.name || "recording." + ext);
      form.append("lang", options.lang);
      data = await call("/api/transcribe", { body: form, signal: mine.signal });
    } else {
      data = await call("/api/tool", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: current, text, options }),
        signal: mine.signal,
      });
    }
    if (mine.signal.aborted) return;
    if (data.quiz) showQuiz(data.quiz);
    else {
      copyText = data.text;
      $("output").textContent = data.text;
    }
    $("copy").textContent = "Copy";
    $("result").hidden = false;
    $("result").scrollIntoView({ block: "nearest", behavior: "smooth" });
  } catch (err) {
    if (!mine.signal.aborted) fail(err.message);
  } finally {
    if (request === mine) {
      $("go").disabled = false;
      $("go").textContent = TOOLS[current].go;
    }
  }
};

function setAudio(blob) {
  audioBlob = blob;
  if ($("player").src) URL.revokeObjectURL($("player").src);
  $("player").hidden = !blob;
  if (blob) $("player").src = URL.createObjectURL(blob);
}

$("record").onclick = async () => {
  if (recorder?.state === "recording") return recorder.stop();
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    $("error").textContent = "Microphone access was not allowed. Turn it on in the browser or choose an audio file.";
    $("error").hidden = false;
    return;
  }
  $("error").hidden = true;
  const chunks = [];
  let seconds = 0;
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const label = () => ($("record").textContent = `Stop (${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")})`);
  const timer = setInterval(() => {
    seconds++;
    label();
    if (seconds >= 180) recorder.stop(); // keeps within the free audio limit
  }, 1000);
  recorder.onstop = () => {
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    $("record").classList.remove("on");
    $("record").textContent = "Record again";
    $("audio").value = "";
    setAudio(new Blob(chunks, { type: recorder.mimeType }));
  };
  recorder.start();
  $("record").classList.add("on");
  label();
};

$("audio").onchange = (e) => setAudio(e.target.files[0] || null);
$("text").oninput = updateCount;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(copyText);
    $("copy").textContent = "Copied";
  } catch {
    $("copy").textContent = "Could not copy";
  }
};

const fromHash = () => {
  const id = location.hash.slice(1);
  show(Object.hasOwn(TOOLS, id) ? id : "summary");
};
window.addEventListener("hashchange", fromHash);
fromHash();
