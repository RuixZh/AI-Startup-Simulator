/**
 * game.js — 游戏入口
 * 接线：engine ↔ ui ↔ electron api
 */

import {
  tick, buyCard, resolveEvent,
  getAvailableCombos, canLaunchCombo, launchCombo,
  getPerSecond, getEndingDef, serialize, deserialize, freshState,
  CARDS, CONFIG,
} from './engine.js';

import {
  renderResources, renderHeader, renderCardShop,
  renderCombos, renderLog, renderEvent,
  renderEnding, renderFooter, showToast,
} from './ui.js';

// ─────────────────────────────────────────
//  全局状态
// ─────────────────────────────────────────

let state = freshState();
let onTopEnabled = true;
let activeTab    = 'shop';

// ─────────────────────────────────────────
//  渲染（整帧刷新，约 1s 一次）
// ─────────────────────────────────────────

function render() {
  const ps = getPerSecond(state);
  renderResources(state, ps);
  renderHeader(state);
  renderFooter(state.autopilot);

  if (activeTab === 'shop') {
    renderCardShop(CARDS, state, handleBuy);
  } else if (activeTab === 'business') {
    const available = getAvailableCombos(state);
    renderCombos(available, state.combos, state, handleLaunch);
  } else if (activeTab === 'log') {
    renderLog(state.log);
  }

  renderEvent(state.events.active, handleChoice);

  if (state.gameOver && state.ending) {
    const endingDef = getEndingDef(state.ending);
    renderEnding(endingDef, handleRestart);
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
    render();

    saveCounter++;
    if (saveCounter >= CONFIG.AUTOSAVE_EVERY) {
      saveCounter = 0;
      doSave(false);
    }
  }, CONFIG.TICK_MS);
}

// ─────────────────────────────────────────
//  操作处理
// ─────────────────────────────────────────

function handleBuy(cardId) {
  buyCard(state, cardId);
  render();
}

function handleChoice(idx) {
  resolveEvent(state, idx);
  render();
}

function handleLaunch(comboId) {
  if (canLaunchCombo(state, comboId)) {
    launchCombo(state, comboId);
    render();
  }
}

function handleRestart() {
  if (!confirm('确定要重新开始吗？存档将被清除。')) return;
  window.api.clearSave().then(() => {
    state = freshState();
    document.getElementById('ending-screen').classList.add('hidden');
    render();
  });
}

async function doSave(showFeedback = true) {
  const ok = await window.api.saveGame(serialize(state));
  if (showFeedback && ok) showToast('已存档 ✓');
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
    window.api.clearSave().then(() => {
      state = freshState();
      document.getElementById('ending-screen').classList.add('hidden');
      render();
    });
  });

  document.getElementById('btn-ontop').addEventListener('click', () => {
    onTopEnabled = !onTopEnabled;
    window.api.setAlwaysOnTop(onTopEnabled);
    const btn = document.getElementById('btn-ontop');
    btn.textContent = onTopEnabled ? '📌 置顶' : '📌 取消';
    showToast(onTopEnabled ? '窗口已置顶' : '取消置顶');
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
  }

  initTabs();
  initFooter();
  initTrayMessages();
  render();
  startLoop();
}

init();
