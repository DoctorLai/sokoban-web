import "./styles/main.css";
import { LEVELS } from "./levels/index";
import type { Dir, GameState, LevelJson, StepInfo } from "./types";
import { parseLevel, cloneLevel } from "./core/level";
import { Renderer } from "./core/render";
import { applyMove, History, isWin, formatSteps } from "./core/state";
import { solveMinPushes } from "./solver/solver";
import { sleep } from "./core/utility";
// import { DEFAULT_ARENA, generateOne } from "./generator/generate";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const renderer = new Renderer(canvas);

const levelSelect = document.getElementById("levelSelect") as HTMLSelectElement;
const btnReset = document.getElementById("btnReset") as HTMLButtonElement;
const btnUndo = document.getElementById("btnUndo") as HTMLButtonElement;
const btnRedo = document.getElementById("btnRedo") as HTMLButtonElement;
const btnSolve = document.getElementById("btnSolve") as HTMLButtonElement;
const btnPlay = document.getElementById("btnPlay") as HTMLButtonElement;
// const btnGenerate = document.getElementById("btnGenerate") as HTMLButtonElement;
// const genBoxes = document.getElementById("genBoxes") as HTMLInputElement;
// const genSteps = document.getElementById("genSteps") as HTMLInputElement;

const statsEl = document.getElementById("stats") as HTMLPreElement;
const solEl = document.getElementById("solution") as HTMLPreElement;
const badge = document.getElementById("statusBadge") as HTMLSpanElement;
const themeToggle = document.getElementById("themeToggle") as HTMLButtonElement;
const appVersion = document.getElementById("appVersion") as HTMLSpanElement;
const languageLink = document.getElementById(
  "languageLink",
) as HTMLAnchorElement;

const isChinese = document.documentElement.lang === "zh-CN";
const text = (en: string, zh: string) => (isChinese ? zh : en);
const readyBadge = badge.textContent;
const solvedBadge = text("✅ Solved!", "✅ 已通关！");

appVersion.textContent = text("Version: ", "版本：") + __APP_VERSION__;

// ---- Theme (dark / light) ------------------------------------------------
const THEME_KEY = "sokoban-theme";

function applyTheme(dark: boolean) {
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  themeToggle.textContent = dark
    ? text("☀️ Light", "☀️ 浅色")
    : text("🌙 Dark", "🌙 深色");
}

(function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark =
    saved !== null
      ? saved === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark);
})();

themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = !isDark;
  applyTheme(next);
  localStorage.setItem(THEME_KEY, next ? "dark" : "light");
});

let currentLevel: LevelJson | null = null;
let state: GameState | null = null;
let levelInitial: GameState | null = null; // true initial state for current level
let history = new History();

let solutionSteps: StepInfo[] | null = null;
let solutionStart: GameState | null = null;
let playing = false;

function getLevelFromURL(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get("level");
}

function setLevelToURL(id: string) {
  const params = new URLSearchParams(window.location.search);
  params.set("level", id);

  const newUrl = window.location.pathname + "?" + params.toString();

  window.history.replaceState({}, "", newUrl);
  languageLink.search = new URLSearchParams({ level: id }).toString();
}

function setBadge(text: string) {
  badge.textContent = text;
}

function loadLevel(lv: LevelJson) {
  currentLevel = lv;

  // Update URL
  setLevelToURL(lv.id);

  const parsed = parseLevel(lv);

  // Keep an independent copy as the level's true initial state so that
  // playing/undoing never mutates the reference used by reset().
  levelInitial = cloneLevel(parsed);
  state = cloneLevel(parsed);

  history = new History();
  history.init(state);

  solutionSteps = null;
  solEl.textContent = "";

  setBadge(readyBadge);
  render();
}

