/* 泛函分析49题 · iPhone 离线刷题 PWA 核心逻辑
 * 100% 兼容电脑版 泛函分析期末49题通关工作台_v2.html 的 localStorage & IndexedDB 数据格式
 */
(function () {
  "use strict";

  const DATA = window.FA49_DATA || { TACTICS: [], CHAPTERS: [], PROBLEMS: [], BOSS_IDS: [13, 16, 31, 34, 37], EXAM_DEFAULT: "2026-12-31", MAX_REVIEW_CAP: "2026-12-30" };
  const TACTICS = DATA.TACTICS;
  const CHAPTERS = DATA.CHAPTERS;
  const PROBLEMS = DATA.PROBLEMS;
  const BOSS_IDS = DATA.BOSS_IDS || [13, 16, 31, 34, 37];
  const EXAM_DEFAULT = DATA.EXAM_DEFAULT || "2026-12-31";
  const MAX_REVIEW_CAP = DATA.MAX_REVIEW_CAP || "2026-12-30";

  const STORAGE_KEY = "functional_analysis_49_workbench_v3";
  const SNAPSHOTS_KEY = "functional_analysis_49_snapshots_v3";
  const PREFS_KEY = "fa49_pwa_prefs_v1";
  const SYNC_CFG_KEY = "fa49_pwa_sync_cfg_v1";

  const NOTE_PRESET_TAGS = ["易错点", "手写推导", "几何直觉", "考前必看", "待二刷"];
  const NOTE_SYM_LIST = [
    { label: "‖x‖", tex: "\\|x\\|" },
    { label: "⟨x,y⟩", tex: "\\langle x, y \\rangle" },
    { label: "ε", tex: "\\varepsilon" },
    { label: "→∞", tex: "\\to \\infty" },
    { label: "sup", tex: "\\sup_{}" },
    { label: "inf", tex: "\\inf_{}" },
    { label: "∀", tex: "\\forall " },
    { label: "∃", tex: "\\exists " },
    { label: "⊂", tex: "\\subset " },
    { label: "⊥", tex: "\\perp " },
    { label: "X*", tex: "X^*" },
    { label: "liminf", tex: "\\liminf_{n\\to\\infty} " },
    { label: "⇒", tex: "\\Rightarrow " },
    { label: "⇔", tex: "\\iff " }
  ];

  const KATEX_MACROS = {
    "\\varliminf": "\\underline{\\lim}",
    "\\varlimsup": "\\overline{\\lim}",
    "\\spanop": "\\operatorname{span}"
  };

  const PROBLEM_BY_ID = {};
  const REF_TO_ID = {};
  const SEARCH_INDEX = {};
  PROBLEMS.forEach((p) => {
    PROBLEM_BY_ID[p.id] = p;
    REF_TO_ID[p.ref] = p.id;
    const rawText = [
      String(p.id).padStart(2, "0"),
      String(p.id),
      p.ref,
      p.title,
      p.keyword,
      p.statement,
      p.intuition,
      (p.skeleton || []).join(" "),
      (p.fullProof || "").replace(/<[^>]+>/g, " "),
      p.bonus ? (p.bonus.title + " " + (p.bonus.html || "").replace(/<[^>]+>/g, " ")) : "",
      p.trap,
      p.mnemonic
    ].join(" ").toLowerCase();
    SEARCH_INDEX[p.id] = rawText;
  });

  /* ==================== Icons ==================== */
  const ICO = {
    flag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/></svg>`,
    flagFill: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7" fill="none"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M1 1l22 22"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
    prev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
    pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    sketch: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>`,
    shuffle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
    search: `<svg class="search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    chevDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
    filter: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
    image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`
  };

  /* ==================== Date & String Utils ==================== */
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function formatLocalDate(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function parseLocalDate(str) {
    const parts = String(str).split("-").map(Number);
    return new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
  }
  function addDays(dateStr, delta) {
    const d = parseLocalDate(dateStr);
    d.setDate(d.getDate() + delta);
    return formatLocalDate(d);
  }
  function diffDays(fromStr, toStr) {
    return Math.round((parseLocalDate(toStr).getTime() - parseLocalDate(fromStr).getTime()) / 86400000);
  }
  function capDate(dateStr, maxStr) { return dateStr > maxStr ? maxStr : dateStr; }
  function nowStamp() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function formatSec(sec) {
    sec = Math.max(0, Math.floor(sec));
    return pad2(Math.floor(sec / 60)) + ":" + pad2(sec % 60);
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function getTodayStr() {
    return state.simDate || formatLocalDate(new Date());
  }
  function levelLabel(lv) { return ["未学", "看懂", "骨架", "默写"][lv] || "未学"; }

  /* ==================== IndexedDB Media Store (Shared schema with desktop) ==================== */
  const NOTE_IMG_CACHE = new Map();
  let _noteDbPromise = null;
  const NoteMediaDB = {
    open() {
      if (_noteDbPromise) return _noteDbPromise;
      _noteDbPromise = new Promise((resolve) => {
        try {
          if (!window.indexedDB) { resolve(null); return; }
          const req = indexedDB.open("FA49_NoteMediaDB_v1", 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains("images")) {
              db.createObjectStore("images", { keyPath: "id" });
            }
          };
          req.onsuccess = (e) => resolve(e.target.result);
          req.onerror = () => resolve(null);
        } catch (err) {
          resolve(null);
        }
      });
      return _noteDbPromise;
    },
    async put(record) {
      NOTE_IMG_CACHE.set(record.id, record.dataUrl);
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction("images", "readwrite");
          tx.objectStore("images").put(record);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    },
    async get(id) {
      if (NOTE_IMG_CACHE.has(id)) return NOTE_IMG_CACHE.get(id);
      const db = await this.open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction("images", "readonly");
          const req = tx.objectStore("images").get(id);
          req.onsuccess = () => {
            const url = req.result ? req.result.dataUrl : null;
            if (url) NOTE_IMG_CACHE.set(id, url);
            resolve(url);
          };
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    },
    async getMany(ids) {
      const out = {};
      for (const id of ids) {
        const u = await this.get(id);
        if (u) out[id] = u;
      }
      return out;
    },
    async del(id) {
      NOTE_IMG_CACHE.delete(id);
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction("images", "readwrite");
          tx.objectStore("images").delete(id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    },
    async clear() {
      NOTE_IMG_CACHE.clear();
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction("images", "readwrite");
          tx.objectStore("images").clear();
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    }
  };

  /* ==================== State & Preferences ==================== */
  function defaultProgress() {
    const prog = {};
    PROBLEMS.forEach((p) => {
      prog[String(p.id)] = {
        level: 0,
        flagged: false,
        lastReviewed: null,
        nextReview: null,
        reviews: 0
      };
    });
    return prog;
  }

  function defaultState() {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    return {
      version: 3,
      examDate: EXAM_DEFAULT,
      simDate: null,
      theme: prefersDark ? "dark" : "light",
      progress: defaultProgress(),
      notes: {},
      noteExtras: {},
      examHistory: [],
      studyFilters: { q: "", chap: "all", tactic: 0, diff: "all", status: "all", planDay: "all" }
    };
  }

  let state = defaultState();
  let prefs = { themeMode: "auto", fontScale: "md", swipeEnabled: true, formulaCloak: false };
  let syncCfg = {
    importMode: "merge",
    ghToken: "",
    ghRepo: "",
    ghBranch: "main",
    ghPath: "fa49-backup.json",
    lanUrl: "",
    lastSyncMsg: "",
    lastSyncAt: ""
  };

  const ui = {
    tab: "quiz",
    queueMode: "due", // due | under3 | flagged | boss | all | custom
    queueLabel: "",
    customIds: [],
    shuffle: false,
    queue: [],
    cursor: 0,
    revealed: 0,
    checked: {},
    trapChecked: false,
    intuitionOpen: false,
    mnemonicOpen: false,
    proofOpen: false,
    notePreviewOpen: false,
    done: false,
    startedAt: 0,
    itemStartedAt: 0,
    timerId: null,
    stats: { again: 0, fuzzy: 0, good: 0, upgraded: [] },
    revealedCloaks: new Set(),

    bankQuery: "",
    bankChap: "all",
    bankStatus: "all", // all | l0 | l1 | l2 | l3 | under3 | flagged | noted

    notesSubTab: "notes", // notes | tactics | stats
    notesTagFilter: "all",

    activeSheetPid: 0,
    activeSheetTab: "edit", // edit | preview
    sketchPid: 0,
    swStatus: "检测中…",
    syncBusy: false
  };

  function ensureProgressShape() {
    if (!state.progress || typeof state.progress !== "object") state.progress = defaultProgress();
    PROBLEMS.forEach((p) => {
      const k = String(p.id);
      const cur = state.progress[k];
      if (!cur || typeof cur !== "object") {
        state.progress[k] = { level: 0, flagged: false, lastReviewed: null, nextReview: null, reviews: 0 };
      } else {
        cur.level = Math.max(0, Math.min(3, Number(cur.level) || 0));
        cur.flagged = Boolean(cur.flagged);
        cur.reviews = Math.max(0, Number(cur.reviews) || 0);
        if (!cur.lastReviewed) cur.lastReviewed = null;
        if (!cur.nextReview) cur.nextReview = null;
      }
    });
    if (!state.notes || typeof state.notes !== "object") state.notes = {};
    if (!state.noteExtras || typeof state.noteExtras !== "object") state.noteExtras = {};
    if (!Array.isArray(state.examHistory)) state.examHistory = [];
    if (!state.examDate) state.examDate = EXAM_DEFAULT;
  }

  function loadAllStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state = Object.assign(defaultState(), parsed);
        }
      }
    } catch (e) {
      console.warn("load state failed:", e);
    }
    ensureProgressShape();

    try {
      const pRaw = localStorage.getItem(PREFS_KEY);
      if (pRaw) prefs = Object.assign(prefs, JSON.parse(pRaw));
    } catch (e) {}

    try {
      const sRaw = localStorage.getItem(SYNC_CFG_KEY);
      if (sRaw) syncCfg = Object.assign(syncCfg, JSON.parse(sRaw));
    } catch (e) {}
  }

  function saveState(takeSnap, snapLabel) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (takeSnap) pushSnapshot(snapLabel || "自动快照");
    } catch (e) {
      showToast("本地存储空间不足，请导出 JSON 备份");
    }
  }
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }
  function saveSyncCfg() {
    try { localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(syncCfg)); } catch (e) {}
  }

  function getSnapshots() {
    try {
      const raw = localStorage.getItem(SNAPSHOTS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function pushSnapshot(label) {
    try {
      const list = getSnapshots();
      list.unshift({
        ts: nowStamp(),
        label: label || "快照",
        data: JSON.parse(JSON.stringify(state))
      });
      if (list.length > 10) list.length = 10;
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(list));
    } catch (e) {}
  }
  function restoreSnapshot(idx) {
    const list = getSnapshots();
    const snap = list[idx];
    if (!snap || !snap.data) return;
    if (!confirm(`确定恢复到「${snap.label} (${snap.ts})」吗？`)) return;
    pushSnapshot("恢复前备份");
    state = Object.assign(defaultState(), snap.data);
    ensureProgressShape();
    saveState(false);
    applyAppearance();
    showToast("已恢复到所选快照");
    renderAll();
  }

  /* ==================== Theme & Appearance ==================== */
  function resolvedTheme() {
    if (prefs.themeMode === "dark" || prefs.themeMode === "light") return prefs.themeMode;
    return state.theme === "dark" ? "dark" : "light";
  }
  function applyAppearance() {
    const theme = resolvedTheme();
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-font", prefs.fontScale || "md");
    const meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0B1220" : "#F7F6F2");
    updateHeader();
  }
  function toggleQuickTheme() {
    const next = resolvedTheme() === "dark" ? "light" : "dark";
    prefs.themeMode = next;
    state.theme = next;
    savePrefs();
    saveState(false);
    applyAppearance();
  }

  /* ==================== Toast ==================== */
  let _toastSeq = 0;
  function showToast(msg, ms) {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.id = "toast-" + (++_toastSeq);
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s";
      setTimeout(() => el.remove(), 220);
    }, ms || 2400);
  }

  /* ==================== KaTeX, Xref & Formula Cloak ==================== */
  function renderMathIn(el) {
    if (!el || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\begin{align}", right: "\\end{align}", display: true },
          { left: "$", right: "$", display: false }
        ],
        macros: KATEX_MACROS,
        throwOnError: false,
        strict: false
      });
    } catch (e) {
      console.warn("KaTeX error:", e);
    }
  }

  function linkTheoremRefs(container, currentId) {
    if (!container) return;
    const re = /(定理|引理|推论|习题)\s*([1-3]\.\d+(?:\.\d+)?)/g;
    const skip = new Set(["A", "BUTTON", "TEXTAREA", "INPUT", "SELECT", "CODE", "SCRIPT", "STYLE"]);
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !/(定理|引理|推论|习题)/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        let cur = node.parentElement;
        while (cur && cur !== container) {
          if (skip.has(cur.tagName)) return NodeFilter.FILTER_REJECT;
          if (cur.classList && (cur.classList.contains("katex") || cur.classList.contains("katex-display"))) {
            return NodeFilter.FILTER_REJECT;
          }
          cur = cur.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach((tn) => {
      const txt = tn.nodeValue;
      re.lastIndex = 0;
      let last = 0;
      let m;
      let frag = null;
      while ((m = re.exec(txt)) !== null) {
        const key = m[1] + " " + m[2];
        const tid = REF_TO_ID[key];
        if (!tid || tid === currentId) continue;
        if (!frag) frag = document.createDocumentFragment();
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        const a = document.createElement("a");
        a.className = "xref-link";
        a.textContent = m[0];
        a.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openTheoremSheet(tid);
        });
        frag.appendChild(a);
        last = m.index + m[0].length;
      }
      if (frag) {
        if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
        tn.parentNode.replaceChild(frag, tn);
      }
    });
  }

  function applyFormulaCloak(container, pid) {
    if (!container) return;
    container.querySelectorAll(".katex-display").forEach((b, idx) => {
      if (prefs.formulaCloak) {
        const key = pid + ":" + idx;
        b.classList.toggle("is-cloaked", !ui.revealedCloaks.has(key));
        b.onclick = () => {
          if (!prefs.formulaCloak) return;
          if (ui.revealedCloaks.has(key)) ui.revealedCloaks.delete(key);
          else ui.revealedCloaks.add(key);
          b.classList.toggle("is-cloaked", !ui.revealedCloaks.has(key));
        };
      } else {
        b.classList.remove("is-cloaked");
        b.onclick = null;
      }
    });
  }

  /* ==================== Scheduling & Notes Helpers ==================== */
  function getProg(id) { return state.progress[String(id)]; }

  function getNoteExtra(id, createIfMissing) {
    const k = String(id);
    if (!state.noteExtras) state.noteExtras = {};
    let ex = state.noteExtras[k];
    if (!ex && createIfMissing) {
      ex = { tags: [], updatedAt: "", images: [] };
      state.noteExtras[k] = ex;
    }
    return ex || { tags: [], updatedAt: "", images: [] };
  }
  function touchNoteExtra(id) {
    const ex = getNoteExtra(id, true);
    ex.updatedAt = nowStamp();
    return ex;
  }
  function getProblemImgCount(id) {
    const ex = getNoteExtra(id, false);
    return (ex.images && ex.images.length) || 0;
  }
  function hasProblemNote(id) {
    const txt = (state.notes[String(id)] || "").trim();
    const ex = getNoteExtra(id, false);
    return Boolean(txt || (ex.images && ex.images.length) || (ex.tags && ex.tags.length));
  }

  function getDueReviewIds(today) {
    if (today >= "2026-12-29") {
      return PROBLEMS.filter((p) => {
        const pr = getProg(p.id);
        return pr.level < 3 && pr.lastReviewed !== today;
      }).map((p) => p.id);
    }
    return PROBLEMS.filter((p) => {
      const pr = getProg(p.id);
      if (pr.level === 0) return false;
      if (pr.lastReviewed === today) return false;
      if (pr.nextReview && pr.nextReview <= today) return true;
      if (pr.flagged && pr.lastReviewed !== today) return true;
      return false;
    }).map((p) => p.id);
  }

  function getQueueByMode(mode) {
    const today = getTodayStr();
    if (mode === "due") return getDueReviewIds(today);
    if (mode === "under3") return PROBLEMS.filter((p) => getProg(p.id).level < 3).map((p) => p.id);
    if (mode === "flagged") return PROBLEMS.filter((p) => getProg(p.id).flagged).map((p) => p.id);
    if (mode === "boss") return BOSS_IDS.slice();
    if (mode === "all") return PROBLEMS.map((p) => p.id);
    if (mode === "custom") return ui.customIds.slice();
    return PROBLEMS.map((p) => p.id);
  }

  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function applyReviewRating(id, rating, checkedCount, totalSteps) {
    const today = getTodayStr();
    const pr = getProg(id);
    const oldLv = pr.level;
    pr.reviews = (pr.reviews || 0) + 1;
    pr.lastReviewed = today;

    if (rating === 1) {
      pr.level = Math.max(0, pr.level - 1);
      pr.nextReview = capDate(addDays(today, 1), MAX_REVIEW_CAP);
    } else if (rating === 2) {
      if (checkedCount >= Math.ceil(totalSteps / 2) && pr.level < 2) pr.level = 2;
      else if (pr.level === 0) pr.level = 1;
      pr.nextReview = capDate(addDays(today, 1), MAX_REVIEW_CAP);
    } else if (rating === 3) {
      if (pr.level < 2) pr.level = 2;
      else if (pr.level === 2) pr.level = 3;
      pr.nextReview = capDate(addDays(today, 2), MAX_REVIEW_CAP);
    }
    saveState(true, `手机刷题评分 · 第${id}题`);
    return { oldLv, newLv: pr.level };
  }

  function renderStars(n) {
    let s = "";
    for (let i = 1; i <= 5; i++) s += `<span class="${i <= n ? "" : "stars-dim"}">★</span>`;
    return `<span class="stars ${n === 5 ? "stars-5" : ""}">${s}</span>`;
  }
  function renderLvDots(lv) {
    return `<span class="lv-dots" title="L${lv} ${levelLabel(lv)}">
      <i class="lv-dot ${lv >= 1 ? "on-l" + Math.min(lv, 3) : ""}"></i>
      <i class="lv-dot ${lv >= 2 ? "on-l" + Math.min(lv, 3) : ""}"></i>
      <i class="lv-dot ${lv >= 3 ? "on-l3" : ""}"></i>
    </span>`;
  }

  /* ==================== Rich Note Rendering ==================== */
  function renderRichNoteHtml(raw, problemId) {
    if (!raw || !raw.trim()) return "";
    const maths = [];
    const protect = (s) => s.replace(/\$\$([\s\S]+?)\$\$|(?<!\\)\$([^\n$]+?)\$/g, (m) => {
      const idx = maths.length;
      maths.push(m);
      return `@@MATHTOKEN_${idx}@@`;
    });
    const restore = (s) => s.replace(/@@MATHTOKEN_(\d+)@@/g, (_, i) => escapeHtml(maths[Number(i)] || ""));
    const inlineFmt = (line) => {
      let h = escapeHtml(line);
      h = h.replace(/`([^`]+?)`/g, "<code>$1</code>");
      h = h.replace(/==([^=\n]+?)==/g, "<mark>$1</mark>");
      h = h.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
      h = h.replace(/(?<!\*)\*([^*\n]+?)\*(?!\*)/g, "<em>$1</em>");
      return restore(h);
    };

    const lines = protect(raw.replace(/\r\n/g, "\n")).split("\n");
    const out = [];
    let listType = null;
    const closeList = () => {
      if (listType) { out.push(listType === "ol" ? "</ol>" : "</ul>"); listType = null; }
    };

    lines.forEach((rawLine, lineIdx) => {
      const trimmed = rawLine.trim();
      if (!trimmed) { closeList(); return; }
      if (/^---+$/.test(trimmed)) { closeList(); out.push("<hr>"); return; }
      const todoM = rawLine.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
      if (todoM) {
        closeList();
        const ck = todoM[1].toLowerCase() === "x";
        const attr = problemId ? `data-todo-pid="${problemId}" data-todo-line="${lineIdx}"` : "disabled";
        out.push(`<label class="note-todo-row ${ck ? "is-done" : ""}"><input type="checkbox" ${ck ? "checked" : ""} ${attr}><span>${inlineFmt(todoM[2])}</span></label>`);
        return;
      }
      const hM = rawLine.match(/^\s*#{1,3}\s+(.*)$/);
      if (hM) { closeList(); out.push(`<h4>${inlineFmt(hM[1])}</h4>`); return; }
      const qM = rawLine.match(/^\s*>\s?(.*)$/);
      if (qM) { closeList(); out.push(`<blockquote>${inlineFmt(qM[1])}</blockquote>`); return; }
      const ulM = rawLine.match(/^\s*[-*]\s+(.*)$/);
      if (ulM) {
        if (listType !== "ul") { closeList(); out.push("<ul>"); listType = "ul"; }
        out.push(`<li>${inlineFmt(ulM[1])}</li>`);
        return;
      }
      const olM = rawLine.match(/^\s*\d+[.)]\s+(.*)$/);
      if (olM) {
        if (listType !== "ol") { closeList(); out.push("<ol>"); listType = "ol"; }
        out.push(`<li>${inlineFmt(olM[1])}</li>`);
        return;
      }
      closeList();
      out.push(`<p>${inlineFmt(rawLine)}</p>`);
    });
    closeList();
    return out.join("");
  }

  function bindNoteTodoCheckboxes(container) {
    container.querySelectorAll("input[data-todo-pid]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const pid = Number(cb.dataset.todoPid);
        const lineIdx = Number(cb.dataset.todoLine);
        const k = String(pid);
        const lines = (state.notes[k] || "").replace(/\r\n/g, "\n").split("\n");
        if (lines[lineIdx] !== undefined) {
          lines[lineIdx] = lines[lineIdx].replace(/^(\s*[-*]\s+\[)[ xX](\])/, (_, a, b) => a + (cb.checked ? "x" : " ") + b);
          state.notes[k] = lines.join("\n");
          touchNoteExtra(pid);
          saveState(false);
          const lbl = cb.closest(".note-todo-row");
          if (lbl) lbl.classList.toggle("is-done", cb.checked);
        }
      });
    });
  }

  async function hydrateGalleries(container, pid, allowDelete) {
    const grids = container.querySelectorAll(`.note-img-grid[data-pid="${pid}"]`);
    if (!grids.length) return;
    const ex = getNoteExtra(pid, false);
    const imgs = ex.images || [];
    if (!imgs.length) { grids.forEach((g) => { g.innerHTML = ""; }); return; }
    const dataMap = await NoteMediaDB.getMany(imgs.map((x) => x.id));
    grids.forEach((grid) => {
      grid.innerHTML = imgs.map((im) => {
        const src = dataMap[im.id] || "";
        if (!src) {
          return `<div class="note-img-item" style="display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--text-muted);padding:6px;text-align:center;">图片未同步</div>`;
        }
        return `<div class="note-img-item">
          <img src="${src}" alt="笔记图片" data-lightbox-src="${src}">
          ${allowDelete ? `<button type="button" class="note-img-del" data-del-img="${im.id}" data-del-pid="${pid}" aria-label="删除图片">×</button>` : ""}
        </div>`;
      }).join("");
      grid.querySelectorAll("img[data-lightbox-src]").forEach((img) => {
        img.addEventListener("click", () => openLightbox(img.dataset.lightboxSrc));
      });
      grid.querySelectorAll("button[data-del-img]").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (!confirm("删除这张笔记图片？")) return;
          const id = btn.dataset.delImg;
          const p = Number(btn.dataset.delPid);
          const eObj = getNoteExtra(p, true);
          eObj.images = (eObj.images || []).filter((x) => x.id !== id);
          eObj.updatedAt = nowStamp();
          await NoteMediaDB.del(id);
          saveState(false);
          hydrateGalleries(document, p, allowDelete);
          if (ui.tab === "quiz") renderQuizView();
        });
      });
    });
  }

  function openLightbox(src) {
    const lb = document.getElementById("lightbox");
    const img = document.getElementById("lightbox-img");
    if (!lb || !img) return;
    img.src = src;
    lb.hidden = false;
  }

  /* ==================== Header & Navigation ==================== */
  function updateHeader() {
    const titleEl = document.getElementById("header-title");
    const subEl = document.getElementById("header-sub");
    const actEl = document.getElementById("header-actions");
    const shell = document.getElementById("app-shell");

    const l3 = PROBLEMS.filter((p) => getProg(p.id).level === 3).length;
    const learned = PROBLEMS.filter((p) => getProg(p.id).level >= 1).length;
    const due = getDueReviewIds(getTodayStr()).length;
    const daysLeft = Math.max(0, diffDays(getTodayStr(), state.examDate || EXAM_DEFAULT));

    const tabNames = {
      quiz: "泛函 49 题",
      bank: "题库检索",
      notes: "套路与笔记",
      sync: "同步与设置"
    };
    if (titleEl) titleEl.textContent = tabNames[ui.tab] || "泛函 49 题";
    if (subEl) subEl.textContent = `已学 ${learned}/49 · L3 ${l3} · 到期 ${due} · 剩 ${daysLeft} 天`;

    if (shell) shell.classList.toggle("has-quiz-dock", ui.tab === "quiz" && !ui.done && ui.queue.length > 0);

    if (actEl) {
      const dark = resolvedTheme() === "dark";
      const cloakBtn = ui.tab === "quiz"
        ? `<button type="button" class="icon-btn ${prefs.formulaCloak ? "is-on" : ""}" id="hdr-cloak" aria-label="遮公式" title="遮公式">${prefs.formulaCloak ? ICO.eyeOff : ICO.eye}</button>`
        : "";
      actEl.innerHTML = `
        ${cloakBtn}
        <button type="button" class="icon-btn" id="hdr-theme" aria-label="切换深浅主题" title="切换主题">${dark ? ICO.sun : ICO.moon}</button>
      `;
      const themeBtn = document.getElementById("hdr-theme");
      if (themeBtn) themeBtn.onclick = toggleQuickTheme;
      const cBtn = document.getElementById("hdr-cloak");
      if (cBtn) cBtn.onclick = () => {
        prefs.formulaCloak = !prefs.formulaCloak;
        ui.revealedCloaks.clear();
        savePrefs();
        updateHeader();
        const card = document.querySelector("#view-quiz .quiz-card");
        const curId = ui.queue[ui.cursor];
        if (card && curId) applyFormulaCloak(card, curId);
        showToast(prefs.formulaCloak ? "已开启公式遮罩，点公式可揭晓" : "已关闭公式遮罩");
      };
    }
  }

  function switchTab(tab) {
    ui.tab = tab;
    document.querySelectorAll("#tab-bar .tab-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("is-active"));
    const target = document.getElementById("view-" + tab);
    if (target) target.classList.add("is-active");
    const main = document.getElementById("app-main");
    if (main) main.scrollTop = 0;

    updateHeader();
    if (tab === "quiz") renderQuizView();
    else if (tab === "bank") renderBankView();
    else if (tab === "notes") renderNotesTab();
    else if (tab === "sync") renderSyncTab();
  }

  /* ==================== TAB 1: QUIZ ==================== */
  function startQuiz(mode, customIds, label, focusPid) {
    ui.queueMode = mode;
    if (Array.isArray(customIds)) ui.customIds = customIds.slice();
    ui.queueLabel = label || "";

    let list = getQueueByMode(mode);
    if (ui.shuffle && !focusPid) list = shuffleArr(list);
    ui.queue = list;

    if (focusPid) {
      const idx = list.indexOf(focusPid);
      if (idx >= 0) ui.cursor = idx;
      else { ui.queue = [focusPid, ...list]; ui.cursor = 0; }
    } else {
      ui.cursor = 0;
    }

    resetQuizCardState();
    ui.startedAt = Date.now();
    ui.stats = { again: 0, fuzzy: 0, good: 0, upgraded: [] };
    ui.done = ui.queue.length === 0;

    if (ui.timerId) clearInterval(ui.timerId);
    if (!ui.done) {
      ui.timerId = setInterval(() => {
        const el = document.getElementById("quiz-timer");
        if (el && ui.tab === "quiz" && !ui.done) {
          el.textContent = formatSec((Date.now() - ui.itemStartedAt) / 1000);
        }
      }, 1000);
    }

    if (ui.tab !== "quiz") switchTab("quiz");
    else { updateHeader(); renderQuizView(); }
  }

  function resetQuizCardState() {
    ui.revealed = 0;
    ui.checked = {};
    ui.trapChecked = false;
    ui.intuitionOpen = false;
    ui.mnemonicOpen = false;
    ui.proofOpen = false;
    ui.notePreviewOpen = false;
    ui.itemStartedAt = Date.now();
  }

  function renderQuizDock(p) {
    const dock = document.getElementById("quiz-dock");
    if (!dock) return;
    if (!p || ui.done || ui.tab !== "quiz") {
      dock.innerHTML = "";
      return;
    }
    const totalSteps = p.skeleton.length;
    const allRevealed = ui.revealed >= totalSteps;
    const hasNote = hasProblemNote(p.id);
    const imgCnt = getProblemImgCount(p.id);

    if (!allRevealed) {
      dock.innerHTML = `
        <div class="dock-row">
          <button type="button" class="dock-sq-btn" id="dock-prev" ${ui.cursor <= 0 ? "disabled" : ""} aria-label="上一题">${ICO.prev}<span>上题</span></button>
          <button type="button" class="btn btn-primary dock-main-btn" id="dock-reveal">揭晓第 ${ui.revealed + 1} / ${totalSteps} 步</button>
          <button type="button" class="dock-sq-btn" id="dock-all" aria-label="全部揭晓"><span>全展</span></button>
          <button type="button" class="dock-sq-btn" id="dock-sketch" aria-label="演草板">${ICO.sketch}<span>草稿</span></button>
          <button type="button" class="dock-sq-btn" id="dock-note" aria-label="笔记">${ICO.pen}<span>笔记</span>${hasNote ? `<span class="dock-badge">${imgCnt || "✓"}</span>` : ""}</button>
        </div>`;
      document.getElementById("dock-prev").onclick = () => quizStepCursor(-1);
      document.getElementById("dock-reveal").onclick = revealNextStep;
      document.getElementById("dock-all").onclick = revealAllSteps;
      document.getElementById("dock-sketch").onclick = () => openSketchpad(p.id);
      document.getElementById("dock-note").onclick = () => openNoteSheet(p.id);
    } else {
      const checkedCount = p.skeleton.filter((_, i) => ui.checked[i]).length;
      let rec = 1;
      if (checkedCount === totalSteps) rec = 3;
      else if (checkedCount >= Math.ceil(totalSteps / 2)) rec = 2;
      dock.innerHTML = `
        <div class="rate-grid">
          <button type="button" class="rate-btn r1 ${rec === 1 ? "is-rec" : ""}" data-rate="1">
            ${rec === 1 ? `<span class="rate-rec-tag">建议</span>` : ""}
            <strong>不会</strong>
            <span>末位重考 · 降级</span>
          </button>
          <button type="button" class="rate-btn r2 ${rec === 2 ? "is-rec" : ""}" data-rate="2">
            ${rec === 2 ? `<span class="rate-rec-tag">建议</span>` : ""}
            <strong>模糊</strong>
            <span>明日再复</span>
          </button>
          <button type="button" class="rate-btn r3 ${rec === 3 ? "is-rec" : ""}" data-rate="3">
            ${rec === 3 ? `<span class="rate-rec-tag">建议</span>` : ""}
            <strong>会了</strong>
            <span>升级 · 2天后</span>
          </button>
        </div>`;
      dock.querySelectorAll("button[data-rate]").forEach((btn) => {
        btn.onclick = () => submitRating(Number(btn.dataset.rate));
      });
    }
  }

  function renderQuizView() {
    const view = document.getElementById("view-quiz");
    if (!view) return;
    const today = getTodayStr();
    const counts = {
      due: getDueReviewIds(today).length,
      under3: PROBLEMS.filter((p) => getProg(p.id).level < 3).length,
      flagged: PROBLEMS.filter((p) => getProg(p.id).flagged).length,
      boss: BOSS_IDS.length,
      all: PROBLEMS.length
    };

    const customChip = ui.queueMode === "custom"
      ? `<button type="button" class="pill-tab is-active" data-qmode="custom">${escapeHtml(ui.queueLabel || "筛选")} (${ui.customIds.length})</button>`
      : "";

    const toolbar = `
      <div class="quiz-toolbar">
        <div class="h-scroll">
          ${customChip}
          <button type="button" class="pill-tab ${ui.queueMode === "due" ? "is-active" : ""}" data-qmode="due">到期 ${counts.due}</button>
          <button type="button" class="pill-tab ${ui.queueMode === "under3" ? "is-active" : ""}" data-qmode="under3">未L3 ${counts.under3}</button>
          <button type="button" class="pill-tab ${ui.queueMode === "flagged" ? "is-active" : ""}" data-qmode="flagged">红圈 ${counts.flagged}</button>
          <button type="button" class="pill-tab ${ui.queueMode === "boss" ? "is-active" : ""}" data-qmode="boss">5★ ${counts.boss}</button>
          <button type="button" class="pill-tab ${ui.queueMode === "all" ? "is-active" : ""}" data-qmode="all">全部 49</button>
        </div>
        <div class="quiz-mini-tools">
          <button type="button" class="icon-btn ${ui.shuffle ? "is-on" : ""}" id="quiz-shuffle" aria-label="乱序" title="乱序">${ICO.shuffle}</button>
          <button type="button" class="icon-btn" id="quiz-restart" aria-label="重开" title="重开本轮">${ICO.refresh}</button>
        </div>
      </div>`;

    let body = "";
    let curProb = null;

    if (ui.done) {
      const totalAns = ui.stats.good + ui.stats.fuzzy + ui.stats.again;
      const elapsed = ui.startedAt ? Math.floor((Date.now() - ui.startedAt) / 1000) : 0;
      const upgHtml = ui.stats.upgraded.length
        ? ui.stats.upgraded.map((u) => `<span class="chip chip-l${u.newLv}">#${String(u.id).padStart(2, "0")} L${u.oldLv}→L${u.newLv}</span>`).join(" ")
        : `<span style="color:var(--text-muted);font-size:13px;">本轮暂无升级题目</span>`;
      body = `
        <div class="card done-card">
          <div class="done-title">${totalAns === 0 ? "当前队列暂无题目" : "本轮闭卷刷题完成"}</div>
          <div style="font-size:13px;color:var(--text-muted);">${totalAns === 0 ? "切换上方队列，例如「未L3」或「全部49」即可开刷。" : `累计用时 ${formatSec(elapsed)} · 共评 ${totalAns} 题`}</div>
          ${totalAns > 0 ? `
            <div class="kpi-3">
              <div class="kpi-box"><div class="kpi-val" style="color:var(--success)">${ui.stats.good}</div><div class="kpi-lbl">会了</div></div>
              <div class="kpi-box"><div class="kpi-val" style="color:var(--gold)">${ui.stats.fuzzy}</div><div class="kpi-lbl">模糊</div></div>
              <div class="kpi-box"><div class="kpi-val" style="color:var(--danger)">${ui.stats.again}</div><div class="kpi-lbl">不会</div></div>
            </div>
            <div style="margin-bottom:18px;">
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">本轮升级</div>
              <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:6px;">${upgHtml}</div>
            </div>` : `<div style="height:18px"></div>`}
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="done-under3">刷未达 L3</button>
            <button type="button" class="btn" id="done-boss">刷 5★ 压轴</button>
          </div>
        </div>`;
    } else {
      const id = ui.queue[ui.cursor];
      curProb = PROBLEM_BY_ID[id];
      const pr = getProg(id);
      const tac = TACTICS.find((t) => t.id === curProb.tactic);
      const totalSteps = curProb.skeleton.length;
      const allRevealed = ui.revealed >= totalSteps;
      const pct = Math.round(((ui.cursor + (allRevealed ? 1 : 0)) / Math.max(1, ui.queue.length)) * 100);

      const stepsHtml = ui.revealed === 0
        ? `<div class="step-placeholder">先在脑海或草稿纸默写骨架，再点底部「揭晓第 1 / ${totalSteps} 步」</div>`
        : curProb.skeleton.slice(0, ui.revealed).map((s, i) => {
          const ck = Boolean(ui.checked[i]);
          return `<label class="step-item ${ck ? "is-checked" : ""}">
            <input type="checkbox" class="step-cb" data-step-idx="${i}" ${ck ? "checked" : ""}>
            <span class="step-idx">${i + 1}</span>
            <span class="step-body">${s}</span>
          </label>`;
        }).join("");

      const checkedCount = curProb.skeleton.filter((_, i) => ui.checked[i]).length;
      const noteTxt = (state.notes[String(id)] || "").trim();
      const noteEx = getNoteExtra(id, false);
      const hasNote = hasProblemNote(id);
      const imgCnt = getProblemImgCount(id);

      const trapHtml = allRevealed ? `
        <div class="sec-block is-danger">
          <div class="sec-block-title">
            <span>阅卷踩分点自查</span>
            <label style="display:inline-flex;align-items:center;gap:5px;font-weight:600;color:var(--text);">
              <input type="checkbox" class="step-cb" style="margin:0;width:18px;height:18px;" id="trap-ck" ${ui.trapChecked ? "checked" : ""}> 写到了
            </label>
          </div>
          <div>${curProb.trap}</div>
        </div>` : "";

      const bonusHtml = (ui.proofOpen && curProb.bonus) ? `
        <div class="sec-block is-bonus">
          <div class="sec-block-title"><span>延伸：${curProb.bonus.title}</span></div>
          <div>${curProb.bonus.html}</div>
        </div>` : "";

      const proofHtml = `
        <button type="button" class="btn proof-toggle-btn" id="quiz-proof-toggle">
          <span>${ui.proofOpen ? "收起完整证明" : "查看完整证明"}</span>
          <span style="display:inline-flex;transform:${ui.proofOpen ? "rotate(180deg)" : "none"};transition:transform 0.18s;">${ICO.chevDown}</span>
        </button>
        ${ui.proofOpen ? `<div class="sec-block is-proof">${curProb.fullProof}<div class="fp-qed">■</div></div>${bonusHtml}` : ""}`;

      const noteSectionHtml = (allRevealed && hasNote) ? `
        <div class="sec-block" style="background:var(--surface);">
          <div class="sec-block-title">
            <span>我的笔记${imgCnt ? `（${imgCnt} 张图）` : ""}</span>
            <button type="button" class="btn btn-xs btn-soft" id="quiz-edit-note">编辑</button>
          </div>
          ${(noteEx.tags && noteEx.tags.length) ? `<div class="h-scroll" style="padding-bottom:6px;">${noteEx.tags.map((t) => `<span class="tag-chip is-active">${escapeHtml(t)}</span>`).join("")}</div>` : ""}
          ${noteTxt ? `<div class="note-preview-box">${renderRichNoteHtml(noteTxt, id)}</div>` : ""}
          ${imgCnt ? `<div class="note-img-grid" data-pid="${id}"></div>` : ""}
        </div>` : "";

      const topActionsAfterReveal = allRevealed ? `
        <div class="btn-row" style="margin-top:10px;">
          <button type="button" class="btn btn-sm btn-soft" id="quiz-prev-inline" ${ui.cursor <= 0 ? "disabled" : ""}>上一题</button>
          <button type="button" class="btn btn-sm btn-soft" id="quiz-sketch-inline">演草板</button>
          <button type="button" class="btn btn-sm btn-soft" id="quiz-note-inline">${hasNote ? "编辑笔记" : "记笔记"}</button>
        </div>` : "";

      body = `
        <div class="progress-strip">
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <span class="progress-label mono">${ui.cursor + 1} / ${ui.queue.length}</span>
        </div>

        <article class="quiz-card" id="quiz-card">
          <div class="quiz-meta-row">
            <div class="quiz-chips">
              <span class="chip chip-l${pr.level}">L${pr.level} ${levelLabel(pr.level)}</span>
              ${renderStars(curProb.stars)}
              ${tac ? `<span class="chip chip-gold">套路0${curProb.tactic}</span>` : ""}
            </div>
            <div class="quiz-meta-actions">
              <span class="timer-pill" id="quiz-timer">${formatSec((Date.now() - ui.itemStartedAt) / 1000)}</span>
              <button type="button" class="icon-btn ${pr.flagged ? "is-danger-on" : ""}" id="quiz-flag" style="min-width:34px;min-height:34px;" aria-label="红圈重点">${pr.flagged ? ICO.flagFill : ICO.flag}</button>
            </div>
          </div>

          <h2 class="quiz-title">第 ${String(curProb.id).padStart(2, "0")} 题 · ${escapeHtml(curProb.ref)}<br>${curProb.title}</h2>

          <div class="stmt-box">${curProb.statement}</div>

          <div class="hint-row">
            <button type="button" class="btn btn-xs ${ui.intuitionOpen ? "btn-primary" : "btn-soft"}" id="quiz-intuition-btn">${ui.intuitionOpen ? "收起直觉" : "看直觉提示"}</button>
            <button type="button" class="btn btn-xs ${ui.mnemonicOpen ? "btn-primary" : "btn-soft"}" id="quiz-mnemonic-btn">${ui.mnemonicOpen ? "收起口诀" : "看记忆口诀"}</button>
            ${tac ? `<button type="button" class="btn btn-xs btn-soft" id="quiz-tactic-btn">${escapeHtml(tac.name)}</button>` : ""}
          </div>
          ${ui.intuitionOpen ? `<div class="hint-panel is-gold"><div class="hint-panel-title">几何 / 解题直觉</div>${curProb.intuition}</div>` : ""}
          ${ui.mnemonicOpen ? `<div class="hint-panel"><div class="hint-panel-title" style="color:var(--primary)">考场口诀</div>${curProb.mnemonic}</div>` : ""}

          <div class="steps-head">
            <span>证明骨架（已揭晓 ${ui.revealed}/${totalSteps}）</span>
            <span>${allRevealed ? `已勾对 ${checkedCount}/${totalSteps}` : "勾选你写对的步骤"}</span>
          </div>
          <div class="step-list">${stepsHtml}</div>

          ${trapHtml}
          ${noteSectionHtml}
          ${proofHtml}
          ${topActionsAfterReveal}
        </article>`;
    }

    view.innerHTML = toolbar + body;
    updateHeader();
    renderQuizDock(curProb);

    // Bind toolbar events
    view.querySelectorAll("button[data-qmode]").forEach((b) => {
      b.onclick = () => startQuiz(b.dataset.qmode);
    });
    const shBtn = document.getElementById("quiz-shuffle");
    if (shBtn) shBtn.onclick = () => {
      ui.shuffle = !ui.shuffle;
      showToast(ui.shuffle ? "已开启乱序出题" : "已恢复顺序出题");
      startQuiz(ui.queueMode);
    };
    const reBtn = document.getElementById("quiz-restart");
    if (reBtn) reBtn.onclick = () => startQuiz(ui.queueMode);

    if (ui.done) {
      const du = document.getElementById("done-under3");
      if (du) du.onclick = () => startQuiz("under3");
      const db = document.getElementById("done-boss");
      if (db) db.onclick = () => startQuiz("boss");
      return;
    }

    if (curProb) {
      const flagBtn = document.getElementById("quiz-flag");
      if (flagBtn) flagBtn.onclick = () => {
        const pr = getProg(curProb.id);
        pr.flagged = !pr.flagged;
        saveState(false);
        showToast(pr.flagged ? "已加入红圈重点" : "已取消红圈");
        renderQuizView();
      };
      const intBtn = document.getElementById("quiz-intuition-btn");
      if (intBtn) intBtn.onclick = () => { ui.intuitionOpen = !ui.intuitionOpen; renderQuizView(); };
      const mneBtn = document.getElementById("quiz-mnemonic-btn");
      if (mneBtn) mneBtn.onclick = () => { ui.mnemonicOpen = !ui.mnemonicOpen; renderQuizView(); };
      const tacBtn = document.getElementById("quiz-tactic-btn");
      if (tacBtn) tacBtn.onclick = () => openTacticSheet(curProb.tactic);
      const prfBtn = document.getElementById("quiz-proof-toggle");
      if (prfBtn) prfBtn.onclick = () => { ui.proofOpen = !ui.proofOpen; renderQuizView(); };
      const trapCk = document.getElementById("trap-ck");
      if (trapCk) trapCk.onchange = () => { ui.trapChecked = trapCk.checked; };
      const editNoteBtn = document.getElementById("quiz-edit-note");
      if (editNoteBtn) editNoteBtn.onclick = () => openNoteSheet(curProb.id);
      const prevInline = document.getElementById("quiz-prev-inline");
      if (prevInline) prevInline.onclick = () => quizStepCursor(-1);
      const skInline = document.getElementById("quiz-sketch-inline");
      if (skInline) skInline.onclick = () => openSketchpad(curProb.id);
      const ntInline = document.getElementById("quiz-note-inline");
      if (ntInline) ntInline.onclick = () => openNoteSheet(curProb.id);

      view.querySelectorAll("input[data-step-idx]").forEach((cb) => {
        cb.onchange = () => {
          ui.checked[Number(cb.dataset.stepIdx)] = cb.checked;
          const lbl = cb.closest(".step-item");
          if (lbl) lbl.classList.toggle("is-checked", cb.checked);
          renderQuizDock(curProb);
          const headSpan = view.querySelector(".steps-head span:last-child");
          if (headSpan && ui.revealed >= curProb.skeleton.length) {
            const c = curProb.skeleton.filter((_, i) => ui.checked[i]).length;
            headSpan.textContent = `已勾对 ${c}/${curProb.skeleton.length}`;
          }
        };
      });

      const card = document.getElementById("quiz-card");
      renderMathIn(card);
      linkTheoremRefs(card, curProb.id);
      applyFormulaCloak(card, curProb.id);
      bindNoteTodoCheckboxes(card);
      hydrateGalleries(card, curProb.id, false);
    }
  }

  function quizStepCursor(delta) {
    const next = ui.cursor + delta;
    if (next < 0 || next >= ui.queue.length) return;
    ui.cursor = next;
    resetQuizCardState();
    const main = document.getElementById("app-main");
    if (main) main.scrollTop = 0;
    renderQuizView();
  }

  function revealNextStep() {
    const p = PROBLEM_BY_ID[ui.queue[ui.cursor]];
    if (!p) return;
    if (ui.revealed < p.skeleton.length) {
      ui.revealed++;
      renderQuizView();
      const items = document.querySelectorAll("#view-quiz .step-item");
      if (items.length) items[items.length - 1].scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function revealAllSteps() {
    const p = PROBLEM_BY_ID[ui.queue[ui.cursor]];
    if (!p) return;
    ui.revealed = p.skeleton.length;
    renderQuizView();
  }

  function submitRating(rating) {
    const id = ui.queue[ui.cursor];
    const p = PROBLEM_BY_ID[id];
    if (!p) return;
    const checkedCount = p.skeleton.filter((_, i) => ui.checked[i]).length;
    const { oldLv, newLv } = applyReviewRating(id, rating, checkedCount, p.skeleton.length);
    if (newLv > oldLv) ui.stats.upgraded.push({ id, oldLv, newLv });

    if (rating === 1) {
      ui.stats.again++;
      ui.queue.push(id);
      showToast(`#${String(id).padStart(2, "0")} 已放到本轮末尾再考`);
    } else if (rating === 2) {
      ui.stats.fuzzy++;
      showToast(`#${String(id).padStart(2, "0")} 明日继续巩固${newLv > oldLv ? `（升至 L${newLv}）` : ""}`);
    } else {
      ui.stats.good++;
      showToast(`#${String(id).padStart(2, "0")} 掌握良好${newLv > oldLv ? `（升至 L${newLv}）` : ""}`);
    }

    ui.cursor++;
    resetQuizCardState();
    const main = document.getElementById("app-main");
    if (main) main.scrollTop = 0;

    if (ui.cursor >= ui.queue.length) {
      ui.done = true;
      if (ui.timerId) { clearInterval(ui.timerId); ui.timerId = null; }
    }
    renderQuizView();
  }

  /* Swipe Left/Right on Quiz Card (safely ignores horizontal math scroll) */
  function bindQuizSwipe() {
    const main = document.getElementById("app-main");
    if (!main) return;
    let sx = 0, sy = 0, tracking = false;
    main.addEventListener("touchstart", (e) => {
      if (!prefs.swipeEnabled || ui.tab !== "quiz" || ui.done || e.touches.length !== 1) return;
      const target = e.target;
      if (target.closest(".katex-display, .h-scroll, textarea, input, select, canvas, button")) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    main.addEventListener("touchend", (e) => {
      if (!tracking || e.changedTouches.length !== 1) { tracking = false; return; }
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      tracking = false;
      if (Math.abs(dx) > 72 && Math.abs(dx) > Math.abs(dy) * 1.8) {
        if (dx > 0 && ui.cursor > 0) quizStepCursor(-1);
        else if (dx < 0 && ui.cursor < ui.queue.length - 1) quizStepCursor(1);
      }
    }, { passive: true });
  }

  /* ==================== TAB 2: BANK ==================== */
  function getFilteredBankIds() {
    const q = ui.bankQuery.trim().toLowerCase();
    return PROBLEMS.filter((p) => {
      if (ui.bankChap !== "all" && p.chap !== ui.bankChap) return false;
      const pr = getProg(p.id);
      if (ui.bankStatus === "l0" && pr.level !== 0) return false;
      if (ui.bankStatus === "l1" && pr.level !== 1) return false;
      if (ui.bankStatus === "l2" && pr.level !== 2) return false;
      if (ui.bankStatus === "l3" && pr.level !== 3) return false;
      if (ui.bankStatus === "under3" && pr.level >= 3) return false;
      if (ui.bankStatus === "flagged" && !pr.flagged) return false;
      if (ui.bankStatus === "noted" && !hasProblemNote(p.id)) return false;
      if (q) {
        const note = (state.notes[String(p.id)] || "").toLowerCase();
        if (!SEARCH_INDEX[p.id].includes(q) && !note.includes(q)) return false;
      }
      return true;
    }).map((p) => p.id);
  }

  function renderBankListOnly() {
    const listEl = document.getElementById("bank-list-wrap");
    const cntEl = document.getElementById("bank-count-label");
    const sendBtn = document.getElementById("bank-send-quiz");
    if (!listEl) return;
    const ids = getFilteredBankIds();
    if (cntEl) cntEl.textContent = `匹配 ${ids.length} / 49 题`;
    if (sendBtn) {
      sendBtn.textContent = `去刷这 ${ids.length} 题`;
      sendBtn.disabled = ids.length === 0;
      sendBtn.onclick = () => startQuiz("custom", ids, "筛选题组");
    }

    if (!ids.length) {
      listEl.innerHTML = `<div class="card" style="text-align:center;color:var(--text-muted);padding:28px 14px;">没有找到符合条件的题目</div>`;
      return;
    }

    listEl.innerHTML = ids.map((id) => {
      const p = PROBLEM_BY_ID[id];
      const pr = getProg(id);
      const hasNote = hasProblemNote(id);
      const imgCnt = getProblemImgCount(id);
      return `<div class="bank-item" data-open-id="${id}">
        <div class="bank-id ${pr.level > 0 ? "is-l" + pr.level : ""}">${String(id).padStart(2, "0")}</div>
        <div class="bank-body">
          <div class="bank-title">${p.title}</div>
          <div class="bank-meta">
            <span>${escapeHtml(p.ref)}</span>
            ${renderLvDots(pr.level)}
            ${renderStars(p.stars)}
            ${pr.flagged ? `<span class="chip chip-danger" style="padding:0 6px;font-size:10px;">红圈</span>` : ""}
            ${hasNote ? `<span class="chip chip-primary" style="padding:0 6px;font-size:10px;">笔记${imgCnt ? `·${imgCnt}图` : ""}</span>` : ""}
          </div>
        </div>
        <div class="bank-actions">
          <button type="button" class="icon-btn" style="min-width:34px;min-height:34px;" data-note-id="${id}" aria-label="编辑笔记">${ICO.pen}</button>
        </div>
      </div>`;
    }).join("");

    listEl.querySelectorAll(".bank-item[data-open-id]").forEach((row) => {
      row.addEventListener("click", (e) => {
        const nb = e.target.closest("button[data-note-id]");
        if (nb) { e.stopPropagation(); openNoteSheet(Number(nb.dataset.noteId)); return; }
        const id = Number(row.dataset.openId);
        startQuiz("custom", ids, "题库跳转", id);
      });
    });
    renderMathIn(listEl);
  }

  function renderBankView() {
    const view = document.getElementById("view-bank");
    if (!view) return;
    const chapPills = [{ id: "all", short: "全部章" }, ...CHAPTERS];
    const statusPills = [
      { id: "all", label: "全部" },
      { id: "under3", label: "未L3" },
      { id: "l0", label: "L0未学" },
      { id: "l1", label: "L1看懂" },
      { id: "l2", label: "L2骨架" },
      { id: "l3", label: "L3默写" },
      { id: "flagged", label: "红圈" },
      { id: "noted", label: "有笔记" }
    ];
    view.innerHTML = `
      <div class="search-bar">
        ${ICO.search}
        <input type="search" class="search-input" id="bank-search" placeholder="搜索题号、定理名、关键词、笔记…" value="${escapeHtml(ui.bankQuery)}">
        <button type="button" class="search-clear" id="bank-search-clear" ${ui.bankQuery ? "" : "hidden"} aria-label="清空">${ICO.x}</button>
      </div>
      <div class="h-scroll" id="bank-chap-pills">
        ${chapPills.map((c) => `<button type="button" class="pill-tab ${ui.bankChap === c.id ? "is-active" : ""}" data-chap="${c.id}">${escapeHtml(c.short)}</button>`).join("")}
      </div>
      <div class="h-scroll" id="bank-status-pills">
        ${statusPills.map((s) => `<button type="button" class="pill-tab ${ui.bankStatus === s.id ? "is-active" : ""}" data-st="${s.id}">${s.label}</button>`).join("")}
      </div>
      <div class="bank-summary-bar">
        <span id="bank-count-label"></span>
        <button type="button" class="btn btn-primary btn-xs" id="bank-send-quiz">去刷这些题</button>
      </div>
      <div id="bank-list-wrap"></div>`;

    const inp = document.getElementById("bank-search");
    const clr = document.getElementById("bank-search-clear");
    inp.oninput = () => {
      ui.bankQuery = inp.value;
      clr.hidden = !ui.bankQuery;
      renderBankListOnly();
    };
    clr.onclick = () => {
      ui.bankQuery = "";
      inp.value = "";
      clr.hidden = true;
      renderBankListOnly();
    };
    view.querySelectorAll("#bank-chap-pills button").forEach((b) => {
      b.onclick = () => {
        ui.bankChap = b.dataset.chap;
        view.querySelectorAll("#bank-chap-pills button").forEach((x) => x.classList.toggle("is-active", x === b));
        renderBankListOnly();
      };
    });
    view.querySelectorAll("#bank-status-pills button").forEach((b) => {
      b.onclick = () => {
        ui.bankStatus = b.dataset.st;
        view.querySelectorAll("#bank-status-pills button").forEach((x) => x.classList.toggle("is-active", x === b));
        renderBankListOnly();
      };
    });
    renderBankListOnly();
  }

  /* ==================== TAB 3: NOTES / TACTICS / STATS ==================== */
  function renderNotesTab() {
    const view = document.getElementById("view-notes");
    if (!view) return;
    const seg = `
      <div class="seg-tabs">
        <button type="button" class="seg-tab ${ui.notesSubTab === "notes" ? "is-active" : ""}" data-nsub="notes">我的笔记</button>
        <button type="button" class="seg-tab ${ui.notesSubTab === "tactics" ? "is-active" : ""}" data-nsub="tactics">8大套路</button>
        <button type="button" class="seg-tab ${ui.notesSubTab === "stats" ? "is-active" : ""}" data-nsub="stats">通关统计</button>
      </div>`;

    let body = "";
    if (ui.notesSubTab === "notes") {
      const notedIds = PROBLEMS.filter((p) => hasProblemNote(p.id)).map((p) => p.id);
      const tagSet = new Set(NOTE_PRESET_TAGS);
      notedIds.forEach((id) => (getNoteExtra(id, false).tags || []).forEach((t) => tagSet.add(t)));
      const filteredIds = notedIds.filter((id) => {
        if (ui.notesTagFilter === "all") return true;
        return (getNoteExtra(id, false).tags || []).includes(ui.notesTagFilter);
      });

      const tagBar = `<div class="h-scroll" style="margin-bottom:8px;">
        <button type="button" class="pill-tab ${ui.notesTagFilter === "all" ? "is-active" : ""}" data-ntag="all">全部 (${notedIds.length})</button>
        ${Array.from(tagSet).map((t) => `<button type="button" class="pill-tab ${ui.notesTagFilter === t ? "is-active" : ""}" data-ntag="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
      </div>`;

      const listHtml = filteredIds.length
        ? filteredIds.map((id) => {
          const p = PROBLEM_BY_ID[id];
          const txt = (state.notes[String(id)] || "").trim();
          const ex = getNoteExtra(id, false);
          const imgCnt = (ex.images || []).length;
          return `<div class="card">
            <div class="card-title">
              <span>#${String(id).padStart(2, "0")} ${escapeHtml(p.ref)}</span>
              <button type="button" class="btn btn-xs btn-soft" data-edit-note="${id}">编辑</button>
            </div>
            <div style="font-size:13px;font-weight:600;color:var(--text-soft);margin-bottom:6px;">${p.title}</div>
            ${(ex.tags && ex.tags.length) ? `<div class="h-scroll" style="padding-bottom:6px;">${ex.tags.map((t) => `<span class="tag-chip is-active">${escapeHtml(t)}</span>`).join("")}</div>` : ""}
            ${txt ? `<div class="note-preview-box">${renderRichNoteHtml(txt, id)}</div>` : `<div style="font-size:12.5px;color:var(--text-muted);">（仅含标签或图片）</div>`}
            ${imgCnt ? `<div class="note-img-grid" data-pid="${id}"></div>` : ""}
            ${ex.updatedAt ? `<div style="font-size:11px;color:var(--text-muted);margin-top:6px;">更新于 ${escapeHtml(ex.updatedAt)}</div>` : ""}
          </div>`;
        }).join("")
        : `<div class="card" style="text-align:center;color:var(--text-muted);padding:30px 14px;">
            <div style="margin-bottom:8px;">还没有符合条件的笔记</div>
            <div style="font-size:12.5px;">刷题时点底部「笔记」或「草稿」，就能记公式、打标签、插图片或手写推导。</div>
          </div>`;
      body = tagBar + listHtml;
    } else if (ui.notesSubTab === "tactics") {
      body = TACTICS.map((t) => {
        const pids = PROBLEMS.filter((p) => p.tactic === t.id).map((p) => p.id);
        return `<div class="tactic-card">
          <div class="tactic-head">
            <span class="tactic-name">套路 0${t.id} · ${escapeHtml(t.name)}</span>
            <button type="button" class="btn btn-xs btn-primary" data-tac-quiz="${t.id}">刷这 ${pids.length} 题</button>
          </div>
          <div class="tactic-trigger">触发信号：${t.trigger}</div>
          <div class="tactic-detail">${t.detail}</div>
          <div class="tactic-pids">${pids.map((id) => `<button type="button" class="chip chip-l${getProg(id).level}" data-tac-pid="${id}">#${String(id).padStart(2, "0")}</button>`).join("")}</div>
        </div>`;
      }).join("");
    } else {
      const cnt = [0, 0, 0, 0];
      PROBLEMS.forEach((p) => { cnt[getProg(p.id).level]++; });
      const flaggedCnt = PROBLEMS.filter((p) => getProg(p.id).flagged).length;
      const notedCnt = PROBLEMS.filter((p) => hasProblemNote(p.id)).length;
      const daysLeft = Math.max(0, diffDays(getTodayStr(), state.examDate || EXAM_DEFAULT));
      const masterPct = Math.round(((cnt[2] + cnt[3]) / PROBLEMS.length) * 100);

      const chapsHtml = CHAPTERS.map((c) => {
        const list = PROBLEMS.filter((p) => p.chap === c.id);
        const done = list.filter((p) => getProg(p.id).level >= 2).length;
        const l3 = list.filter((p) => getProg(p.id).level === 3).length;
        const pct = Math.round((done / Math.max(1, list.length)) * 100);
        return `<div class="chap-row">
          <div class="chap-row-top"><span>${escapeHtml(c.label)}</span><span class="mono" style="color:var(--text-muted)">L2+ ${done}/${list.length} · L3 ${l3}</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>`;
      }).join("");

      const bossHtml = BOSS_IDS.map((id) => {
        const p = PROBLEM_BY_ID[id];
        const pr = getProg(id);
        return `<button type="button" class="chip chip-l${pr.level}" style="padding:5px 9px;" data-stat-pid="${id}">#${String(id).padStart(2, "0")} ${escapeHtml(p.ref)} · L${pr.level}</button>`;
      }).join("");

      body = `
        <div class="card">
          <div class="card-title"><span>总体掌握度（L2 骨架及以上）</span><span class="mono" style="color:var(--primary)">${masterPct}%</span></div>
          <div class="progress-track" style="height:8px;margin-bottom:10px;"><div class="progress-fill" style="width:${masterPct}%"></div></div>
          <div style="font-size:12.5px;color:var(--text-muted);">距考试 ${escapeHtml(state.examDate)} 剩 <strong style="color:var(--text)">${daysLeft}</strong> 天 · 红圈 <strong>${flaggedCnt}</strong> 题 · 笔记 <strong>${notedCnt}</strong> 题</div>
        </div>
        <div class="stat-grid">
          <div class="kpi-box"><div class="kpi-val" style="color:var(--l3)">${cnt[3]}</div><div class="kpi-lbl">L3 默写</div></div>
          <div class="kpi-box"><div class="kpi-val" style="color:var(--l2)">${cnt[2]}</div><div class="kpi-lbl">L2 骨架</div></div>
          <div class="kpi-box"><div class="kpi-val" style="color:var(--l1)">${cnt[1]}</div><div class="kpi-lbl">L1 看懂</div></div>
          <div class="kpi-box"><div class="kpi-val" style="color:var(--l0)">${cnt[0]}</div><div class="kpi-lbl">L0 未学</div></div>
        </div>
        <div class="card"><div class="card-title">各章节进度</div>${chapsHtml}</div>
        <div class="card">
          <div class="card-title">5 道 5★ 压轴题</div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;">${bossHtml}</div>
        </div>`;
    }

    view.innerHTML = seg + body;
    view.querySelectorAll("button[data-nsub]").forEach((b) => {
      b.onclick = () => { ui.notesSubTab = b.dataset.nsub; renderNotesTab(); };
    });
    view.querySelectorAll("button[data-ntag]").forEach((b) => {
      b.onclick = () => { ui.notesTagFilter = b.dataset.ntag; renderNotesTab(); };
    });
    view.querySelectorAll("button[data-edit-note]").forEach((b) => {
      b.onclick = () => openNoteSheet(Number(b.dataset.editNote));
    });
    view.querySelectorAll("button[data-tac-quiz]").forEach((b) => {
      b.onclick = () => {
        const tid = Number(b.dataset.tacQuiz);
        const t = TACTICS.find((x) => x.id === tid);
        const pids = PROBLEMS.filter((p) => p.tactic === tid).map((p) => p.id);
        startQuiz("custom", pids, t ? `套路0${tid}` : "套路");
      };
    });
    view.querySelectorAll("button[data-tac-pid], button[data-stat-pid]").forEach((b) => {
      b.onclick = () => {
        const id = Number(b.dataset.tacPid || b.dataset.statPid);
        startQuiz("all", null, "", id);
      };
    });

    renderMathIn(view);
    bindNoteTodoCheckboxes(view);
    if (ui.notesSubTab === "notes") {
      PROBLEMS.filter((p) => getProblemImgCount(p.id) > 0).forEach((p) => hydrateGalleries(view, p.id, false));
    }
  }

  /* ==================== TAB 4: SYNC & SETTINGS ==================== */
  function isStandaloneMode() {
    return (window.navigator && window.navigator.standalone === true) ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  }

  async function buildBackupObject() {
    const media = {};
    const needed = [];
    Object.values(state.noteExtras || {}).forEach((ex) => {
      (ex.images || []).forEach((im) => { if (im && im.id) needed.push(im.id); });
    });
    if (needed.length) {
      Object.assign(media, await NoteMediaDB.getMany(needed));
    }
    return {
      exportedAt: new Date().toISOString(),
      app: "functional_analysis_49_workbench_v3",
      state,
      media
    };
  }

  function mergeTwoStates(localSt, remoteSt) {
    const merged = defaultState();
    merged.examDate = remoteSt.examDate || localSt.examDate || EXAM_DEFAULT;
    merged.theme = localSt.theme || remoteSt.theme || "light";
    merged.studyFilters = localSt.studyFilters || merged.studyFilters;

    // Progress merge: prefer newer lastReviewed; tie-break by higher reviews / level; OR flagged
    PROBLEMS.forEach((p) => {
      const k = String(p.id);
      const lp = (localSt.progress && localSt.progress[k]) || { level: 0, flagged: false, lastReviewed: null, nextReview: null, reviews: 0 };
      const rp = (remoteSt.progress && remoteSt.progress[k]) || { level: 0, flagged: false, lastReviewed: null, nextReview: null, reviews: 0 };
      const lDate = lp.lastReviewed || "";
      const rDate = rp.lastReviewed || "";
      let pick = lp;
      if (rDate > lDate) pick = rp;
      else if (rDate === lDate) {
        if ((rp.reviews || 0) > (lp.reviews || 0)) pick = rp;
        else if ((rp.reviews || 0) === (lp.reviews || 0) && (rp.level || 0) > (lp.level || 0)) pick = rp;
      }
      merged.progress[k] = {
        level: Math.max(0, Math.min(3, Number(pick.level) || 0)),
        flagged: Boolean(lp.flagged || rp.flagged),
        lastReviewed: pick.lastReviewed || null,
        nextReview: pick.nextReview || null,
        reviews: Math.max(Number(lp.reviews) || 0, Number(rp.reviews) || 0)
      };
    });

    // Notes + extras merge (never lose conflicting edits!)
    const allKeys = new Set([
      ...Object.keys(localSt.notes || {}),
      ...Object.keys(remoteSt.notes || {}),
      ...Object.keys(localSt.noteExtras || {}),
      ...Object.keys(remoteSt.noteExtras || {})
    ]);
    allKeys.forEach((k) => {
      const lt = String((localSt.notes && localSt.notes[k]) || "").trim();
      const rt = String((remoteSt.notes && remoteSt.notes[k]) || "").trim();
      const lex = (localSt.noteExtras && localSt.noteExtras[k]) || { tags: [], updatedAt: "", images: [] };
      const rex = (remoteSt.noteExtras && remoteSt.noteExtras[k]) || { tags: [], updatedAt: "", images: [] };
      const lUp = lex.updatedAt || "";
      const rUp = rex.updatedAt || "";

      if (lt && rt && lt !== rt) {
        if (rUp > lUp) {
          merged.notes[k] = rt + "\n\n---\n**合并保留的本地旧笔记：**\n" + lt;
        } else {
          merged.notes[k] = lt + "\n\n---\n**合并保留的另一端笔记：**\n" + rt;
        }
      } else {
        merged.notes[k] = lt || rt || "";
      }

      const tags = Array.from(new Set([...(lex.tags || []), ...(rex.tags || [])]));
      const imgMap = new Map();
      [...(lex.images || []), ...(rex.images || [])].forEach((im) => {
        if (im && im.id && !imgMap.has(im.id)) imgMap.set(im.id, im);
      });
      if (merged.notes[k] || tags.length || imgMap.size) {
        merged.noteExtras[k] = {
          tags,
          updatedAt: rUp > lUp ? rUp : (lUp || nowStamp()),
          images: Array.from(imgMap.values())
        };
      }
    });

    // Exam history dedupe by date + score
    const histMap = new Map();
    [...(localSt.examHistory || []), ...(remoteSt.examHistory || [])].forEach((h) => {
      if (!h || !h.date) return;
      const key = `${h.date}|${h.score}|${h.totalSec}`;
      if (!histMap.has(key)) histMap.set(key, h);
    });
    merged.examHistory = Array.from(histMap.values()).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20);
    return merged;
  }

  async function applyIncomingBackup(parsed, mode) {
    const incoming = parsed.state || parsed;
    if (!incoming || (!incoming.progress && !Array.isArray(incoming.masteredIds))) {
      throw new Error("无效的备份 JSON 格式");
    }
    pushSnapshot(mode === "merge" ? "合并导入前备份" : "覆盖导入前备份");

    let normalized = defaultState();
    if (incoming.progress) {
      normalized = Object.assign(defaultState(), incoming);
    } else {
      const tomorrow = capDate(addDays(getTodayStr(), 1), MAX_REVIEW_CAP);
      (incoming.masteredIds || []).forEach((id) => {
        if (PROBLEM_BY_ID[id]) { normalized.progress[String(id)].level = 2; normalized.progress[String(id)].nextReview = tomorrow; }
      });
      (incoming.flaggedIds || []).forEach((id) => { if (PROBLEM_BY_ID[id]) normalized.progress[String(id)].flagged = true; });
      normalized.notes = incoming.notes || {};
    }

    if (mode === "merge") state = mergeTwoStates(state, normalized);
    else state = normalized;
    ensureProgressShape();

    let imgRestored = 0;
    if (parsed.media && typeof parsed.media === "object") {
      for (const [id, dataUrl] of Object.entries(parsed.media)) {
        if (id && typeof dataUrl === "string" && dataUrl.startsWith("data:image/")) {
          await NoteMediaDB.put({ id, problemId: 0, dataUrl, size: dataUrl.length, createdAt: nowStamp() });
          imgRestored++;
        }
      }
    }
    saveState(false);
    applyAppearance();
    return imgRestored;
  }

  async function exportBackupJson() {
    try {
      const obj = await buildBackupObject();
      const jsonStr = JSON.stringify(obj, null, 2);
      const filename = `泛函49题进度备份_${getTodayStr()}.json`;
      const imgCnt = Object.keys(obj.media || {}).length;

      // Prefer native iOS Share Sheet so user can Save to Files / send via WeChat
      if (navigator.canShare && typeof File !== "undefined") {
        const file = new File([jsonStr], filename, { type: "application/json" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: filename });
            showToast(`已调起分享（含 ${imgCnt} 张笔记图）`);
            return;
          } catch (shareErr) {
            if (shareErr && shareErr.name === "AbortError") return;
          }
        }
      }

      const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`已导出 JSON（含 ${imgCnt} 张笔记图）`);
    } catch (e) {
      showToast("导出失败：" + e.message, 3600);
    }
  }

  /* UTF-8 safe Base64 helpers for GitHub API */
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  function base64ToUtf8(b64) {
    const clean = String(b64 || "").replace(/\s+/g, "");
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function recordSyncLog(msg) {
    syncCfg.lastSyncAt = nowStamp();
    syncCfg.lastSyncMsg = msg;
    saveSyncCfg();
    const el = document.getElementById("sync-log-text");
    if (el) el.textContent = `${syncCfg.lastSyncAt} · ${syncCfg.lastSyncMsg}`;
  }

  async function githubPush() {
    const token = syncCfg.ghToken.trim();
    const repo = syncCfg.ghRepo.trim();
    const branch = (syncCfg.ghBranch || "main").trim();
    const path = (syncCfg.ghPath || "fa49-backup.json").trim().replace(/^\/+/, "");
    if (!token || !repo) { showToast("请先填写 GitHub Token 和仓库名"); return; }
    ui.syncBusy = true;
    showToast("正在推送到 GitHub…");
    try {
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}`;
      const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
      let sha = null;
      const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
      if (getRes.ok) {
        const meta = await getRes.json();
        sha = meta.sha || null;
      } else if (getRes.status !== 404) {
        throw new Error(`读取远端失败 (HTTP ${getRes.status})`);
      }

      const payloadObj = await buildBackupObject();
      const body = {
        message: `Sync FA49 backup ${nowStamp()}`,
        content: utf8ToBase64(JSON.stringify(payloadObj)),
        branch
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(apiUrl, { method: "PUT", headers, body: JSON.stringify(body) });
      if (!putRes.ok) {
        const errTxt = await putRes.text();
        throw new Error(`推送失败 (HTTP ${putRes.status}): ${errTxt.slice(0, 80)}`);
      }
      recordSyncLog(`GitHub 推送成功（含 ${Object.keys(payloadObj.media || {}).length} 张图）`);
      showToast("已推送到 GitHub 私有仓库");
    } catch (e) {
      recordSyncLog("GitHub 推送失败：" + e.message);
      showToast("推送失败：" + e.message, 3800);
    } finally {
      ui.syncBusy = false;
    }
  }

  async function githubPull() {
    const token = syncCfg.ghToken.trim();
    const repo = syncCfg.ghRepo.trim();
    const branch = (syncCfg.ghBranch || "main").trim();
    const path = (syncCfg.ghPath || "fa49-backup.json").trim().replace(/^\/+/, "");
    if (!token || !repo) { showToast("请先填写 GitHub Token 和仓库名"); return; }
    ui.syncBusy = true;
    showToast("正在从 GitHub 拉取…");
    try {
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`;
      const res = await fetch(apiUrl, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(`拉取失败 (HTTP ${res.status})`);
      const meta = await res.json();
      let rawText = "";
      if (meta.content && meta.encoding === "base64") rawText = base64ToUtf8(meta.content);
      else if (meta.download_url) {
        const rawRes = await fetch(meta.download_url);
        rawText = await rawRes.text();
      } else throw new Error("远端文件内容为空");
      const parsed = JSON.parse(rawText);
      const cnt = await applyIncomingBackup(parsed, syncCfg.importMode || "merge");
      recordSyncLog(`GitHub 拉取并${syncCfg.importMode === "overwrite" ? "覆盖" : "合并"}成功（恢复 ${cnt} 张图）`);
      showToast("GitHub 同步成功");
      renderSyncTab();
    } catch (e) {
      recordSyncLog("GitHub 拉取失败：" + e.message);
      showToast("拉取失败：" + e.message, 3800);
    } finally {
      ui.syncBusy = false;
    }
  }

  function normLanBase() {
    return (syncCfg.lanUrl || "").trim().replace(/\/+$/, "");
  }
  async function lanPing() {
    const base = normLanBase();
    if (!base) { showToast("请先填写局域网同步地址"); return; }
    try {
      const res = await fetch(`${base}/api/ping`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      recordSyncLog(`局域网连接成功（${j.hasData ? "电脑端已有存档" : "电脑端暂无存档"}）`);
      showToast("已连通电脑同步助手");
    } catch (e) {
      showToast("连接失败，请确认同 Wi-Fi 且电脑已启动助手", 3400);
    }
  }
  async function lanPush() {
    const base = normLanBase();
    if (!base) { showToast("请先填写局域网同步地址"); return; }
    try {
      const obj = await buildBackupObject();
      const res = await fetch(`${base}/api/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(obj)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      recordSyncLog(`局域网推送成功（含 ${Object.keys(obj.media || {}).length} 张图）`);
      showToast("已推送到电脑");
    } catch (e) {
      showToast("局域网推送失败：" + e.message, 3400);
    }
  }
  async function lanPull() {
    const base = normLanBase();
    if (!base) { showToast("请先填写局域网同步地址"); return; }
    try {
      const res = await fetch(`${base}/api/sync`);
      if (!res.ok) throw new Error(res.status === 404 ? "电脑端还没有同步数据" : `HTTP ${res.status}`);
      const parsed = await res.json();
      const cnt = await applyIncomingBackup(parsed, syncCfg.importMode || "merge");
      recordSyncLog(`局域网拉取并${syncCfg.importMode === "overwrite" ? "覆盖" : "合并"}成功（${cnt} 张图）`);
      showToast("已从电脑拉取并合并");
      renderSyncTab();
    } catch (e) {
      showToast("局域网拉取失败：" + e.message, 3400);
    }
  }

  function renderSyncTab() {
    const view = document.getElementById("view-sync");
    if (!view) return;
    const standalone = isStandaloneMode();
    const swBanner = standalone
      ? `<div class="status-banner is-ok"><strong>已作为桌面独立 App 运行</strong> · 离线缓存状态：${escapeHtml(ui.swStatus)}</div>`
      : `<div class="status-banner is-warn"><strong>尚未添加到主屏幕</strong> · 离线缓存：${escapeHtml(ui.swStatus)}<br>在 iPhone Safari 点底部「<strong>分享</strong>」图标 → 选择「<strong>添加到主屏幕</strong>」，即可变成全屏离线刷题 App。</div>`;

    const snaps = getSnapshots();
    const snapHtml = snaps.length
      ? snaps.slice(0, 6).map((s, i) => `<div class="snap-item">
          <div><div style="font-weight:600;">${escapeHtml(s.label)}</div><div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(s.ts)}</div></div>
          <button type="button" class="btn btn-xs btn-soft" data-snap-idx="${i}">恢复</button>
        </div>`).join("")
      : `<div style="font-size:12.5px;color:var(--text-muted);">暂无快照（评分或导入前会自动保存）</div>`;

    view.innerHTML = `
      ${swBanner}

      <div class="card">
        <div class="card-title">JSON 备份同步（与电脑版 100% 互通）</div>
        <p class="card-desc">导出包含全部进度、文字/公式笔记、标签与笔记图片；导入支持智能合并，两边都改过也不会丢笔记。</p>
        <div class="field">
          <label>导入模式</label>
          <div class="radio-row" style="grid-template-columns:1fr 1fr;">
            <button type="button" class="radio-pill ${syncCfg.importMode === "merge" ? "is-active" : ""}" data-imode="merge">智能合并（推荐）</button>
            <button type="button" class="radio-pill ${syncCfg.importMode === "overwrite" ? "is-active" : ""}" data-imode="overwrite">完全覆盖本地</button>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="sync-export-json">导出备份 JSON</button>
          <button type="button" class="btn" id="sync-import-json">导入备份 JSON</button>
        </div>
        <div class="sync-log" id="sync-log-text">${syncCfg.lastSyncMsg ? `${escapeHtml(syncCfg.lastSyncAt)} · ${escapeHtml(syncCfg.lastSyncMsg)}` : "尚未进行过云端或局域网同步"}</div>
      </div>

      <div class="card">
        <div class="card-title">GitHub 私有仓库云同步（可选）</div>
        <p class="card-desc">Token 仅保存在本机浏览器中，不会随导出 JSON 外泄。</p>
        <div class="field"><label>GitHub Token (Fine-grained Contents 读写权限)</label><input type="password" class="text-input" id="gh-token" placeholder="github_pat_..." value="${escapeHtml(syncCfg.ghToken)}"></div>
        <div class="field"><label>仓库名 (owner/repo)</label><input type="text" class="text-input" id="gh-repo" placeholder="例如 zhangsan/fa49-notes" value="${escapeHtml(syncCfg.ghRepo)}"></div>
        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;">
          <div class="field"><label>分支</label><input type="text" class="text-input" id="gh-branch" value="${escapeHtml(syncCfg.ghBranch)}"></div>
          <div class="field"><label>文件路径</label><input type="text" class="text-input" id="gh-path" value="${escapeHtml(syncCfg.ghPath)}"></div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-soft" id="gh-push">推送到 GitHub</button>
          <button type="button" class="btn btn-primary" id="gh-pull">拉取并合并</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">局域网直连同步（同 Wi-Fi）</div>
        <p class="card-desc">电脑运行 <code>局域网预览与同步助手.py</code> 后，把打印的手机地址填在下面。</p>
        <div class="field"><label>电脑端助手地址</label><input type="url" class="text-input" id="lan-url" placeholder="http://192.168.1.8:8765" value="${escapeHtml(syncCfg.lanUrl)}"></div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm btn-soft" id="lan-ping">测试连接</button>
          <button type="button" class="btn btn-sm btn-soft" id="lan-push">推到电脑</button>
          <button type="button" class="btn btn-sm btn-primary" id="lan-pull">拉取合并</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">偏好设置</div>
        <div class="field">
          <label>外观主题</label>
          <div class="radio-row">
            <button type="button" class="radio-pill ${prefs.themeMode === "auto" ? "is-active" : ""}" data-tmode="auto">跟随系统</button>
            <button type="button" class="radio-pill ${prefs.themeMode === "light" ? "is-active" : ""}" data-tmode="light">学术浅色</button>
            <button type="button" class="radio-pill ${prefs.themeMode === "dark" ? "is-active" : ""}" data-tmode="dark">护眼深色</button>
          </div>
        </div>
        <div class="field">
          <label>公式与正文字号</label>
          <div class="radio-row">
            <button type="button" class="radio-pill ${prefs.fontScale === "sm" ? "is-active" : ""}" data-fscale="sm">紧凑</button>
            <button type="button" class="radio-pill ${prefs.fontScale === "md" ? "is-active" : ""}" data-fscale="md">舒适</button>
            <button type="button" class="radio-pill ${prefs.fontScale === "lg" ? "is-active" : ""}" data-fscale="lg">大字</button>
          </div>
        </div>
        <div class="setting-row">
          <div><div class="setting-row-title">左右轻滑切题</div><div class="setting-row-sub">在公式框内滑动不会误触发</div></div>
          <button type="button" class="switch ${prefs.swipeEnabled ? "is-on" : ""}" id="pref-swipe" aria-label="左右轻滑切题"></button>
        </div>
        <div class="setting-row">
          <div><div class="setting-row-title">默认遮挡块级公式</div><div class="setting-row-sub">点一下模糊区域即可揭晓</div></div>
          <button type="button" class="switch ${prefs.formulaCloak ? "is-on" : ""}" id="pref-cloak" aria-label="遮公式"></button>
        </div>
        <div class="field" style="margin-top:10px;margin-bottom:0;">
          <label>考试日期</label>
          <input type="date" class="text-input" id="pref-exam-date" value="${escapeHtml(state.examDate || EXAM_DEFAULT)}">
        </div>
      </div>

      <div class="card">
        <div class="card-title">本地安全快照</div>
        ${snapHtml}
      </div>

      <div class="card">
        <div class="card-title" style="color:var(--danger)">危险操作</div>
        <button type="button" class="btn btn-danger btn-block" id="btn-reset-all">清空本地进度与笔记（会先留快照）</button>
      </div>`;

    view.querySelectorAll("button[data-imode]").forEach((b) => {
      b.onclick = () => {
        syncCfg.importMode = b.dataset.imode;
        saveSyncCfg();
        view.querySelectorAll("button[data-imode]").forEach((x) => x.classList.toggle("is-active", x === b));
      };
    });
    document.getElementById("sync-export-json").onclick = exportBackupJson;
    document.getElementById("sync-import-json").onclick = () => {
      const inp = document.getElementById("import-json-input");
      inp.value = "";
      inp.click();
    };

    const bindCfg = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.oninput = () => { syncCfg[key] = el.value; saveSyncCfg(); };
    };
    bindCfg("gh-token", "ghToken");
    bindCfg("gh-repo", "ghRepo");
    bindCfg("gh-branch", "ghBranch");
    bindCfg("gh-path", "ghPath");
    bindCfg("lan-url", "lanUrl");

    document.getElementById("gh-push").onclick = githubPush;
    document.getElementById("gh-pull").onclick = githubPull;
    document.getElementById("lan-ping").onclick = lanPing;
    document.getElementById("lan-push").onclick = lanPush;
    document.getElementById("lan-pull").onclick = lanPull;

    view.querySelectorAll("button[data-tmode]").forEach((b) => {
      b.onclick = () => {
        prefs.themeMode = b.dataset.tmode;
        savePrefs();
        applyAppearance();
        view.querySelectorAll("button[data-tmode]").forEach((x) => x.classList.toggle("is-active", x === b));
      };
    });
    view.querySelectorAll("button[data-fscale]").forEach((b) => {
      b.onclick = () => {
        prefs.fontScale = b.dataset.fscale;
        savePrefs();
        applyAppearance();
        view.querySelectorAll("button[data-fscale]").forEach((x) => x.classList.toggle("is-active", x === b));
      };
    });
    document.getElementById("pref-swipe").onclick = (e) => {
      prefs.swipeEnabled = !prefs.swipeEnabled;
      savePrefs();
      e.currentTarget.classList.toggle("is-on", prefs.swipeEnabled);
    };
    document.getElementById("pref-cloak").onclick = (e) => {
      prefs.formulaCloak = !prefs.formulaCloak;
      ui.revealedCloaks.clear();
      savePrefs();
      e.currentTarget.classList.toggle("is-on", prefs.formulaCloak);
    };
    document.getElementById("pref-exam-date").onchange = (e) => {
      if (e.target.value) { state.examDate = e.target.value; saveState(false); updateHeader(); }
    };
    view.querySelectorAll("button[data-snap-idx]").forEach((b) => {
      b.onclick = () => restoreSnapshot(Number(b.dataset.snapIdx));
    });
    document.getElementById("btn-reset-all").onclick = async () => {
      if (!confirm("确定清空所有进度、笔记和笔记图片吗？（清空前会自动保存一份文字进度快照）")) return;
      pushSnapshot("重置前备份");
      const keepTheme = state.theme;
      state = defaultState();
      state.theme = keepTheme;
      await NoteMediaDB.clear();
      saveState(false);
      showToast("已重置全部数据");
      startQuiz("all");
      renderSyncTab();
    };
  }

  /* ==================== Bottom Sheets (Note Editor / Theorem / Tactic) ==================== */
  function openSheet(titleHtml, bodyHtml) {
    document.getElementById("sheet-head").innerHTML = `<div class="sheet-title">${titleHtml}</div>
      <button type="button" class="icon-btn" id="sheet-close-btn" style="min-width:36px;min-height:36px;" aria-label="关闭">${ICO.x}</button>`;
    const body = document.getElementById("sheet-body");
    body.innerHTML = bodyHtml;
    document.getElementById("sheet-backdrop").hidden = false;
    document.getElementById("bottom-sheet").hidden = false;
    document.getElementById("sheet-close-btn").onclick = closeSheet;
    return body;
  }
  function closeSheet() {
    document.getElementById("sheet-backdrop").hidden = true;
    document.getElementById("bottom-sheet").hidden = true;
    ui.activeSheetPid = 0;
  }

  function openTheoremSheet(pid) {
    const p = PROBLEM_BY_ID[pid];
    if (!p) return;
    const body = openSheet(
      `速览 · #${String(p.id).padStart(2, "0")} ${escapeHtml(p.ref)}`,
      `<div style="font-family:var(--font-serif);font-size:17px;font-weight:700;margin-bottom:8px;">${p.title}</div>
       <div class="stmt-box">${p.statement}</div>
       <div class="hint-panel is-gold"><div class="hint-panel-title">核心直觉</div>${p.intuition}</div>
       <div class="step-list" style="margin-bottom:10px;">
         ${p.skeleton.map((s, i) => `<div class="step-item"><span class="step-idx">${i + 1}</span><span class="step-body">${s}</span></div>`).join("")}
       </div>
       <button type="button" class="btn btn-primary btn-block" id="xref-jump-btn">切去刷这道题</button>`
    );
    renderMathIn(body);
    document.getElementById("xref-jump-btn").onclick = () => {
      closeSheet();
      startQuiz("all", null, "", pid);
    };
  }

  function openTacticSheet(tid) {
    const t = TACTICS.find((x) => x.id === tid);
    if (!t) return;
    const pids = PROBLEMS.filter((p) => p.tactic === tid).map((p) => p.id);
    const body = openSheet(
      `套路 0${t.id} · ${escapeHtml(t.name)}`,
      `<div class="tactic-trigger">触发信号：${t.trigger}</div>
       <div class="tactic-detail">${t.detail}</div>
       <button type="button" class="btn btn-primary btn-block" id="tac-sheet-quiz">只刷这套路的 ${pids.length} 道题</button>`
    );
    renderMathIn(body);
    document.getElementById("tac-sheet-quiz").onclick = () => {
      closeSheet();
      startQuiz("custom", pids, `套路0${tid}`);
    };
  }

  function openNoteSheet(pid) {
    const p = PROBLEM_BY_ID[pid];
    if (!p) return;
    ui.activeSheetPid = pid;
    const ex = getNoteExtra(pid, false);
    const allTags = Array.from(new Set([...NOTE_PRESET_TAGS, ...(ex.tags || [])]));
    const curText = state.notes[String(pid)] || "";

    const body = openSheet(
      `笔记 · #${String(pid).padStart(2, "0")} ${escapeHtml(p.ref)}`,
      `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px;">
         <div class="seg-tabs" style="grid-template-columns:1fr 1fr;margin:0;flex:1;">
           <button type="button" class="seg-tab ${ui.activeSheetTab === "edit" ? "is-active" : ""}" id="nt-tab-edit">编辑</button>
           <button type="button" class="seg-tab ${ui.activeSheetTab === "preview" ? "is-active" : ""}" id="nt-tab-prev">公式预览</button>
         </div>
         <button type="button" class="btn btn-sm btn-soft" id="nt-open-sketch">${ICO.sketch} 手写图</button>
       </div>

       <div class="h-scroll" id="nt-tags-bar" style="margin-bottom:8px;">
         ${allTags.map((t) => `<button type="button" class="tag-chip ${(ex.tags || []).includes(t) ? "is-active" : ""}" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
         <button type="button" class="tag-chip" id="nt-add-tag">+ 标签</button>
       </div>

       <div id="nt-edit-pane" ${ui.activeSheetTab === "edit" ? "" : "hidden"}>
         <div class="h-scroll" style="margin-bottom:7px;">
           ${NOTE_SYM_LIST.map((s) => `<button type="button" class="sym-btn" data-tex="${escapeHtml(s.tex)}">${escapeHtml(s.label)}</button>`).join("")}
         </div>
         <textarea class="note-textarea" id="nt-textarea" placeholder="支持 Markdown（**加粗**、==高亮==、- [ ] 待办）和 LaTeX（$‖Tx‖ ≤ M‖x‖$）…">${escapeHtml(curText)}</textarea>
       </div>
       <div id="nt-prev-pane" class="note-preview-box" style="min-height:170px;" ${ui.activeSheetTab === "preview" ? "" : "hidden"}></div>

       <div style="display:flex;gap:8px;margin-top:10px;">
         <button type="button" class="btn btn-sm btn-soft" style="flex:1;" id="nt-add-img">${ICO.image} 拍照 / 相册插图</button>
         <button type="button" class="btn btn-sm btn-primary" style="flex:1;" id="nt-done">完成</button>
       </div>
       <div class="note-img-grid" data-pid="${pid}" id="nt-gallery"></div>`
    );

    const ta = document.getElementById("nt-textarea");
    const editPane = document.getElementById("nt-edit-pane");
    const prevPane = document.getElementById("nt-prev-pane");
    const tabEdit = document.getElementById("nt-tab-edit");
    const tabPrev = document.getElementById("nt-tab-prev");

    const refreshPreview = () => {
      const val = state.notes[String(pid)] || "";
      prevPane.innerHTML = val.trim() ? renderRichNoteHtml(val, pid) : `<span style="color:var(--text-muted)">暂无文字笔记</span>`;
      renderMathIn(prevPane);
      bindNoteTodoCheckboxes(prevPane);
    };

    ta.oninput = () => {
      state.notes[String(pid)] = ta.value;
      touchNoteExtra(pid);
      saveState(false);
    };
    tabEdit.onclick = () => {
      ui.activeSheetTab = "edit";
      tabEdit.classList.add("is-active");
      tabPrev.classList.remove("is-active");
      editPane.hidden = false;
      prevPane.hidden = true;
    };
    tabPrev.onclick = () => {
      ui.activeSheetTab = "preview";
      tabPrev.classList.add("is-active");
      tabEdit.classList.remove("is-active");
      editPane.hidden = true;
      prevPane.hidden = false;
      refreshPreview();
    };
    if (ui.activeSheetTab === "preview") refreshPreview();

    body.querySelectorAll("button[data-tex]").forEach((btn) => {
      btn.onclick = () => {
        const tex = btn.dataset.tex;
        const start = ta.selectionStart || ta.value.length;
        const end = ta.selectionEnd || start;
        const insert = `$${tex}$`;
        ta.value = ta.value.slice(0, start) + insert + ta.value.slice(end);
        ta.selectionStart = ta.selectionEnd = start + insert.length;
        ta.focus();
        state.notes[String(pid)] = ta.value;
        touchNoteExtra(pid);
        saveState(false);
      };
    });

    body.querySelectorAll("#nt-tags-bar button[data-tag]").forEach((btn) => {
      btn.onclick = () => {
        const tag = btn.dataset.tag;
        const obj = touchNoteExtra(pid);
        if (!Array.isArray(obj.tags)) obj.tags = [];
        if (obj.tags.includes(tag)) obj.tags = obj.tags.filter((x) => x !== tag);
        else obj.tags.push(tag);
        btn.classList.toggle("is-active", obj.tags.includes(tag));
        saveState(false);
      };
    });
    document.getElementById("nt-add-tag").onclick = () => {
      const name = prompt("输入自定义标签（如：考前二刷）");
      if (!name || !name.trim()) return;
      const t = name.trim().slice(0, 12);
      const obj = touchNoteExtra(pid);
      if (!Array.isArray(obj.tags)) obj.tags = [];
      if (!obj.tags.includes(t)) obj.tags.push(t);
      saveState(false);
      openNoteSheet(pid);
    };
    document.getElementById("nt-add-img").onclick = () => {
      const inp = document.getElementById("note-image-input");
      inp.value = "";
      inp.click();
    };
    document.getElementById("nt-open-sketch").onclick = () => openSketchpad(pid);
    document.getElementById("nt-done").onclick = () => {
      closeSheet();
      renderAll();
    };

    hydrateGalleries(body, pid, true);
  }

  /* Image compression before saving into IndexedDB */
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("读取图片失败"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("图片解码失败"));
        img.onload = () => {
          const maxW = 1280;
          const scale = img.width > maxW ? (maxW / img.width) : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const cv = document.createElement("canvas");
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve({ dataUrl: cv.toDataURL("image/jpeg", 0.78), w, h });
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  async function saveImageToProblem(pid, dataUrl, w, h) {
    const id = `img_${pid}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const record = { id, problemId: pid, dataUrl, size: dataUrl.length, createdAt: nowStamp() };
    await NoteMediaDB.put(record);
    const ex = touchNoteExtra(pid);
    if (!Array.isArray(ex.images)) ex.images = [];
    ex.images.push({ id, caption: "", createdAt: record.createdAt, w, h });
    saveState(false);
    if (ui.activeSheetPid === pid) {
      hydrateGalleries(document.getElementById("sheet-body"), pid, true);
    }
    if (ui.tab === "quiz") renderQuizView();
    if (ui.tab === "notes") renderNotesTab();
  }

  /* ==================== Fullscreen Touch Sketchpad ==================== */
  let sketchCtx = null;
  let sketchHistory = [];
  let sketchColor = "#111827";
  let sketchEraser = false;

  function resizeSketchCanvas() {
    const wrap = document.getElementById("sketch-canvas-wrap");
    const cv = document.getElementById("sketch-canvas");
    if (!wrap || !cv) return;
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.floor(rect.width * dpr));
    cv.height = Math.max(1, Math.floor(rect.height * dpr));
    sketchCtx = cv.getContext("2d");
    sketchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sketchCtx.lineCap = "round";
    sketchCtx.lineJoin = "round";
    sketchCtx.fillStyle = "#FFFEFA";
    sketchCtx.fillRect(0, 0, rect.width, rect.height);
    // Faint ruled lines for clean proofs
    sketchCtx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    sketchCtx.lineWidth = 1;
    for (let y = 32; y < rect.height; y += 32) {
      sketchCtx.beginPath();
      sketchCtx.moveTo(0, y);
      sketchCtx.lineTo(rect.width, y);
      sketchCtx.stroke();
    }
    sketchHistory = [];
  }

  function openSketchpad(pid) {
    ui.sketchPid = pid;
    const ov = document.getElementById("sketch-overlay");
    document.getElementById("sketch-title").textContent = `演草板 · 第 ${String(pid).padStart(2, "0")} 题`;
    ov.hidden = false;
    requestAnimationFrame(() => resizeSketchCanvas());
  }

  function initSketchpadEvents() {
    const cv = document.getElementById("sketch-canvas");
    let drawing = false;
    let lastX = 0, lastY = 0;

    const getPt = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const pushUndo = () => {
      if (!sketchCtx) return;
      sketchHistory.push(cv.toDataURL("image/png"));
      if (sketchHistory.length > 15) sketchHistory.shift();
    };

    cv.addEventListener("pointerdown", (e) => {
      if (!sketchCtx) return;
      cv.setPointerCapture(e.pointerId);
      pushUndo();
      drawing = true;
      const p = getPt(e);
      lastX = p.x; lastY = p.y;
      sketchCtx.beginPath();
      sketchCtx.fillStyle = sketchEraser ? "#FFFEFA" : sketchColor;
      const rad = sketchEraser ? 10 : 1.3;
      sketchCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      sketchCtx.fill();
    });
    cv.addEventListener("pointermove", (e) => {
      if (!drawing || !sketchCtx) return;
      const p = getPt(e);
      sketchCtx.beginPath();
      sketchCtx.moveTo(lastX, lastY);
      sketchCtx.lineTo(p.x, p.y);
      sketchCtx.strokeStyle = sketchEraser ? "#FFFEFA" : sketchColor;
      sketchCtx.lineWidth = sketchEraser ? 22 : (e.pressure ? Math.max(1.4, e.pressure * 4.2) : 2.4);
      sketchCtx.stroke();
      lastX = p.x; lastY = p.y;
    });
    const endDraw = () => { drawing = false; };
    cv.addEventListener("pointerup", endDraw);
    cv.addEventListener("pointercancel", endDraw);

    document.querySelectorAll("#sketch-toolbar .sw-color").forEach((b) => {
      b.onclick = () => {
        sketchColor = b.dataset.color;
        sketchEraser = false;
        document.getElementById("sketch-eraser").classList.remove("is-active");
        document.querySelectorAll("#sketch-toolbar .sw-color").forEach((x) => x.classList.toggle("is-active", x === b));
      };
    });
    document.getElementById("sketch-eraser").onclick = (e) => {
      sketchEraser = !sketchEraser;
      e.currentTarget.classList.toggle("is-active", sketchEraser);
    };
    document.getElementById("sketch-undo").onclick = () => {
      if (!sketchHistory.length || !sketchCtx) return;
      const prev = sketchHistory.pop();
      const im = new Image();
      im.onload = () => {
        const r = cv.getBoundingClientRect();
        sketchCtx.drawImage(im, 0, 0, r.width, r.height);
      };
      im.src = prev;
    };
    document.getElementById("sketch-clear").onclick = () => resizeSketchCanvas();
    document.getElementById("sketch-close").onclick = () => { document.getElementById("sketch-overlay").hidden = true; };
    document.getElementById("sketch-save").onclick = async () => {
      if (!ui.sketchPid) return;
      const dataUrl = cv.toDataURL("image/jpeg", 0.80);
      await saveImageToProblem(ui.sketchPid, dataUrl, cv.width, cv.height);
      document.getElementById("sketch-overlay").hidden = true;
      showToast("手写草稿已保存到本题笔记");
    };
  }

  function renderAll() {
    updateHeader();
    if (ui.tab === "quiz") renderQuizView();
    else if (ui.tab === "bank") renderBankView();
    else if (ui.tab === "notes") renderNotesTab();
    else if (ui.tab === "sync") renderSyncTab();
  }

  /* ==================== Service Worker Registration ==================== */
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      ui.swStatus = "当前浏览器不支持离线缓存";
      return;
    }
    if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      ui.swStatus = "需在 HTTPS 或 localhost 下启用";
      return;
    }
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).then((reg) => {
      ui.swStatus = reg.active ? "已激活 · 完全离线可用" : "正在缓存离线资源…";
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        if (nw) nw.addEventListener("statechange", () => {
          if (nw.state === "activated") {
            ui.swStatus = "已激活 · 完全离线可用";
            if (ui.tab === "sync") renderSyncTab();
          }
        });
      });
      if (ui.tab === "sync") renderSyncTab();
    }).catch((err) => {
      ui.swStatus = "缓存注册失败：" + (err && err.message ? err.message : "未知错误");
    });

    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  }

  /* ==================== Boot ==================== */
  function init() {
    loadAllStorage();
    applyAppearance();

    // Bottom tabs
    document.querySelectorAll("#tab-bar .tab-btn").forEach((b) => {
      b.onclick = () => switchTab(b.dataset.tab);
    });

    // Backdrop & lightbox
    document.getElementById("sheet-backdrop").onclick = closeSheet;
    document.getElementById("lightbox-close").onclick = () => { document.getElementById("lightbox").hidden = true; };
    document.getElementById("lightbox").onclick = (e) => {
      if (e.target.id === "lightbox") document.getElementById("lightbox").hidden = true;
    };

    // Import JSON input
    document.getElementById("import-json-input").onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const cnt = await applyIncomingBackup(parsed, syncCfg.importMode || "merge");
          recordSyncLog(`本地导入${syncCfg.importMode === "overwrite" ? "覆盖" : "合并"}成功（恢复 ${cnt} 张图）`);
          showToast(cnt ? `导入成功（已恢复 ${cnt} 张图片）` : "进度与笔记导入成功");
          renderAll();
        } catch (err) {
          showToast("导入失败：" + err.message, 3800);
        }
      };
      reader.readAsText(file, "utf-8");
    };

    // Note image input
    document.getElementById("note-image-input").onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file || !ui.activeSheetPid) return;
      try {
        showToast("正在压缩并保存图片…");
        const { dataUrl, w, h } = await compressImageFile(file);
        await saveImageToProblem(ui.activeSheetPid, dataUrl, w, h);
        showToast("图片已添加到本题笔记");
      } catch (err) {
        showToast("插图失败：" + err.message, 3600);
      }
    };

    // Follow OS theme changes when themeMode is auto
    if (window.matchMedia) {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (ev) => {
        if (prefs.themeMode === "auto") {
          state.theme = ev.matches ? "dark" : "light";
          applyAppearance();
        }
      });
    }

    initSketchpadEvents();
    bindQuizSwipe();
    registerServiceWorker();

    // Start in "due" if there are due items, else "under3"
    const due = getDueReviewIds(getTodayStr());
    startQuiz(due.length > 0 ? "due" : "under3");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
