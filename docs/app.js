"use strict";

const LANG_HI_EN = ["lang", "जवाब की भाषा", { hi: "हिंदी", en: "English" }];
const LANG_EN_HI = ["lang", "जवाब की भाषा", { en: "English", hi: "हिंदी" }];

// Option values must match the ones in worker/src/index.js.
const TOOLS = {
  summary: {
    name: "सारांश", title: "लंबे टेक्स्ट का सारांश", go: "सारांश बनाएँ",
    about: "लेख, नोट्स या मैसेज डालें, छोटा सार पाएँ।", label: "टेक्स्ट यहाँ डालें",
    options: [
      ["length", "कैसा सारांश", { short: "छोटा (2-3 वाक्य)", points: "पॉइंट में", long: "विस्तार से" }],
      ["lang", "जवाब की भाषा", { same: "टेक्स्ट वाली भाषा", hi: "हिंदी", en: "English" }],
    ],
  },
  translate: {
    name: "अनुवाद", title: "हिंदी-अंग्रेज़ी अनुवाद", go: "अनुवाद करें",
    about: "हिंदी देवनागरी या रोमन, दोनों में लिख सकते हैं।", label: "जिसका अनुवाद करना है",
    options: [["dir", "किससे किसमें", { "hi-en": "हिंदी से English", "en-hi": "English से हिंदी" }]],
  },
  grammar: {
    name: "ग्रामर सुधार", title: "ग्रामर सुधारें", go: "सुधारें",
    about: "गलतियाँ ठीक कराएँ या पूरा टेक्स्ट बेहतर ढंग से लिखवाएँ।", label: "अपना टेक्स्ट डालें",
    options: [["style", "कितना बदलना है", { fix: "सिर्फ़ गलतियाँ ठीक करें", pro: "प्रोफ़ेशनल बनाएँ", simple: "आसान और छोटा बनाएँ" }]],
  },
  quiz: {
    name: "क्विज़", title: "क्विज़ बनाएँ", go: "क्विज़ बनाएँ",
    about: "टॉपिक लिखें या पढ़ाई के नोट्स डालें, फिर यहीं क्विज़ खेलें।", label: "टॉपिक या नोट्स",
    options: [
      ["count", "कितने सवाल", { 5: "5", 10: "10" }],
      ["level", "कितना कठिन", { easy: "आसान", medium: "मध्यम", hard: "कठिन" }],
      LANG_HI_EN,
    ],
  },
  email: {
    name: "ईमेल और मैसेज", title: "ईमेल या मैसेज लिखवाएँ", go: "लिखें",
    about: "बस बताएँ किसे और किस बारे में लिखना है।", label: "किसे, और क्या कहना है",
    options: [
      ["kind", "क्या लिखना है", { email: "ईमेल", message: "WhatsApp मैसेज", letter: "अर्ज़ी (application)" }],
      ["tone", "अंदाज़", { formal: "औपचारिक", friendly: "दोस्ताना", firm: "सख़्त पर शालीन" }],
      LANG_EN_HI,
    ],
  },
  bio: {
    name: "बायोडाटा और बायो", title: "बायोडाटा या प्रोफ़ाइल बायो", go: "बनाएँ",
    about: "अपनी असली जानकारी लिखें। जो नहीं लिखेंगे, वह [ ] में खाली रहेगा।", label: "पढ़ाई, काम, स्किल, प्रोजेक्ट",
    options: [
      ["kind", "क्या बनाना है", { resume: "बायोडाटा (resume)", linkedin: "LinkedIn प्रोफ़ाइल", social: "Instagram/YouTube बायो" }],
      LANG_EN_HI,
    ],
  },
  voice: {
    name: "बोलकर लिखें", title: "आवाज़ से टेक्स्ट", go: "टेक्स्ट में बदलें",
    about: "बोलें या ऑडियो फ़ाइल डालें, लिखा हुआ टेक्स्ट पाएँ।",
    options: [["lang", "किस भाषा में बोलेंगे", { auto: "अपने आप पहचानें", hi: "हिंदी", en: "English" }]],
  },
  script: {
    name: "वीडियो स्क्रिप्ट", title: "वीडियो स्क्रिप्ट और आइडिया", go: "बनाएँ",
    about: "Short, Reel या लंबे वीडियो के लिए।", label: "वीडियो किस बारे में है",
    options: [
      ["kind", "क्या चाहिए", { short: "Short/Reel स्क्रिप्ट", long: "लंबे वीडियो की रूपरेखा", ideas: "10 वीडियो आइडिया" }],
      ["lang", "जवाब की भाषा", { hi: "हिंदी", hinglish: "Hinglish", en: "English" }],
    ],
  },
  hashtags: {
    name: "हैशटैग", title: "हैशटैग और कीवर्ड", go: "सुझाव पाएँ",
    about: "ये AI के सुझाव हैं, ट्रेंड या सर्च के आँकड़े नहीं।", label: "पोस्ट या वीडियो किस बारे में है",
    options: [["platform", "प्लेटफ़ॉर्म", { instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn" }]],
  },
};

const ERRORS = {
  empty: "पहले कुछ लिखें या ऑडियो चुनें।",
  too_long: "टेक्स्ट 5000 अक्षरों से छोटा रखें।",
  audio_too_big: "ऑडियो 10 MB से छोटा रखें।",
  no_speech: "ऑडियो में आवाज़ समझ नहीं आई। माइक के पास बोलकर दोबारा रिकॉर्ड करें।",
  slow_down: "आपने एक मिनट में कई बार भेजा है। एक मिनट रुककर फिर कोशिश करें।",
  ai_limit: "मुफ़्त AI की सीमा अभी पूरी हो गई है। थोड़ी देर बाद या कल फिर कोशिश करें।",
  no_key: "वेबसाइट का AI अभी जुड़ा नहीं है।",
  bad_key: "वेबसाइट की AI key काम नहीं कर रही।",
  offline: "सर्वर तक बात नहीं पहुँची। इंटरनेट देखकर फिर कोशिश करें।",
  other: "जवाब नहीं बन पाया। एक बार फिर कोशिश करें।",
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
    .map((q, i) => `${i + 1}. ${q.q}\n${q.options.map((o, n) => `   ${"ABCD"[n]}) ${o}`).join("\n")}\n   उत्तर: ${"ABCD"[q.answer]}`)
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
        set.append(el("p", { className: "why", textContent: (n === q.answer ? "सही! " : "गलत। ") + q.why }));
        if (++done === questions.length) total.textContent = `आपका स्कोर: ${score} / ${questions.length}`;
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
  $("go").textContent = "बन रहा है…";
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
    $("copy").textContent = "कॉपी करें";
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
    $("error").textContent = "माइक की इजाज़त नहीं मिली। ब्राउज़र में माइक चालू करें या ऑडियो फ़ाइल चुनें।";
    $("error").hidden = false;
    return;
  }
  $("error").hidden = true;
  const chunks = [];
  let seconds = 0;
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const label = () => ($("record").textContent = `रोकें (${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")})`);
  const timer = setInterval(() => {
    seconds++;
    label();
    if (seconds >= 180) recorder.stop(); // keeps within the free audio limit
  }, 1000);
  recorder.onstop = () => {
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    $("record").classList.remove("on");
    $("record").textContent = "दोबारा रिकॉर्ड करें";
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
    $("copy").textContent = "कॉपी हो गया";
  } catch {
    $("copy").textContent = "कॉपी नहीं हुआ";
  }
};

const fromHash = () => {
  const id = location.hash.slice(1);
  show(Object.hasOwn(TOOLS, id) ? id : "summary");
};
window.addEventListener("hashchange", fromHash);
fromHash();
