// AI Magic Zoo - GitHub Pages static build.
// 注意：把 API Key 写在前端会被任何访问者看到。课堂演示可用低额度 Key，
// 长期正式使用建议加一个后端代理，避免密钥泄露。
const API_KEY = "sk-api-BCTDG9aoK3KGyEsvB-6g1k4_ZawPJ1mcybYn3pR5jZ9n26nyHnymI2E5BoRwwun1xYmoEz2WaIlAVDcIYPmqMHPepUPPIMsuQHkEri1WhA9BZXpmQqroVPo";
const API_URL = "https://api.minimaxi.com/v1/text/chatcompletion_v2";
const MODEL_NAME = "MiniMax-M2.7";
const LLM_TIMEOUT_MS = 3000;

const presetSentences = [
  { text: "cat", audio: "" },
  { text: "This is a bear.", audio: "" },
  { text: "They are beautiful.", audio: "" },
  { text: "I see a red bird in the tree.", audio: "" },
];

const ui = {
  supportBadge: document.getElementById("supportBadge"),
  targetText: document.getElementById("targetText"),
  modeLabel: document.getElementById("modeLabel"),
  presetButtons: document.getElementById("presetButtons"),
  micButton: document.getElementById("micButton"),
  listenRings: document.getElementById("listenRings"),
  statusText: document.getElementById("statusText"),
  scoreCard: document.getElementById("scoreCard"),
  scoreText: document.getElementById("scoreText"),
  perfectBadge: document.getElementById("perfectBadge"),
  resultPanel: document.getElementById("resultPanel"),
  recognizedText: document.getElementById("recognizedText"),
  diffHint: document.getElementById("diffHint"),
  feedbackText: document.getElementById("feedbackText"),
  feedbackSource: document.getElementById("feedbackSource"),
};

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let currentIndex = 0;
let recognition = null;
let isListening = false;

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[.,!?;:"'“”‘’()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text) {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(" ") : [];
}

function levenshteinMatrix(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp;
}

function alignWords(targetWords, spokenWords) {
  const dp = levenshteinMatrix(targetWords, spokenWords);
  const steps = [];
  let i = targetWords.length;
  let j = spokenWords.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const cost = targetWords[i - 1] === spokenWords[j - 1] ? 0 : 1;
      if (dp[i][j] === dp[i - 1][j - 1] + cost) {
        steps.unshift({
          type: cost === 0 ? "match" : "replace",
          target: targetWords[i - 1],
          spoken: spokenWords[j - 1],
        });
        i -= 1;
        j -= 1;
        continue;
      }
    }
    if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      steps.unshift({ type: "missing", target: targetWords[i - 1], spoken: "" });
      i -= 1;
    } else {
      steps.unshift({ type: "extra", target: "", spoken: spokenWords[j - 1] });
      j -= 1;
    }
  }
  return steps;
}

function scorePronunciation(target, spoken) {
  const targetWords = tokenize(target);
  const spokenWords = tokenize(spoken);
  const distance = levenshteinMatrix(targetWords, spokenWords)[targetWords.length][spokenWords.length];
  const base = Math.max(targetWords.length, spokenWords.length, 1);
  const score = Math.max(0, Math.round((1 - distance / base) * 100));
  const alignment = alignWords(targetWords, spokenWords);
  const issues = alignment.filter((item) => item.type !== "match");
  return { score, alignment, issues, targetWords, spokenWords };
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[ch]);
}

function renderRecognized(alignment, spokenRaw) {
  if (!normalizeText(spokenRaw)) return "<span class='text-rose-600'>没有听清，请再试一次。</span>";
  return alignment
    .filter((item) => item.type !== "missing")
    .map((item) => {
      const label = escapeHtml(item.spoken);
      if (item.type === "match") {
        return `<span class="mb-2 mr-2 inline-block rounded-2xl bg-emerald-200 px-4 py-2 text-emerald-900">${label}</span>`;
      }
      return `<span class="mb-2 mr-2 inline-block rounded-2xl bg-rose-200 px-4 py-2 text-rose-900">${label}</span>`;
    })
    .join("");
}