function render() {
  if (!state) return;
  renderer.draw(state);

  const { undo, redo } = history.stats();
  const win = isWin(state);
  const boxes = countOnGoals(state);
  statsEl.textContent = `${text("Level", "关卡")}: ${currentLevel?.id ?? "-"}
${text("Title", "标题")}: ${currentLevel?.title ?? "-"}
${text("Undo", "撤销")}: ${undo}  ${text("Redo", "重做")}: ${redo}
${text("Boxes on goals", "已就位的箱子")}: ${boxes.onGoals}/${boxes.total}
${text("Win", "通关")}: ${win ? text("YES", "是") : text("NO", "否")}
`;
  if (win) setBadge(solvedBadge);
}

function countOnGoals(s: GameState): { onGoals: number; total: number } {
  let onGoals = 0,
    total = 0;
  for (let i = 0; i < s.boxes.length; i++) {
    if (s.boxes[i]) {
      total++;
      if (s.goals[i]) onGoals++;
    }
  }
  return { onGoals, total };
}

function move(dir: Dir) {
  if (!state || playing) return;
  const beforeWin = isWin(state);
  const r = applyMove(state, dir);
  if (r.changed) {
    history.push(state);
    solutionSteps = null;
    solEl.textContent = "";
    render();
  }
  if (!beforeWin && isWin(state)) setBadge(solvedBadge);
}

function reset() {
  if (playing) return;
  if (!levelInitial) return;

  // reset always means “back to the level’s real initial state”
  state = cloneLevel(levelInitial);

  history = new History();
  history.init(state);

  solutionSteps = null;
  solEl.textContent = "";
  setBadge(readyBadge);
  render();
}

function undo() {
  if (!state || playing) return;
  if (history.undo(state)) {
    solutionSteps = null;
    solEl.textContent = "";
    setBadge(readyBadge);
    render();
  }
}

function redo() {
  if (!state || playing) return;
  if (history.redo(state)) {
    setBadge(readyBadge);
    render();
  }
}

async function solve() {
  if (!state || playing) return;
  solutionSteps = null;
  solutionStart = null;
  setBadge(text("Solving...", "求解中..."));
  solEl.textContent = text("Solving, please wait...", "正在求解，请稍候...");
  // The solver blocks the page, so let the browser show the message first.
  await sleep(50);
  const snapshot = cloneLevel(state);
  const res = await solveMinPushes(snapshot, 200_000);
  const searchStats = `${text("Expanded", "扩展节点数")}: ${res.expanded ?? 0}
${text("Time", "耗时")}: ${(res.timeMs ?? 0).toFixed(1)} ms`;
  if (!res.ok || !res.steps) {
    const reasons: Record<string, string> = {
      "Search limit exceeded.": "已达到搜索上限。",
      "Immediate deadlock detected.": "检测到死锁。",
      "No solution found.": "未找到解法。",
    };
    const reason = res.reason ?? text("unknown", "未知");
    setBadge(text("No solution", "未找到解法"));
    solEl.textContent = `${text("No solution found.", "未找到解法。")}
${text("Reason", "原因")}: ${text(reason, reasons[reason] ?? reason)}
${searchStats}`;
    return;
  }
  solutionSteps = res.steps;
  solutionStart = snapshot;
  setBadge(
    text(
      `Solved (min pushes = ${res.minPushes})`,
      `已求解（最少推 ${res.minPushes} 次）`,
    ),
  );
  solEl.textContent = `${text("Min pushes", "最少推动次数")}: ${res.minPushes}
${searchStats}

${text("Moves (uppercase=push, lowercase=walk):", "步骤（大写表示推箱子，小写表示行走）：")}
${formatSteps(solutionSteps)}
`;
}

