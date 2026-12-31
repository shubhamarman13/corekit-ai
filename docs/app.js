"use strict";

const LANG = ["lang", "Reply language", { en: "English", hi: "Hindi" }];

// Option values must match the ones in worker/src/index.js.
const TOOLS = {
  summary: {
    color: "#ff7a59", example: "The monsoon reaches Kerala in early June and covers most of India by July. More than half of the country's farmland has no irrigation, so farmers depend on this rain. When it arrives late or falls short, crops shrink, food prices rise and village incomes drop. A good monsoon refills reservoirs and helps power plants too.",
    name: "Summary", title: "Summarise text", go: "Summarise",
    about: "Paste an article, notes or a message and get the short version.", label: "Your text",
    options: [
      ["length", "Style", { short: "Short (2-3 sentences)", points: "Bullet points", long: "Detailed" }],
      ["lang", "Reply language", { same: "Same as the text", en: "English", hi: "Hindi" }],
    ],
  },
  translate: {
    color: "#ffc145", example: "Kal main office nahi aa paunga kyunki meri tabiyat theek nahi hai.",
    name: "Translate", title: "Hindi-English translation", go: "Translate",
    about: "Hindi can be typed in Devanagari or in English letters.", label: "Text to translate",
    options: [["dir", "Direction", { "hi-en": "Hindi to English", "en-hi": "English to Hindi" }]],
  },
  grammar: {
    color: "#5fe0b0", example: "She dont have any idea about the meeting and nobody tell her about it yesterday.",
    name: "Grammar", title: "Fix grammar", go: "Fix it",
    about: "Correct the mistakes, or have the whole text rewritten.", label: "Your text",
    options: [["style", "How much to change", { fix: "Only fix mistakes", pro: "Make it professional", simple: "Make it short and simple" }]],
  },
  quiz: {
    color: "#ff6fae", example: "The solar system",
    name: "Quiz", title: "Make a quiz", go: "Make quiz",
    about: "Enter a topic or paste your study notes, then play the quiz here.", label: "Topic or notes",
    options: [
      ["count", "Questions", { 5: "5", 10: "10" }],
      ["level", "Difficulty", { easy: "Easy", medium: "Medium", hard: "Hard" }],
      LANG,
    ],
  },
  email: {
    color: "#6db8ff", example: "My manager. I need leave on 5 January for my brother's wedding. Work will be finished before that.",
    name: "Email and message", title: "Write an email or message", go: "Write",
    about: "Say who it is for and what it is about.", label: "Who is it for, and what should it say?",
    options: [
      ["kind", "Type", { email: "Email", message: "WhatsApp message", letter: "Formal application" }],
      ["tone", "Tone", { formal: "Formal", friendly: "Friendly", firm: "Firm but polite" }],
      LANG,
    ],
  },
  bio: {
    color: "#ffa15c", example: "Asha, final-year BCA student. Knows Python and HTML. Made a library management project. Looking for a first job.",
    name: "Resume and bio", title: "Write a resume or profile bio", go: "Create",
    about: "Use your real details. Anything missing is left in [ ] for you to fill in.", label: "Education, work, skills, projects",
    options: [
      ["kind", "Type", { resume: "Resume", linkedin: "LinkedIn profile", social: "Instagram/YouTube bio" }],
      LANG,
    ],
  },
  voice: {
    color: "#ff5d6c", example: "",
    name: "Voice to text", title: "Voice to text", go: "Convert to text",
    about: "Speak or choose an audio file and get it as text.",
    options: [["lang", "Spoken language", { auto: "Detect automatically", en: "English", hi: "Hindi" }]],
  },
  script: {
    color: "#c6f25c", example: "Three mistakes people make in their first week at a new job",
    name: "Video script", title: "Video scripts and ideas", go: "Create",
    about: "For Shorts, Reels or long videos.", label: "What is the video about?",
    options: [
      ["kind", "Type", { short: "Short/Reel script", long: "Long video outline", ideas: "10 video ideas" }],
      ["lang", "Reply language", { en: "English", hi: "Hindi", hinglish: "Hinglish" }],
    ],
  },
  hashtags: {
    color: "#59dcea", example: "A vlog about a fresher's first day at a software office",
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
  no_mic: "The microphone is not available. Allow it in the browser, or continue without it.",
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
let opening = false; // waiting for the microphone permission
let hearing = false; // recording right now
let dictation = null; // AbortController while the mic in the text box is in use
let goAfter = false; // the main button was pressed before the spoken words were ready
let copyText = "";

// Read by scene.js on every frame.
const core = (window.core = { tool: "home", state: "idle", level: 0, color: "#ff7a59", burst: false });
let picked = false; // the core keeps its own shape until a tool is chosen
let listTool = null; // tool under the pointer or in view in the list further down

function paint() {
  const id = listTool || current;
  core.tool = hearing ? "voice" : listTool || picked ? id : "home";
  core.color = TOOLS[id].color;
  document.documentElement.style.setProperty("--c", TOOLS[id].color);
}
function status(text, state = "idle") {
  core.state = state;
  document.body.classList.toggle("thinking", state === "thinking");
  if (state === "thinking" && $("wait").offsetHeight) $("wait").scrollIntoView({ behavior: "smooth", block: "center" });
  $("status").textContent = text;
}

for (const [id, t] of Object.entries(TOOLS)) {
  const link = el("a", { href: "#" + id, textContent: t.name });
  link.style.setProperty("--dot", t.color);
  $("tools").append(link);

  const row = el("a", { href: "#" + id });
  row.style.setProperty("--dot", t.color);
  row.append(el("strong", { textContent: t.name }), t.about);
  row.onclick = () => $("tools").scrollIntoView({ behavior: "smooth", block: "start" });
  const item = el("li");
  item.append(row);
  $("list").append(item);
}

// In the list, the row nearest the middle of the screen lights up and the core takes its shape.
const rows = [...$("list").querySelectorAll("a")];
let listTimer = 0;
function light() {
  listTimer = 0;
  const box = $("list").getBoundingClientRect();
  const mid = innerHeight * 0.5;
  let best = null;
  if (box.top < mid && box.bottom > mid * 0.6) {
    let near = Infinity;
    for (const r of rows) {
      const b = r.getBoundingClientRect();
      const d = Math.abs((b.top + b.bottom) / 2 - mid);
      if (d < near) [near, best] = [d, r];
    }
  }
  for (const r of rows) r.classList.toggle("lit", r === best);
  const id = best ? best.hash.slice(1) : null;
  if (id !== listTool) {
    listTool = id;
    paint();
  }
}
addEventListener("scroll", () => (listTimer ||= requestAnimationFrame(light)), { passive: true });

// Letters of the name stretch towards the pointer; on touch screens a wave runs through them.
const letters = [..."CoreKit AI"].map((c, i) => el("span", { textContent: c, className: i > 7 ? "ai" : "" }));
$("word").append(...letters);
const stretch = (near) => letters.forEach((l, i) => (l.style.fontVariationSettings = `"wdth" ${88 + near(i, l) * 37}, "wght" 800`));
if (matchMedia("(hover: hover)").matches) {
  let raf = 0;
  addEventListener("pointermove", (e) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (scrollY > innerHeight) return;
      const boxes = letters.map((l) => l.getBoundingClientRect());
      stretch((i) => Math.max(0, 1 - Math.hypot(e.clientX - boxes[i].left - boxes[i].width / 2, e.clientY - boxes[i].top - boxes[i].height / 2) / 260));
    });
  });
} else {
  let beat = 0;
  setInterval(() => {
    if (scrollY > innerHeight || document.hidden) return;
    beat = (beat + 1) % 22;
    stretch((i) => Math.max(0, 1 - Math.abs(beat - 4 - i) / 2.5) * 0.45);
  }, 170);
}