function renderDiffHint(issues) {
  if (!issues.length) return "全部匹配，发音魔法满格！";
  const parts = issues.slice(0, 4).map((item) => {
    if (item.type === "replace") return `把 ${item.target} 听成 ${item.spoken}`;
    if (item.type === "missing") return `漏读 ${item.target}`;
    return `多读 ${item.spoken}`;
  });
  return `小提示：${parts.join("；")}`;
}

function trimFeedback(text) {
  const cleaned = String(text || "")
    .replace(/\s+/g, "")
    .replace(/^["“]|["”]$/g, "");
  const sentences = cleaned.match(/[^。！？!?]+[。！？!?]?/g) || [cleaned];
  return sentences.slice(0, 2).join("").slice(0, 50);
}

function getPhonicsTip(issues) {
  const joined = issues.map((item) => `${item.target}/${item.spoken}`).join(" ");
  if (/bear\/pear|bird/.test(joined)) return "b 要轻轻爆破";
  if (/this|that|they|beautiful/.test(joined)) return "th 要轻咬舌尖";
  if (/tree|see|red/.test(joined)) return "长元音拉稳，尾音收清";
  if (/cat/.test(joined)) return "a 嘴巴张开，短促有力";
  return "慢一点，重音更清楚";
}

function fallbackFeedback(target, spoken, score, issues) {
  const tip = getPhonicsTip(issues);
  const wrongPair = issues.find((item) => item.type === "replace");
  const pool = [
    `像莆田荔枝一样甜，已经${score}分啦！${tip}，再试一次。`,
    `白鹭都听见你的进步啦！${tip}，声音再亮一点。`,
    `木雕师傅雕得细，发音也要细！${tip}。`,
    `龙眼圆圆，口型也要到位！${tip}就更棒。`,
    `湄洲岛的海风给你加油！${tip}，马上过关。`,
  ];
  if (wrongPair?.target === "bear" && wrongPair.spoken === "pear") {
    return "别把bear变成荔枝篮里的pear啦！b要轻轻爆破。";
  }
  const seed = Math.abs((target + spoken).split("").reduce((sum, ch) => sum + ch.charCodeAt(0), 0));
  return trimFeedback(pool[seed % pool.length]);
}

function playTone(type = "tap") {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = type === "success" ? 740 : 440;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch {
    // Audio feedback is optional; never block classroom flow.
  }
}

function setMode(mode) {
  const labels = {
    idle: "等待朗读",
    listening: "倾听中",
    result: "结果展示",
  };
  ui.modeLabel.textContent = labels[mode] || labels.idle;
  ui.listenRings.classList.toggle("hidden", mode !== "listening");
  ui.listenRings.classList.toggle("flex", mode === "listening");
  ui.micButton.classList.toggle("bg-gradient-to-br", true);
  if (mode === "listening") {
    ui.statusText.textContent = "AI Zoo 正在听，请大声读！";
    ui.micButton.textContent = "👂";
  } else if (mode === "result") {
    ui.statusText.textContent = "点评来了，看看园长怎么说！";
    ui.micButton.textContent = "🎙️";
  } else {
    ui.statusText.textContent = "点击麦克风，开始探险！";
    ui.micButton.textContent = "🎙️";
  }
}

function renderPresetButtons() {
  ui.presetButtons.innerHTML = presetSentences
    .map((item, index) => {
      const active = index === currentIndex;
      return `
        <button
          class="preset-btn rounded-3xl border-4 px-5 py-4 text-left text-2xl font-black shadow-lg transition active:scale-95 ${
            active
              ? "border-emerald-500 bg-emerald-200 text-emerald-950"
              : "border-white bg-white text-slate-700 hover:bg-amber-100"
          }"
          data-index="${index}"
        >
          ${escapeHtml(item.text)}
        </button>
      `;
    })
    .join("");
}

function selectPreset(index) {
  currentIndex = index;
  ui.targetText.textContent = presetSentences[currentIndex].text;
  ui.resultPanel.classList.add("hidden");
  ui.scoreCard.classList.add("hidden");
  ui.perfectBadge.classList.add("hidden");
  renderPresetButtons();
  setMode("idle");
  playTone("tap");
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    window.clearTimeout(timeout);
  }
}