async function playSolution() {
  if (!state || !solutionSteps || !solutionStart || playing) return;
  playing = true;
  setBadge(text("Playing...", "演示中..."));
  state = cloneLevel(solutionStart);
  history = new History();
  history.init(state);
  render();

  const steps = solutionSteps;
  for (const st of steps) {
    await sleep(35);
    // Stop if another level or a saved game has replaced the board.
    if (solutionSteps !== steps) {
      playing = false;
      return;
    }
    applyMove(state, st.dir);
    history.push(state);
    render();
  }
  playing = false;
  setBadge(isWin(state) ? solvedBadge : text("Done", "演示结束"));
}

function setupLevelSelect() {
  levelSelect.innerHTML = "";
  for (const lv of LEVELS) {
    const opt = document.createElement("option");
    opt.value = lv.id;
    opt.textContent = `${lv.id} — ${lv.title}`;
    levelSelect.appendChild(opt);
  }
  levelSelect.addEventListener("change", () => {
    const id = levelSelect.value;
    const lv = LEVELS.find((x) => x.id === id);
    if (lv) loadLevel(lv);
  });

  const urlLevel = getLevelFromURL();
  const initial = LEVELS.find((x) => x.id === urlLevel) ?? LEVELS[0];

  levelSelect.value = initial.id;
  loadLevel(initial);
}

function setupButtons() {
  btnReset.addEventListener("click", reset);
  btnUndo.addEventListener("click", undo);
  btnRedo.addEventListener("click", redo);
  btnSolve.addEventListener("click", solve);
  btnPlay.addEventListener("click", playSolution);

  //   btnGenerate.addEventListener("click", async () => {
  //     if (playing) return;
  //     const boxCount = clamp(parseInt(genBoxes.value, 10) || 3, 1, 6);
  //     const revSteps = clamp(parseInt(genSteps.value, 10) || 60, 10, 250);

  //     setBadge("Generating...");
  //     solEl.textContent = "Generating solvable level (reverse pull) ...";

  //     // Try a few times to hit difficulty range
  //     for (let attempt = 0; attempt < 20; attempt++) {
  //       const g = await generateOne(DEFAULT_ARENA, boxCount, revSteps, [8, 35]);
  //       if (g) {
  //         loadLevel(g.level);
  //         solEl.textContent =
  //           `Generated level with min pushes: ${g.pushes}
  // ` +
  //           `Solution: ${g.solution}
  // ` +
  //           `Tip: Click "Play solution" after running Solve.
  // `;
  //         setBadge("Generated ✅");
  //         return;
  //       }
  //     }
  //     setBadge("Generate failed");
  //     solEl.textContent = "Could not generate a level matching the difficulty range. Try increasing steps or changing box count.";
  //   });
}

function setupKeyboard() {
  window.addEventListener("keydown", (e) => {
    // Leave browser shortcuts such as Ctrl+R alone.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();

    if (k === "arrowup" || k === "w") return (e.preventDefault(), move("U"));
    if (k === "arrowdown" || k === "s") return (e.preventDefault(), move("D"));
    if (k === "arrowleft" || k === "a") return (e.preventDefault(), move("L"));
    if (k === "arrowright" || k === "d") return (e.preventDefault(), move("R"));
    if (k === "z") return (e.preventDefault(), undo());
    if (k === "y") return (e.preventDefault(), redo());
    if (k === "r" || k === " ") return (e.preventDefault(), reset());
  });
}

function setupDpad() {
  const dpad = document.getElementById("dpad");
  if (!dpad) return;

  let timer: number | null = null;

  const startRepeat = (dir: Dir) => {
    move(dir); // immediate
    timer = window.setInterval(() => move(dir), 200); // repeat speed
  };

  const stopRepeat = () => {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
  };

  dpad.querySelectorAll<HTMLButtonElement>(".dpad-btn").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const dir = btn.dataset.dir as Dir | undefined;
      if (!dir) return;
      stopRepeat();
      startRepeat(dir);
    });

    btn.addEventListener("pointerup", (e) => {
      e.preventDefault();
      stopRepeat();
    });

    btn.addEventListener("pointercancel", stopRepeat);
    btn.addEventListener("pointerleave", stopRepeat);
  });

  window.addEventListener("blur", stopRepeat);
}

