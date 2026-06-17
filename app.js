// AI Magic Zoo - GitHub Pages static build.
// 注意：把 API Key 写在前端会被任何访问者看到。课堂演示可用低额度 Key，
// 长期正式使用建议加一个后端代理，避免密钥泄露。
const API_KEY = "sk-api-BCTDG9aoK3KGyEsvB-6g1k4_ZawPJ1mcybYn3pR5jZ9n26nyHnymI2E5BoRwwun1xYmoEz2WaIlAVDcIYPmqMHPepUPPIMsuQHkEri1WhA9BZXpmQqroVPo";
const API_URL = "https://api.minimaxi.com/v1/text/chatcompletion_v2";
const MODEL_NAME = "MiniMax-M2.7";
const LLM_TIMEOUT_MS = 3000;

const tasks = [
  {
    layer: "基础层 I can remember",
    layerClass: "bg-emerald-100 text-emerald-800",
    title: "1. 单词配对：动物朋友我会认",
    meta: "4分钟 / 8分",
    description: "把动物与英文单词、特点连起来，再选择一个词点击右侧麦克风跟读自测。",
    targets: ["bear", "horse", "bird", "panda"],
    aiTip: "你可以问AI：Please read bear, horse, bird, panda. 然后跟读并用本工具自测。",
    rubric: "词汇读准得基础分；能说出一个特点，如 big、fast、cute、beautiful，可加星。",
    type: "match",
    rows: [
      ["🐻", "bear", "big"],
      ["🐴", "horse", "fast"],
      ["🦜", "bird", "beautiful"],
      ["🐼", "panda", "black and white"],
    ],
  },
  {
    layer: "基础层 I can remember",
    layerClass: "bg-emerald-100 text-emerald-800",
    title: "2. 句型填空：This is a bear.",
    meta: "4分钟 / 10分",
    description: "根据图片和提示补全句子。先读句型，再点右侧目标句进行口语测评。",
    targets: ["This is a bear.", "This is a horse.", "This is a panda.", "This is a bird."],
    aiTip: "可以让AI先示范：Please read This is a bear. 但填空和朗读要自己完成。",
    rubric: "能补全动物词得分；This is a... 结构完整、发音清楚可得更高评价。",
    type: "fill",
    prompts: [
      { picture: "🐻", text: "This is a ________.", answer: "bear" },
      { picture: "🐴", text: "This is a ________.", answer: "horse" },
      { picture: "🐼", text: "This is a ________.", answer: "panda" },
      { picture: "🦜", text: "This is a ________.", answer: "bird" },
    ],
  },
  {
    layer: "提高层 I can use",
    layerClass: "bg-sky-100 text-sky-800",
    title: "3. 距离判断：This or That?",
    meta: "4分钟 / 10分",
    description: "观察 near / far 情境，选择 This is... 或 That is...，再朗读完整句子。",
    targets: ["This is a bear.", "That is a horse.", "This is a panda.", "That is a bird."],
    aiTip: "试着问AI：When do we use this and that? 然后用自己的话说规则。",
    rubric: "近处用 This，远处用 That；能边指图边说完整句可得 Excellent。",
    type: "nearfar",
    cards: [
      ["NEAR", "🐻", "This is a bear."],
      ["FAR", "🐴", "That is a horse."],
      ["NEAR", "🐼", "This is a panda."],
      ["FAR", "🦜", "That is a bird."],
    ],
  },
  {
    layer: "提高层 I can use",
    layerClass: "bg-sky-100 text-sky-800",
    title: "4. 句型诊断：It or They?",
    meta: "4分钟 / 10分",
    description: "判断一只还是多只动物，选择 It is... / They are...，完成描述。",
    targets: ["It is black and white.", "They are beautiful.", "It is big.", "They are cute."],
    aiTip: "可以请AI举例：Give me two sentences with It is and They are. 但课堂展示要用本课动物。",
    rubric: "能区分单复数是关键；能把动物特点说准确，表达更完整。",
    type: "diagnosis",
    items: [
      ["🐼", "It is black and white."],
      ["🦜🦜", "They are beautiful."],
      ["🐻", "It is big."],
      ["🐼🐼", "They are cute."],
    ],
  },
  {
    layer: "拓展层 I can create",
    layerClass: "bg-amber-100 text-amber-900",
    title: "5. 小小讲解员：动物介绍卡",
    meta: "5分钟 / 12分",
    description: "选择一种动物，完成3句话介绍。可先用AI获取表达支架，再自己组织语言。",
    targets: [
      "This is a bear. It is big. I like it.",
      "This is a panda. It is black and white. It is cute.",
      "That is a horse. It can run fast. I like it.",
      "They are birds. They are beautiful. I like them.",
    ],
    aiTip: "AI可以给词汇支架，但不能直接复制。请用本课句型自己完成介绍。",
    rubric: "至少3句；包含动物名称、特点和个人感受；能流利朗读并根据反馈修改。",
    type: "guide",
  },
  {
    layer: "拓展层 I can create",
    layerClass: "bg-amber-100 text-amber-900",
    title: "6. 对话创编：AI动物园导览",
    meta: "3分钟 / 10分",
    description: "与同伴合作创编6轮以内动物园导览对话，最后用口语测评检测一组句子。",
    targets: [
      "What do you see?",
      "I see a bear.",
      "This is a panda.",
      "That is a horse.",
      "They are beautiful.",
      "Welcome to AI Magic Zoo.",
    ],
    aiTip: "可以请AI生成一个简单对话框架，但展示时要加入自己的动物和句子。",
    rubric: "对话不少于4轮；至少使用This/That/They中的两种；合作自然，声音清楚。",
    type: "dialogue",
  },
];

