/**
 * ui.js — 纯 DOM 渲染层
 * 只接受数据，不调用引擎，不做游戏逻辑。
 */

import { CONFIG } from '../content/config.js';

// ─────────────────────────────────────────
//  工具
// ─────────────────────────────────────────

function fmt(n) {
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(0) + 'k';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1) + 'k';
  if (Number.isInteger(n) || Math.abs(n) >= 10) return n.toFixed(0);
  return n.toFixed(1);
}

function fmtRate(v) {
  if (v === 0 || v == null) return '';
  return (v > 0 ? '+' : '') + v.toFixed(1) + '/s';
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ─────────────────────────────────────────
//  资源面板
// ─────────────────────────────────────────

export function renderResources(state, perSecond) {
  const container = document.getElementById('resources');
  const meta = CONFIG.RESOURCE_META;
  container.innerHTML = '';

  for (const [key, m] of Object.entries(meta)) {
    const val = state.res[key] ?? 0;
    const rate = perSecond[key] ?? 0;
    const cap  = CONFIG.RESOURCE_CAPS[key];

    const cell = el('div', 'res-cell');

    // 压力/监管 警告色
    if ((key === 'stress' || key === 'regulatory') && val >= 80) cell.classList.add('warn-high');
    else if ((key === 'stress' || key === 'regulatory') && val >= 50) cell.classList.add('warn-med');

    const label = el('div', 'res-label');
    label.innerHTML = `${m.icon} ${m.label}`;

    const value = el('div', 'res-value');
    value.textContent = fmt(val) + (m.unit || '');

    const rateEl = el('div', 'res-rate');
    rateEl.textContent = fmtRate(rate);
    if (rate < 0) rateEl.classList.add('neg');
    if (rate === 0) rateEl.classList.add('zero');

    cell.append(label, value, rateEl);
    container.append(cell);
  }
}

// ─────────────────────────────────────────
//  顶栏
// ─────────────────────────────────────────

export function renderHeader(state) {
  const phaseMeta = CONFIG.PHASES[state.phase] || state.phase;
  document.getElementById('phase-badge').textContent = phaseMeta;

  const secs = Math.floor((Date.now() - state.startedAt) / 1000);
  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  document.getElementById('playtime').textContent = `${h}:${m}:${s}`;
}

// ─────────────────────────────────────────
//  卡牌商店
// ─────────────────────────────────────────

export function renderCardShop(cards, state, onBuy) {
  const grid = document.getElementById('card-grid');
  grid.innerHTML = '';

  for (const card of cards) {
    const count   = state.cards[card.id] || 0;
    const maxed   = card.maxCount !== null && count >= card.maxCount;
    const locked  = card.unlock ? (() => { try { return !card.unlock(state); } catch { return true; } })() : false;

    // 未解锁且从未购买过的卡牌完全隐藏，不渲染
    if (locked && count === 0) continue;

    const canAfford = Object.entries(card.cost || {}).every(([r, v]) => (state.res[r] || 0) >= v);
    const buyable  = !locked && !maxed && canAfford;

    const item = el('div', 'card-item');
    if (maxed)  item.classList.add('maxed');

    // header
    const header = el('div', 'card-header');
    header.append(
      el('span', 'card-emoji', card.emoji),
      el('span', 'card-name', card.name),
    );
    if (count > 0) header.append(el('span', 'card-count', `×${count}`));
    item.append(header);

    item.append(el('div', 'card-desc', card.desc));

    // footer
    const footer = el('div', 'card-footer');
    const costStr = Object.entries(card.cost || {}).length === 0
      ? '免费'
      : Object.entries(card.cost).map(([r, v]) => {
          const m = CONFIG.RESOURCE_META[r];
          return `${m?.icon || r}${v}${m?.unit || ''}`;
        }).join(' ');

    const costEl = el('span', 'card-cost', costStr);
    if (!Object.entries(card.cost || {}).length) costEl.classList.add('free');

    const btn = el('button', 'btn-buy', maxed ? '已满' : locked ? '未解锁' : '放置');
    btn.disabled = !buyable;
    btn.onclick = () => onBuy(card.id);

    footer.append(costEl, btn);
    item.append(footer);
    item.append(el('div', 'card-flavor', card.flavor));

    grid.append(item);
  }
}

// ─────────────────────────────────────────
//  业务方向
// ─────────────────────────────────────────

export function renderCombos(availableCombos, launchedIds, state, onLaunch) {
  const list = document.getElementById('combo-list');
  list.innerHTML = '';

  if (availableCombos.length === 0 && launchedIds.length === 0) {
    const empty = el('div', 'combo-empty',
      '还没有可用的业务方向。\n放置更多卡牌，解锁新的可能性。');
    list.append(empty);
    return;
  }

  // 已启动的放在前面
  const allCombos = [
    ...launchedIds.map(id => ({ _launched: true, id })),
    ...availableCombos.map(c => ({ _launched: false, ...c }))
  ];

  for (const entry of allCombos) {
    // 对于已启动的，从 import 的 COMBOS 里找完整定义
    const combo = entry._launched
      ? availableCombos.find(c => c.id === entry.id) || { id: entry.id, name: entry.id, emoji: '✅', desc: '', flavor: '', requires: {}, cost: {}, bonus: {} }
      : entry;

    const launched = entry._launched || launchedIds.includes(combo.id);

    const item = el('div', 'combo-item');
    if (launched) item.classList.add('launched');

    const header = el('div', 'combo-header');
    header.append(
      el('span', 'combo-emoji', combo.emoji || '🚀'),
      el('span', 'combo-name', combo.name),
    );
    if (launched) header.append(el('span', 'combo-active-badge', '✓ 运营中'));
    item.append(header);

    item.append(el('div', 'combo-desc', combo.desc || ''));
    item.append(el('div', 'combo-flavor', combo.flavor || ''));

    // 启动费用
    if (!launched && combo.cost && Object.keys(combo.cost).length > 0) {
      const meta = el('div', 'combo-meta');
      const costSpan = document.createElement('span');
      costSpan.textContent = '启动成本: ' + Object.entries(combo.cost).map(([r, v]) => {
        const m = CONFIG.RESOURCE_META[r];
        return `${m?.icon || r}${v}${m?.unit || ''}`;
      }).join(' ');
      meta.append(costSpan);
      item.append(meta);
    }

    // bonus
    if (combo.bonus && Object.keys(combo.bonus).length > 0) {
      const bonusEl = el('div', 'combo-bonus');
      bonusEl.textContent = '持续收益: ' + Object.entries(combo.bonus)
        .filter(([, v]) => v !== 0)
        .map(([r, v]) => {
          const m = CONFIG.RESOURCE_META[r];
          return `${m?.icon || r}${v > 0 ? '+' : ''}${v}/s`;
        }).join('  ');
      item.append(bonusEl);
    }

    if (!launched) {
      const canAfford = Object.entries(combo.cost || {}).every(([r, v]) => (state.res[r] || 0) >= v);
      const btn = el('button', 'btn-launch', canAfford ? '🚀 启动业务' : '资源不足');
      btn.disabled = !canAfford;
      btn.onclick = () => onLaunch(combo.id);
      item.append(btn);
    }

    list.append(item);
  }
}

// ─────────────────────────────────────────
//  日志
// ─────────────────────────────────────────

export function renderLog(log) {
  const ul = document.getElementById('log-list');
  ul.innerHTML = '';
  for (const entry of log) {
    const li = el('li', '');
    const tick = el('span', 'log-tick', `T${entry.tick}`);
    li.append(tick, document.createTextNode(entry.msg));
    ul.append(li);
  }
}

// ─────────────────────────────────────────
//  事件弹窗
// ─────────────────────────────────────────

export function renderEvent(ev, onChoice) {
  const overlay = document.getElementById('event-overlay');
  if (!ev) {
    overlay.classList.add('hidden');
    return;
  }
  overlay.classList.remove('hidden');
  document.getElementById('event-title').textContent = ev.title;
  document.getElementById('event-desc').textContent  = ev.desc;

  const choices = document.getElementById('event-choices');
  choices.innerHTML = '';
  ev.choices.forEach((choice, i) => {
    const btn = el('button', 'btn-choice', choice.text);
    btn.onclick = () => onChoice(i);
    choices.append(btn);
  });
}

// ─────────────────────────────────────────
//  结局全屏
// ─────────────────────────────────────────

export function renderEnding(ending, onRestart) {
  const screen = document.getElementById('ending-screen');
  screen.className = ending ? `type-${ending.type}` : 'hidden';
  if (!ending) { screen.classList.add('hidden'); return; }

  document.getElementById('ending-emoji').textContent   = ending.emoji;
  document.getElementById('ending-name').textContent    = ending.name;
  document.getElementById('ending-story').textContent   = ending.story;
  document.getElementById('ending-epilogue').textContent = ending.epilogue;

  document.getElementById('ending-restart').onclick = onRestart;
}

// ─────────────────────────────────────────
//  底栏按钮状态
// ─────────────────────────────────────────

export function renderFooter(autopilot) {
  const btn = document.getElementById('btn-autopilot');
  btn.textContent = `🤖 托管: ${autopilot ? '开' : '关'}`;
  btn.classList.toggle('on', autopilot);
}

// ─────────────────────────────────────────
//  存档提示 toast
// ─────────────────────────────────────────

let toastTimer = null;
export function showToast(msg = '已存档') {
  let toast = document.getElementById('save-toast');
  if (!toast) {
    toast = el('div', '', msg);
    toast.id = 'save-toast';
    document.body.append(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}