function show(id) {
  if (current) drafts[current] = $("text").value;
  request?.abort();
  dictation?.abort();
  dictation = null;
  goAfter = false;
  if (recorder?.state === "recording") recorder.stop();
  micState("Speak", false, false);
  current = id;
  const t = TOOLS[id];
  paint();
  status(core.touched ? "Ready" : "Drag it, tap it or hold it");
  $("panel").classList.remove("enter");
  void $("panel").offsetWidth; // restarts the entrance animation
  $("panel").classList.add("enter");
  for (const a of $("tools").children) {
    if (a.hash === "#" + id) {
      a.setAttribute("aria-current", "page");
      const bar = $("tools");
      bar.scrollTo({ left: a.offsetLeft - bar.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
    } else a.removeAttribute("aria-current");
  }
  $("title").textContent = t.title;
  $("about").textContent = t.about;
  $("go").textContent = t.go;
  $("options").replaceChildren(
    ...t.options.map(([name, label, values]) => {
      const set = el("fieldset");
      set.append(el("legend", { textContent: label }));
      // Integer-like keys (5, 10) keep ascending order, which is what we want.
      Object.entries(values).forEach(([value, text], i) => {
        const pill = el("label");
        pill.append(el("input", { type: "radio", name, value, checked: i === 0 }), el("span", { textContent: text }));
        set.append(pill);
      });
      return set;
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

// The whole answer is in the page at once; the words only fade in one after another.
function showText(text) {
  copyText = text;
  const parts = text.split(/(\s+)/);
  const step = Math.min(22, 1600 / parts.length);
  $("output").replaceChildren(
    ...parts.map((p, i) => {
      if (!p.trim()) return p;
      const w = el("span", { className: "w", textContent: p });
      w.style.setProperty("--d", Math.round(i * step) + "ms");
      return w;
    }),
  );
}

$("form").onsubmit = async (e) => {
  e.preventDefault();
  if ($("go").classList.contains("busy")) return request.abort();
  $("error").hidden = true;
  const options = Object.fromEntries([...$("options").querySelectorAll("input:checked")].map((s) => [s.name, s.value]));
  const text = $("text").value.trim();
  const voice = current === "voice";
  // Pressed while speaking: finish the recording first, then carry on from there.
  if (recorder?.state === "recording" || dictation) {
    goAfter = true;
    if (recorder.state === "recording") recorder.stop();
    return;
  }
  goAfter = false;
  if (voice ? !audioBlob : !text) return fail("empty");
  if (voice && audioBlob.size > 10 * 1024 * 1024) return fail("audio_too_big");

  const mine = (request = new AbortController());
  const began = performance.now();
  $("go").classList.add("busy");
  $("go").textContent = "Stop";
  picked = true;
  paint();
  status(voice ? "Writing down your words…" : "Thinking…", "thinking");
  $("result").hidden = true;
  try {
    let data;
    if (voice) {
      data = await transcribe(audioBlob, options.lang, mine.signal);
    } else {
      data = await call("/api/tool", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: current, text, options }),
        signal: mine.signal,
      });
    }
    if (mine.signal.aborted) return;
    if (data.quiz) showQuiz(data.quiz);
    else showText(data.text);
    core.burst = true;
    status(`Done in ${((performance.now() - began) / 1000).toFixed(1)} seconds`);
    $("copy").textContent = "Copy";
    $("result").hidden = false;
    $("result").scrollIntoView({ block: "nearest", behavior: "smooth" });
  } catch (err) {
    if (mine.signal.aborted) {
      if (request === mine) status("Stopped");
    } else {
      status(core.touched ? "Ready" : "Drag it, tap it or hold it");
      fail(err.message);
    }
  } finally {
    if (request === mine) {
      $("go").classList.remove("busy");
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

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// Records until recorder.stop() or 3 minutes (keeps within the free audio limit).
// tick(seconds) runs once a second, done(blob) at the end.
async function listen(tick, done) {
  if (opening) return;
  opening = true;
  const tool = current;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    if (tool === current) fail("no_mic");
    return;
  } finally {
    opening = false;
  }
  // Another tool was opened while the browser was asking for permission.
  if (tool !== current) return stream.getTracks().forEach((t) => t.stop());
  $("error").hidden = true;
  const chunks = [];
  let seconds = 0;
  // Loudness of the microphone drives the 3D core and the glow of the mic button.
  const Audio = window.AudioContext || window.webkitAudioContext;
  const sound = new Audio();
  const ear = sound.createAnalyser();
  ear.fftSize = 512;
  sound.createMediaStreamSource(stream).connect(ear);
  const wave = new Uint8Array(ear.fftSize);
  const level = (v) => {
    core.level = v;
    $("mic").style.setProperty("--level", v.toFixed(2));
  };
  hearing = true;
  (function hear() {
    if (!hearing) return;
    ear.getByteTimeDomainData(wave);
    let sum = 0;
    for (const v of wave) sum += ((v - 128) / 128) ** 2;
    level(Math.min(1, Math.sqrt(sum / wave.length) * 5));
    requestAnimationFrame(hear);
  })();
  picked = true;
  paint();
  status("Listening…");
  const mine = (recorder = new MediaRecorder(stream));
  mine.ondataavailable = (e) => chunks.push(e.data);
  const timer = setInterval(() => {
    tick(++seconds);
    if (seconds >= 180) mine.stop();
  }, 1000);
  mine.onstop = () => {
    clearInterval(timer);
    hearing = false;
    level(0);
    sound.close();
    stream.getTracks().forEach((t) => t.stop());
    paint();
    done(new Blob(chunks, { type: mine.mimeType }));
  };
  mine.start();
  tick(0);
}

async function transcribe(blob, lang, signal) {
  const send = (l) => {
    const form = new FormData();
    const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm";
    form.append("file", blob, blob.name || "recording." + ext);
    form.append("lang", l);
    return call("/api/transcribe", { body: form, signal });
  };
  const data = await send(lang);
  // Spoken Hindi can be taken for Urdu and written in Arabic letters; ask again for Hindi.
  return lang === "auto" && /[\u0600-\u06ff]/.test(data.text) ? send("hi") : data;
}

$("record").onclick = () => {
  if (recorder?.state === "recording") return recorder.stop();
  listen(
    (s) => {
      $("record").classList.add("on");
      $("record").textContent = `Stop (${clock(s)})`;
    },
    (blob) => {
      $("record").classList.remove("on");
      $("record").textContent = "Record again";
      $("audio").value = "";
      setAudio(blob);
      if (current !== "voice") return;
      status("Recorded. Convert it when you are ready.");
      if (goAfter) $("form").requestSubmit();
    },
  );
};

// Speaking instead of typing: the words go into the text box, where they can still be edited.
function micState(label, on, busy) {
  $("micLabel").textContent = label;
  $("mic").classList.toggle("on", on);
  $("mic").disabled = busy;
}
$("mic").onclick = () => {
  if (recorder?.state === "recording") return recorder.stop();
  const mine = new AbortController();
  listen(
    (s) => {
      dictation = mine;
      micState("Stop " + clock(s), true, false);
    },
    async (blob) => {
      if (mine.signal.aborted) return;
      micState("Writing…", false, true);
      status("Writing down your words…");
      let ready = false;
      try {
        const lang = { "hi-en": "hi", "en-hi": "en" }[$("options").querySelector("[name=dir]:checked")?.value] || "auto";
        const { text } = await transcribe(blob, lang, mine.signal);
        const before = $("text").value.trimEnd();
        $("text").value = ((before ? before + " " : "") + text).slice(0, 5000);
        $("text").scrollTop = $("text").scrollHeight;
        updateCount();
        status("Check your words, then continue.");
        ready = goAfter;
      } catch (err) {
        if (mine.signal.aborted) return;
        status(core.touched ? "Ready" : "Drag it, tap it or hold it");
        fail(err.message);
      }
      dictation = null;
      goAfter = false;
      micState("Speak", false, false);
      if (ready) $("form").requestSubmit();
    },
  );
};

$("audio").onchange = (e) => setAudio(e.target.files[0] || null);
$("text").oninput = updateCount;
$("text").onkeydown = (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("form").requestSubmit();
};
$("example").onclick = () => {
  $("text").value = TOOLS[current].example;
  updateCount();
  $("text").focus({ preventScroll: true });
};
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
  const known = Object.hasOwn(TOOLS, id);
  picked = known;
  show(known ? id : "summary");
};
window.addEventListener("hashchange", fromHash);
fromHash();