const ui = {
  supportBadge: document.getElementById("supportBadge"),
  taskProgress: document.getElementById("taskProgress"),
  taskButtons: document.getElementById("taskButtons"),
  taskLayer: document.getElementById("taskLayer"),
  taskTitle: document.getElementById("taskTitle"),
  taskMeta: document.getElementById("taskMeta"),
  taskDescription: document.getElementById("taskDescription"),
  taskContent: document.getElementById("taskContent"),
  aiTip: document.getElementById("aiTip"),
  rubricTip: document.getElementById("rubricTip"),
  targetText: document.getElementById("targetText"),
  targetButtons: document.getElementById("targetButtons"),
  modeLabel: document.getElementById("modeLabel"),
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
let currentTaskIndex = 0;
let currentTargetIndex = 0;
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
        steps.unshift({ type: cost === 0 ? "match" : "replace", target: targetWords[i - 1], spoken: spokenWords[j - 1] });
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
  return { score, alignment, issues };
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

function renderTaskButtons() {
  ui.taskButtons.innerHTML = tasks
    .map((task, index) => {
      const active = index === currentTaskIndex;
      return `
        <button class="task-btn rounded-2xl border-4 p-3 text-left shadow transition active:scale-[.98] ${
          active ? "border-emerald-500 bg-emerald-100" : "border-white bg-white hover:bg-amber-50"
        }" data-index="${index}">
          <p class="text-xs font-black ${active ? "text-emerald-700" : "text-slate-500"}">${task.layer}</p>
          <p class="mt-1 text-base font-black text-slate-900">${escapeHtml(task.title)}</p>
          <p class="mt-1 text-xs font-bold text-slate-500">${escapeHtml(task.meta)}</p>
        </button>
      `;
    })
    .join("");
}

function renderContent(task) {
  if (task.type === "match") {
    return `
      <div class="grid gap-3 md:grid-cols-2">
        ${task.rows
          .map(
            (row) => `
          <div class="rounded-2xl border-2 border-emerald-100 bg-white p-4 shadow-sm">
            <div class="text-5xl">${row[0]}</div>
            <div class="mt-2 text-3xl font-black text-emerald-900">${row[1]}</div>
            <div class="mt-1 text-xl font-bold text-slate-600">Trait: ${row[2]}</div>
          </div>`,
          )
          .join("")}
      </div>`;
  }
  if (task.type === "fill") {
    return `
      <div class="grid gap-3 md:grid-cols-2">
        ${task.prompts
          .map(
            (item) => `
          <div class="rounded-2xl bg-white p-4 shadow-sm">
            <div class="text-5xl">${item.picture}</div>
            <p class="mt-2 text-3xl font-black text-slate-900">${item.text}</p>
            <p class="mt-2 text-base font-bold text-emerald-700">Answer: ${item.answer}</p>
          </div>`,
          )
          .join("")}
      </div>`;
  }
  if (task.type === "nearfar") {
    return `
      <div class="grid gap-3 md:grid-cols-2">
        ${task.cards
          .map(
            ([tag, animal, sentence]) => `
          <div class="rounded-2xl bg-white p-4 shadow-sm">
            <span class="rounded-full ${tag === "NEAR" ? "bg-emerald-100 text-emerald-800" : "bg-orange-100 text-orange-800"} px-3 py-1 text-sm font-black">${tag}</span>
            <div class="my-3 text-6xl">${animal}</div>
            <p class="text-2xl font-black text-slate-900">${sentence}</p>
          </div>`,
          )
          .join("")}
      </div>`;
  }
  if (task.type === "diagnosis") {
    return `
      <div class="grid gap-3 md:grid-cols-2">
        ${task.items
          .map(
            ([animal, sentence]) => `
          <div class="rounded-2xl bg-white p-4 shadow-sm">
            <div class="text-6xl">${animal}</div>
            <p class="mt-3 text-2xl font-black text-slate-900">${sentence}</p>
          </div>`,
          )
          .join("")}
      </div>`;
  }
  if (task.type === "guide") {
    return `
      <div class="rounded-2xl bg-white p-5 shadow-sm">
        <p class="text-xl font-black text-emerald-800">动物介绍卡</p>
        <div class="mt-4 grid gap-3 text-2xl font-bold text-slate-800">
          <p>1. This is a / That is a __________.</p>
          <p>2. It is __________. / They are __________.</p>
          <p>3. I like it / them. It is __________.</p>
        </div>
        <div class="mt-5 rounded-2xl bg-emerald-50 p-4 text-lg font-bold text-slate-700">
          可选词：big, fast, cute, beautiful, black and white, red bird
        </div>
      </div>`;
  }
  return `
    <div class="rounded-2xl bg-white p-5 shadow-sm">
      <p class="text-xl font-black text-emerald-800">对话参考框架</p>
      <div class="mt-4 grid gap-2 text-xl font-bold text-slate-800">
        <p>A: Welcome to AI Magic Zoo.</p>
        <p>B: What do you see?</p>
        <p>A: I see a __________.</p>
        <p>B: Is it near or far?</p>
        <p>A: This / That is a __________.</p>
        <p>B: They are __________. I like them.</p>
      </div>
    </div>`;
}

function renderTargetButtons(task) {
  ui.targetButtons.innerHTML = task.targets
    .map((target, index) => {
      const active = index === currentTargetIndex;
      return `
        <button class="target-btn rounded-2xl px-3 py-3 text-left text-base font-black shadow transition active:scale-95 ${
          active ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-800 hover:bg-amber-100"
        }" data-index="${index}">
          ${escapeHtml(target)}
        </button>`;
    })
    .join("");
}

function selectTask(index) {
  currentTaskIndex = index;
  currentTargetIndex = 0;
  const task = tasks[currentTaskIndex];
  ui.taskProgress.textContent = `${index + 1} / ${tasks.length}`;
  ui.taskLayer.className = `mb-2 inline-flex rounded-full px-4 py-2 text-base font-black ${task.layerClass}`;
  ui.taskLayer.textContent = task.layer;
  ui.taskTitle.textContent = task.title;
  ui.taskMeta.textContent = task.meta;
  ui.taskDescription.textContent = task.description;
  ui.taskContent.innerHTML = renderContent(task);
  ui.aiTip.textContent = task.aiTip;
  ui.rubricTip.textContent = task.rubric;
  ui.targetText.textContent = task.targets[0];
  ui.resultPanel.classList.add("hidden");
  ui.scoreCard.classList.add("hidden");
  renderTaskButtons();
  renderTargetButtons(task);
  setMode("idle");
}

function selectTarget(index) {
  currentTargetIndex = index;
  const target = tasks[currentTaskIndex].targets[currentTargetIndex];
  ui.targetText.textContent = target;
  renderTargetButtons(tasks[currentTaskIndex]);
  ui.resultPanel.classList.add("hidden");
  ui.scoreCard.classList.add("hidden");
  setMode("idle");
  playTone("tap");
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
  if (/bear\/pear|bird|big/.test(joined)) return "b要轻轻爆破";
  if (/this|that|they|them/.test(joined)) return "th要轻咬舌尖";
  if (/horse|far|are/.test(joined)) return "ar音拉开，尾音收清";
  if (/cat|panda|black/.test(joined)) return "a嘴巴打开，短促有力";
  if (/beautiful|see/.test(joined)) return "长元音拉稳";
  return "慢一点，重音更清楚";
}

function fallbackFeedback(target, spoken, score, issues) {
  const tip = getPhonicsTip(issues);
  const wrongPair = issues.find((item) => item.type === "replace");
  if (wrongPair?.target === "bear" && wrongPair.spoken === "pear") {
    return "别把bear变成荔枝篮里的pear啦！b要轻轻爆破。";
  }
  const pool = [
    `像莆田荔枝一样甜，${score}分不错！${tip}。`,
    `白鹭都听见你的进步啦！${tip}，再读一次。`,
    `木雕讲究细，发音也要细！${tip}。`,
    `龙眼圆圆，口型也要到位！${tip}。`,
    `湄洲岛海风给你加油！${tip}，马上过关。`,
  ];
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
  const labels = { idle: "等待朗读", listening: "倾听中", result: "结果展示" };
  ui.modeLabel.textContent = labels[mode] || labels.idle;
  ui.listenRings.classList.toggle("hidden", mode !== "listening");
  ui.listenRings.classList.toggle("flex", mode === "listening");
  if (mode === "listening") {
    ui.statusText.textContent = "AI Zoo 正在听，请大声读！";
    ui.micButton.textContent = "👂";
  } else if (mode === "result") {
    ui.statusText.textContent = "点评来了，看看园长怎么说！";
    ui.micButton.textContent = "🎙️";
  } else {
    ui.statusText.textContent = "点击麦克风，开始测评！";
    ui.micButton.textContent = "🎙️";
  }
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
    "结合莆田元素，如荔枝、龙眼、白鹭、木雕、湄洲岛。",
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
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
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
  const target = tasks[currentTaskIndex].targets[currentTargetIndex];
  const result = scorePronunciation(target, spokenRaw);
  ui.scoreCard.classList.remove("hidden");
  ui.resultPanel.classList.remove("hidden");
  ui.scoreText.textContent = String(result.score);
  ui.scoreText.className = `font-display text-5xl font-black ${result.score === 100 ? "text-orange-500" : result.score >= 70 ? "text-emerald-600" : "text-rose-600"}`;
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
    ui.supportBadge.textContent = "浏览器不支持语音识别";
    ui.supportBadge.className = "rounded-2xl bg-rose-600 px-4 py-3 text-lg font-black text-white shadow";
    ui.micButton.disabled = true;
    ui.statusText.textContent = "请使用 Chrome 或 Edge 打开。";
    return;
  }
  ui.supportBadge.textContent = "语音识别已就绪";
  ui.supportBadge.className = "rounded-2xl bg-emerald-700 px-4 py-3 text-lg font-black text-white shadow";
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
  recognition.onerror = () => showResult("");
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

ui.taskButtons.addEventListener("click", (event) => {
  const button = event.target.closest(".task-btn");
  if (!button) return;
  selectTask(Number(button.dataset.index));
});

ui.targetButtons.addEventListener("click", (event) => {
  const button = event.target.closest(".target-btn");
  if (!button) return;
  selectTarget(Number(button.dataset.index));
});

ui.micButton.addEventListener("click", startListening);

selectTask(0);
setupRecognition();