function extractLLMText(data) {
  return (
    data?.choices?.[0]?.message?.content ||
    data?.choices?.[0]?.delta?.content ||
    data?.reply ||
    data?.output_text ||
    data?.data?.choices?.[0]?.message?.content ||
    ""
  );
}

async function generateAIFeedback(target, spoken, score, issues) {
  const fallback = fallbackFeedback(target, spoken, score, issues);
  if (!API_KEY || !API_URL || !MODEL_NAME) {
    return { text: fallback, source: "本地鼓励金句：未配置 API" };
  }

  const systemPrompt = [
    "你是一位幽默、温柔、鼓励学生的神奇动物园长。",
    "你正在给小学三年级学生做英语口语点评。",
    "点评必须中文，50字以内，最多2句话。",
    "学生读错时，结合莆田元素，如荔枝、龙眼、白鹭、木雕、湄洲岛。",
    "必须指出一个具体发音建议，如b爆破音、th咬舌、尾音、长元音。",
  ].join("");

  const userPrompt = [
    `目标句子：${target}`,
    `学生实际读成：${spoken || "未识别到"}`,
    `得分：${score}`,
    `错误信息：${issues.map((item) => `${item.type}:${item.target || "-"}->${item.spoken || "-"}`).join(", ") || "无"}`,
  ].join("\n");

  const body = {
    model: MODEL_NAME,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 80,
  };

  try {
    const data = await fetchWithTimeout(
      API_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify(body),
      },
      LLM_TIMEOUT_MS,
    );
    const apiText = trimFeedback(extractLLMText(data));
    return apiText ? { text: apiText, source: "AI园长点评" } : { text: fallback, source: "本地鼓励金句：返回为空" };
  } catch (error) {
    const isTimeout = error?.name === "AbortError";
    return { text: fallback, source: isTimeout ? "本地鼓励金句：AI超过3秒" : "本地鼓励金句：网络或额度异常" };
  }
}

function showResult(spokenRaw) {
  const target = presetSentences[currentIndex].text;
  const result = scorePronunciation(target, spokenRaw);
  ui.scoreCard.classList.remove("hidden");
  ui.resultPanel.classList.remove("hidden");
  ui.scoreText.textContent = String(result.score);
  ui.scoreText.className = `font-display text-6xl font-black ${result.score === 100 ? "text-orange-500" : result.score >= 70 ? "text-emerald-600" : "text-rose-600"}`;
  ui.perfectBadge.classList.toggle("hidden", result.score !== 100);
  ui.recognizedText.innerHTML = renderRecognized(result.alignment, spokenRaw);
  ui.diffHint.textContent = renderDiffHint(result.issues);
  ui.feedbackText.textContent = "园长正在想一句妙评...";
  ui.feedbackSource.textContent = "最多等待3秒";
  setMode("result");
  if (result.score === 100) playTone("success");

  generateAIFeedback(target, spokenRaw, result.score, result.issues).then((feedback) => {
    ui.feedbackText.textContent = feedback.text;
    ui.feedbackSource.textContent = feedback.source;
  });
}

function setupRecognition() {
  if (!SpeechRecognition) {
    ui.supportBadge.textContent = "当前浏览器不支持语音识别";
    ui.supportBadge.className = "rounded-3xl bg-rose-600 px-5 py-3 text-center text-lg font-black text-white shadow-lg";
    ui.micButton.disabled = true;
    ui.statusText.textContent = "请使用 Chrome 或 Edge 打开。";
    return;
  }

  ui.supportBadge.textContent = "语音识别已就绪";
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isListening = true;
    setMode("listening");
    ui.resultPanel.classList.add("hidden");
    playTone("tap");
  };

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || "";
    showResult(transcript);
  };

  recognition.onerror = () => {
    showResult("");
  };

  recognition.onend = () => {
    isListening = false;
    if (ui.modeLabel.textContent === "倾听中") setMode("idle");
  };
}

function startListening() {
  if (!recognition || isListening) return;
  try {
    recognition.start();
  } catch {
    showResult("");
  }
}

ui.presetButtons.addEventListener("click", (event) => {
  const button = event.target.closest(".preset-btn");
  if (!button) return;
  selectPreset(Number(button.dataset.index));
});

ui.micButton.addEventListener("click", startListening);

renderPresetButtons();
selectPreset(0);
setupRecognition();
