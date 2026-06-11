/**
 * game.js — 游戏入口
 * 接线：engine ↔ ui ↔ electron api
 */

import {
  tick, buyCard, sellCard, resolveEvent, upgradeCard,
  getAvailableCombos, canLaunchCombo, launchCombo,
  getAvailableUpgrades, getCardPrice, dismissQuarterReport,
  getPerSecond, getEndingDef, serialize, deserialize, freshState,
  applyFounderBonus,
  CARDS, CONFIG, UPGRADES, ACHIEVEMENTS, COMPETITORS, ENDINGS,
} from './engine.js';

import {
  renderResources, renderHeader, renderCardShop,
  renderCombos, renderLog, renderEvent,
  renderEnding, renderFooter, showToast,
  renderAchievements, renderQuarterReport, renderCompetitors,
  renderEndingCollection,
} from './ui.js';

import {
  sfxBuyCard, sfxSellCard, sfxUpgrade, sfxEvent, sfxChoice,
  sfxLaunch, sfxAchievement, sfxEnding, sfxUnlock, sfxSave,
  toggleMute, isMuted,
} from './sfx.js';

// ─────────────────────────────────────────
//  全局状态
// ─────────────────────────────────────────

let state = freshState();
let onTopEnabled = true;
let activeTab    = 'shop';
let cardFilter   = 'all';           // 卡牌分类筛选：'all' | 'people' | 'infra' | 'marketing' | 'ops'
let prevUnlockedIds = new Set();     // 上一帧已解锁的卡牌 ID，用于检测新解锁
let prevEventActive = false;         // 上一帧是否有事件弹窗
let prevAchievementCount = 0;        // 上一帧成就数量
let prevGameOver = false;            // 上一帧是否游戏结束

// ── 结局收集图鉴（跨存档持久化） ──
const COLLECTION_STORAGE_KEY = 'ai_sim_ending_collection';