window.addEventListener("popstate", () => {
  const id = getLevelFromURL();
  if (!id) return;

  const lv = LEVELS.find((x) => x.id === id);
  if (lv) {
    levelSelect.value = lv.id;
    loadLevel(lv);
  }
});

setupDpad();
setupLevelSelect();
setupButtons();
setupKeyboard();
render();

// --- Save/Load (localStorage) ---
// Saves ONLY current GameState (typed arrays preserved). Undo/redo resets on load.

const SAVE_PREFIX = "sokoban:v1:";

function saveKey(levelId: string) {
  return `${SAVE_PREFIX}${levelId}`;
}

type EncU8 = { __t: "u8"; data: number[] };
type EncState = any;

type SavedGame = {
  v: 1;
  levelId: string;
  state: EncState; // encoded (JSON-safe)
  time: number;
};

// Encode Uint8Array so JSON can round-trip it
function encodeValue(v: any): any {
  if (v instanceof Uint8Array) {
    return { __t: "u8", data: Array.from(v) } satisfies EncU8;
  }
  if (Array.isArray(v)) return v.map(encodeValue);
  if (v && typeof v === "object") {
    const out: any = {};
    for (const [k, val] of Object.entries(v)) out[k] = encodeValue(val);
    return out;
  }
  return v;
}

// Decode back into Uint8Array
function decodeValue(v: any): any {
  if (v && typeof v === "object" && v.__t === "u8" && Array.isArray(v.data)) {
    return new Uint8Array(v.data);
  }
  if (Array.isArray(v)) return v.map(decodeValue);
  if (v && typeof v === "object") {
    const out: any = {};
    for (const [k, val] of Object.entries(v)) out[k] = decodeValue(val);
    return out;
  }
  return v;
}

function getCurrentLevelId(): string {
  return currentLevel?.id ?? levelSelect.value ?? "unknown-level";
}

function saveGameForLevel(levelId: string) {
  if (!state) throw new Error("No active state");
  const payload: SavedGame = {
    v: 1,
    levelId,
    state: encodeValue(state),
    time: Date.now(),
  };
  localStorage.setItem(saveKey(levelId), JSON.stringify(payload));
}

function loadGameForLevel(levelId: string): boolean {
  const raw = localStorage.getItem(saveKey(levelId));
  if (!raw) return false;

  let parsed: SavedGame;
  try {
    parsed = JSON.parse(raw) as SavedGame;
  } catch {
    return false;
  }

  if (!parsed || parsed.v !== 1 || parsed.levelId !== levelId) return false;

  const decoded = decodeValue(parsed.state) as GameState;

  // quick sanity check: boxes must be Uint8Array
  if (
    !(decoded as any)?.boxes ||
    !((decoded as any).boxes instanceof Uint8Array)
  ) {
    console.warn("Loaded state missing Uint8Array boxes:", decoded);
    return false;
  }

  state = decoded;

  // reset history from loaded state
  history = new History();
  history.init(state);

  solutionSteps = null;
  solEl.textContent = "";

  render();
  return true;
}

const btnSave = document.getElementById("btnSave") as HTMLButtonElement | null;
const btnLoad = document.getElementById("btnLoad") as HTMLButtonElement | null;

btnSave?.addEventListener("click", () => {
  const levelId = getCurrentLevelId();
  try {
    saveGameForLevel(levelId);
    setBadge(`${text("Saved", "已保存")} (${levelId})`);
  } catch (e) {
    console.error(e);
    setBadge(text("Save failed", "保存失败"));
  }
});

btnLoad?.addEventListener("click", () => {
  const levelId = getCurrentLevelId();
  const ok = loadGameForLevel(levelId);
  const status = ok ? text("Loaded", "已读取") : text("No save", "没有存档");
  setBadge(`${status} (${levelId})`);
});