function loadEndingCollection() {
  try {
    const raw = localStorage.getItem(COLLECTION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveEndingToCollection(endingId) {
  const collection = loadEndingCollection();
  if (!collection.includes(endingId)) {
    collection.push(endingId);
    localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(collection));
  }
}

// ─────────────────────────────────────────
//  渲染（整帧刷新，约 1s 一次）
// ─────────────────────────────────────────

function render() {
  const ps = getPerSecond(state);
  renderResources(state, ps);
  renderHeader(state);
  renderFooter(state.autopilot);
  renderCompetitors(COMPETITORS, state.competitors, state.res.users);

  if (activeTab === 'shop') {
    const upgrades = getAvailableUpgrades(state);
    renderCardShop(CARDS, state, handleBuy, cardFilter, handleFilterChange, handleSell, getCardPrice, upgrades, handleUpgrade);
  } else if (activeTab === 'business') {
    const available = getAvailableCombos(state);
    renderCombos(available, state.combos, state, handleLaunch);
  } else if (activeTab === 'achieve') {
    renderAchievements(ACHIEVEMENTS, state.achievements);
  } else if (activeTab === 'collection') {
    renderEndingCollection(ENDINGS, loadEndingCollection());
  } else if (activeTab === 'log') {
    renderLog(state.log);
  }

  renderEvent(state.events.active, handleChoice, state);
  renderQuarterReport(state.quarterData.pending, state.competitors, handleDismissQuarter);

  if (state.gameOver && state.ending) {
    saveEndingToCollection(state.ending);  // 记录到跨存档图鉴
    const endingDef = getEndingDef(state.ending);
    const collection = loadEndingCollection();
    renderEnding(endingDef, handleRestart, collection.length, ENDINGS.length, state);
  }
}

// ─────────────────────────────────────────
//  游戏主循环
// ─────────────────────────────────────────

let tickInterval = null;
let saveCounter  = 0;

function startLoop() {
  if (tickInterval) clearInterval(tickInterval);
  tickInterval = setInterval(() => {
    tick(state);

    // ── 检测状态变化，播放对应音效 ──
    if (state.events.active && !prevEventActive) sfxEvent();
    prevEventActive = !!state.events.active;

    if (state.achievements.length > prevAchievementCount) sfxAchievement();
    prevAchievementCount = state.achievements.length;

    if (state.gameOver && !prevGameOver) sfxEnding();
    prevGameOver = state.gameOver;

    // 检测新解锁的卡牌
    checkNewUnlocks();

    render();

    saveCounter++;
    if (saveCounter >= CONFIG.AUTOSAVE_EVERY) {
      saveCounter = 0;
      doSave(false);
    }
  }, CONFIG.TICK_MS);
}

// 检测新解锁的卡牌/业务，弹 toast 提醒
function checkNewUnlocks() {
  const currentUnlocked = new Set();
  for (const card of CARDS) {
    const locked = card.unlock ? (() => { try { return !card.unlock(state); } catch { return true; } })() : false;
    if (!locked) currentUnlocked.add(card.id);
  }

  // 首次运行时只记录，不弹提醒
  if (prevUnlockedIds.size > 0) {
    for (const id of currentUnlocked) {
      if (!prevUnlockedIds.has(id) && !(state.cards[id] > 0)) {
        const card = CARDS.find(c => c.id === id);
        if (card) { sfxUnlock(); showToast(`🔓 新卡牌解锁：${card.emoji} ${card.name}`); }
      }
    }
  }
  prevUnlockedIds = currentUnlocked;
}

// ─────────────────────────────────────────
//  操作处理
// ─────────────────────────────────────────

function handleBuy(cardId) {
  if (buyCard(state, cardId)) sfxBuyCard();
  render();
}

function handleSell(cardId) {
  if (sellCard(state, cardId)) sfxSellCard();
  render();
}

function handleUpgrade(upgradeId) {
  if (upgradeCard(state, upgradeId)) sfxUpgrade();
  render();
}

function handleFilterChange(filter) {
  cardFilter = filter;
  render();
}

function handleDismissQuarter() {
  dismissQuarterReport(state);
  render();
}

function handleChoice(idx) {
  sfxChoice();
  resolveEvent(state, idx);
  render();
}

function handleLaunch(comboId) {
  if (canLaunchCombo(state, comboId)) {
    launchCombo(state, comboId);
    sfxLaunch();
    render();
  }
}

function handleRestart() {
  if (!confirm('确定要重新开始吗？存档将被清除。')) return;
  if (tickInterval) clearInterval(tickInterval);
  tickInterval = null;
  window.api.clearSave().then(() => {
    document.getElementById('ending-screen').classList.add('hidden');
    prevUnlockedIds = new Set();
    prevEventActive = false;
    prevAchievementCount = 0;
    prevGameOver = false;
    showSetupScreen((companyName, founderType) => {
      state = freshState();
      state.companyName = companyName;
      applyFounderBonus(state, founderType);
      render();
      startLoop();
    });
  });
}

async function doSave(showFeedback = true) {
  const ok = await window.api.saveGame(serialize(state));
  if (showFeedback && ok) { sfxSave(); showToast('已存档 ✓'); }
}

// ─────────────────────────────────────────
//  Tab 切换
// ─────────────────────────────────────────

function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${activeTab}`).classList.add('active');
      render();
    });
  });
}

// ─────────────────────────────────────────
//  底栏按钮
// ─────────────────────────────────────────

function initFooter() {
  document.getElementById('btn-autopilot').addEventListener('click', () => {
    state.autopilot = !state.autopilot;
    renderFooter(state.autopilot);
    showToast(state.autopilot ? '🤖 托管已开启' : '🕹️ 手动模式');
  });

  document.getElementById('btn-save').addEventListener('click', () => doSave(true));

  document.getElementById('btn-reset').addEventListener('click', () => {
    if (!confirm('确定要清除存档并重新开始？')) return;
    if (tickInterval) clearInterval(tickInterval);
    tickInterval = null;
    window.api.clearSave().then(() => {
      document.getElementById('ending-screen').classList.add('hidden');
      prevUnlockedIds = new Set();
      prevEventActive = false;
      prevAchievementCount = 0;
      prevGameOver = false;
      showSetupScreen((companyName, founderType) => {
        state = freshState();
        state.companyName = companyName;
        applyFounderBonus(state, founderType);
        render();
        startLoop();
      });
    });
  });

  document.getElementById('btn-ontop').addEventListener('click', () => {
    onTopEnabled = !onTopEnabled;
    window.api.setAlwaysOnTop(onTopEnabled);
    const btn = document.getElementById('btn-ontop');
    btn.textContent = onTopEnabled ? '📌 置顶' : '📌 取消';
    showToast(onTopEnabled ? '窗口已置顶' : '取消置顶');
  });

  document.getElementById('btn-mute').addEventListener('click', () => {
    const muted = toggleMute();
    const btn = document.getElementById('btn-mute');
    btn.textContent = muted ? '🔇 静音' : '🔊 音效';
    showToast(muted ? '🔇 音效已关闭' : '🔊 音效已开启');
  });
}

// ─────────────────────────────────────────
//  托盘托管切换（来自主进程）
// ─────────────────────────────────────────

function initTrayMessages() {
  window.api.onToggleAutopilot(() => {
    state.autopilot = !state.autopilot;
    renderFooter(state.autopilot);
    showToast(state.autopilot ? '🤖 托管已开启' : '🕹️ 手动模式');
  });
}

// ─────────────────────────────────────────
//  开局设置
// ─────────────────────────────────────────

function showSetupScreen(onDone) {
  const overlay = document.getElementById('setup-overlay');
  overlay.classList.remove('hidden');

  let selectedFounder = null;

  // 渲染创始人选项
  const optionsContainer = document.getElementById('founder-options');
  optionsContainer.innerHTML = '';
  const archetypes = CONFIG.FOUNDER_ARCHETYPES || {};
  for (const [id, def] of Object.entries(archetypes)) {
    const card = document.createElement('div');
    card.className = 'founder-card';
    card.dataset.founder = id;

    const bonusText = Object.entries(def.bonus || {}).map(([r, v]) => {
      const meta = CONFIG.RESOURCE_META?.[r];
      return `${meta?.icon || r}+${v}`;
    }).join(' ');

    card.innerHTML = `<span class="founder-emoji">${def.emoji}</span><div class="founder-name">${def.name}</div><div class="founder-desc">${def.desc}</div><div class="founder-bonus">${bonusText}</div>`;

    card.onclick = () => {
      optionsContainer.querySelectorAll('.founder-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedFounder = id;
      updateStartButton();
    };
    optionsContainer.append(card);
  }

  // 公司名输入
  const nameInput = document.getElementById('input-company-name');
  nameInput.value = '';
  nameInput.oninput = updateStartButton;

  const startBtn = document.getElementById('btn-start-game');
  function updateStartButton() {
    startBtn.disabled = !(nameInput.value.trim() && selectedFounder);
  }

  function doStart() {
    if (startBtn.disabled) return;
    const companyName = nameInput.value.trim() || '我的 AI 公司';
    overlay.classList.add('hidden');
    onDone(companyName, selectedFounder);
  }

  startBtn.onclick = doStart;
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doStart();
  });
}

// ─────────────────────────────────────────
//  初始化（读存档 + 计算离线收益）
// ─────────────────────────────────────────

async function init() {
  const saved = await window.api.loadGame();
  if (saved) {
    state = deserialize(saved);
    // 离线收益
    const { applyOfflineEarnings } = await import('./engine.js');
    const ticks = applyOfflineEarnings(state, Date.now());
    if (ticks > 0) showToast(`💤 离线收益已结算`);

    initTabs();
    initFooter();
    initTrayMessages();
    render();
    startLoop();
  } else {
    // 新游戏：先展示开局设置
    initTabs();
    initFooter();
    initTrayMessages();
    showSetupScreen((companyName, founderType) => {
      state = freshState();
      state.companyName = companyName;
      applyFounderBonus(state, founderType);
      render();
      startLoop();
    });
  }
}

init();
