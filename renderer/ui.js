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
//  资源面板（含飘字动画）
// ─────────────────────────────────────────

const _prevResValues = {};  // 记住上一帧各资源的值，用于检测变化

export function renderResources(state, perSecond) {
  const container = document.getElementById('resources');
  const meta = CONFIG.RESOURCE_META;
  container.innerHTML = '';

  for (const [key, m] of Object.entries(meta)) {
    const val = state.res[key] ?? 0;
    const rate = perSecond[key] ?? 0;

    const cell = el('div', 'res-cell');
    cell.style.position = 'relative';  // 飘字需要 relative 容器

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

    // ── 飘字动画：当资源值发生明显变化时显示 +X / -X ──
    if (key in _prevResValues) {
      const delta = val - _prevResValues[key];
      const threshold = Math.max(0.05, Math.abs(val) * 0.001);  // 忽略极小波动
      if (Math.abs(delta) >= threshold) {
        const floater = el('span', 'res-floater');
        const sign = delta > 0 ? '+' : '';
        floater.textContent = sign + fmt(delta);
        floater.classList.add(delta > 0 ? 'float-up' : 'float-down');
        cell.append(floater);
      }
    }
    _prevResValues[key] = val;

    container.append(cell);
  }
}

// ─────────────────────────────────────────
//  顶栏
// ─────────────────────────────────────────

export function renderHeader(state) {
  const phaseMeta = CONFIG.PHASES[state.phase] || state.phase;
  document.getElementById('phase-badge').textContent = phaseMeta;

  // 显示自定义公司名
  const nameEl = document.getElementById('company-name');
  if (nameEl && state.companyName) nameEl.textContent = state.companyName;

  const secs = Math.floor((Date.now() - state.startedAt) / 1000);
  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  document.getElementById('playtime').textContent = `${h}:${m}:${s}`;
}

// ─────────────────────────────────────────
//  卡牌商店
// ─────────────────────────────────────────

export function renderCardShop(cards, state, onBuy, cardFilter = 'all', onFilterChange = null, onSell = null, getCardPrice = null, upgrades = [], onUpgrade = null) {
  const grid = document.getElementById('card-grid');

  // ── 分类筛选栏 ──
  let filterBar = document.getElementById('card-filter-bar');
  if (!filterBar) {
    filterBar = el('div', 'card-filter-bar');
    filterBar.id = 'card-filter-bar';
    grid.parentNode.insertBefore(filterBar, grid);
  }
  const filters = [
    { id: 'all',       label: '全部' },
    { id: 'people',    label: '👥 人员' },
    { id: 'infra',     label: '🖥️ 基建' },
    { id: 'marketing', label: '📣 营销' },
    { id: 'ops',       label: '⚙️ 运营' },
  ];
  filterBar.innerHTML = '';
  for (const f of filters) {
    const btn = el('button', 'filter-btn' + (cardFilter === f.id ? ' active' : ''), f.label);
    btn.dataset.filter = f.id;
    btn.onclick = () => { if (onFilterChange) onFilterChange(f.id); };
    // 品类市场行情标签（非 all 时显示）
    if (f.id !== 'all' && state.market?.[f.id] != null) {
      const factor = state.market[f.id];
      const pct = Math.round((factor - 1) * 100);
      const tag = el('span', 'market-tag' + (pct > 3 ? ' up' : pct < -3 ? ' down' : ' flat'),
        pct >= 0 ? `+${pct}%` : `${pct}%`);
      btn.append(tag);
    }
    filterBar.append(btn);
  }

  // ── 可用合成（显示在卡牌上方）──
  let upgradeBar = document.getElementById('upgrade-bar');
  if (!upgradeBar) {
    upgradeBar = el('div', 'upgrade-bar');
    upgradeBar.id = 'upgrade-bar';
    grid.parentNode.insertBefore(upgradeBar, grid);
  }
  upgradeBar.innerHTML = '';
  if (upgrades.length > 0) {
    const title = el('div', 'upgrade-title', '⬆️ 可合成');
    upgradeBar.append(title);
    for (const up of upgrades) {
      const row = el('div', 'upgrade-item');
      row.append(el('span', 'upgrade-name', up.name));
      row.append(el('span', 'upgrade-desc', up.desc));
      const btn = el('button', 'btn-upgrade', '合成');
      btn.onclick = () => { if (onUpgrade) onUpgrade(up.id); };
      row.append(btn);
      upgradeBar.append(row);
    }
  }

  // ── 卡牌渲染 ──
  grid.innerHTML = '';

  for (const card of cards) {
    const count   = state.cards[card.id] || 0;
    const maxed   = card.maxCount !== null && count >= card.maxCount;
    const locked  = card.unlock ? (() => { try { return !card.unlock(state); } catch { return true; } })() : false;

    if (locked && count === 0) continue;
    if (cardFilter !== 'all' && card.category !== cardFilter) continue;

    // 动态价格
    const price = getCardPrice ? getCardPrice(state, card.id) : card.cost;
    const canAfford = Object.entries(price || {}).every(([r, v]) => (state.res[r] || 0) >= v);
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

    // footer: 价格 + 购买 + 卖出
    const footer = el('div', 'card-footer');
    const costStr = Object.entries(price || {}).length === 0
      ? '免费'
      : Object.entries(price).map(([r, v]) => {
          const m = CONFIG.RESOURCE_META[r];
          return `${m?.icon || r}${fmt(v)}${m?.unit || ''}`;
        }).join(' ');

    const costEl = el('span', 'card-cost', costStr);
    if (!Object.entries(price || {}).length) costEl.classList.add('free');

    const btnBuy = el('button', 'btn-buy', maxed ? '已满' : locked ? '未解锁' : '放置');
    btnBuy.disabled = !buyable;
    btnBuy.onclick = () => onBuy(card.id);

    footer.append(costEl, btnBuy);

    // 卖出按钮（有卡牌时才显示）
    if (count > 0 && onSell) {
      const btnSell = el('button', 'btn-sell', '卖出');
      btnSell.onclick = () => onSell(card.id);
      footer.append(btnSell);
    }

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
//  事件弹窗（含选项预览）
// ─────────────────────────────────────────

// 模拟运行 effect 函数，返回资源变化 delta 对象
function simulateEffect(effect, state) {
  try {
    const fakeRes = { ...state.res };
    const fakeState = new Proxy(state, {
      get(target, prop) {
        if (prop === 'res') return fakeRes;
        if (prop === 'addLog') return () => {};  // 忽略日志
        return target[prop];
      },
      set(target, prop, value) {
        // 允许写 phase 等但不影响真实 state
        return true;
      }
    });
    effect(fakeState);
    const deltas = {};
    for (const key of Object.keys(state.res)) {
      const diff = (fakeRes[key] ?? 0) - (state.res[key] ?? 0);
      if (Math.abs(diff) >= 0.1) deltas[key] = diff;
    }
    return deltas;
  } catch {
    return null;  // effect 报错就不显示预览
  }
}

export function renderEvent(ev, onChoice, state) {
  const overlay = document.getElementById('event-overlay');
  if (!ev) {
    overlay.classList.add('hidden');
    return;
  }
  overlay.classList.remove('hidden');

  // {{company}} 模板替换
  const companyName = state?.companyName || '我的 AI 公司';
  const replaceCompany = (str) => typeof str === 'string' ? str.replace(/\{\{company\}\}/g, companyName) : str;

  document.getElementById('event-title').textContent = replaceCompany(ev.title);
  document.getElementById('event-desc').textContent  = replaceCompany(ev.desc);

  const choices = document.getElementById('event-choices');
  choices.innerHTML = '';
  ev.choices.forEach((choice, i) => {
    const btn = el('button', 'btn-choice', replaceCompany(choice.text));
    btn.onclick = () => onChoice(i);

    // ── hover 预览：显示预期资源变化 ──
    if (state) {
      const preview = el('div', 'choice-preview');
      const deltas = simulateEffect(choice.effect, state);
      if (deltas && Object.keys(deltas).length > 0) {
        const meta = CONFIG.RESOURCE_META;
        preview.innerHTML = Object.entries(deltas).map(([r, v]) => {
          const m = meta[r];
          const sign = v > 0 ? '+' : '';
          const cls = v > 0 ? 'preview-good' : 'preview-bad';
          return `<span class="${cls}">${m?.icon || r}${sign}${fmt(v)}</span>`;
        }).join(' ');
        btn.append(preview);
      }
    }

    choices.append(btn);
  });

  // ── 单选事件：只有 1 个选项时，1.5 秒后自动触发 ──
  if (ev.choices.length === 1) {
    setTimeout(() => { onChoice(0); }, 1500);
  }
}

// ─────────────────────────────────────────
//  结局全屏
// ─────────────────────────────────────────

export function renderEnding(ending, onRestart, collectedCount = 0, totalCount = 0, state = null) {
  const screen = document.getElementById('ending-screen');
  screen.className = ending ? `type-${ending.type}` : 'hidden';
  if (!ending) { screen.classList.add('hidden'); return; }

  const companyName = state?.companyName || '我的 AI 公司';
  const replaceCompany = (str) => typeof str === 'string' ? str.replace(/\{\{company\}\}/g, companyName) : str;

  // story 支持函数形式（根据 state 动态生成变体文案）
  const storyText = typeof ending.story === 'function' ? ending.story(state || {}) : ending.story;
  const epilogueText = typeof ending.epilogue === 'function' ? ending.epilogue(state || {}) : ending.epilogue;

  document.getElementById('ending-emoji').textContent   = ending.emoji;
  document.getElementById('ending-name').textContent    = replaceCompany(ending.name);
  document.getElementById('ending-story').textContent   = replaceCompany(storyText);
  document.getElementById('ending-epilogue').textContent = replaceCompany(epilogueText);

  // 收集进度
  let progressEl = document.getElementById('ending-collection-progress');
  if (!progressEl) {
    progressEl = el('div', 'ending-collection-progress');
    progressEl.id = 'ending-collection-progress';
    const epilogue = document.getElementById('ending-epilogue');
    epilogue.parentNode.insertBefore(progressEl, epilogue.nextSibling);
  }
  progressEl.textContent = totalCount > 0
    ? `📖 结局图鉴 ${collectedCount}/${totalCount}`
    : '';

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
//  Toast 提示（支持排队，多条依次显示）
// ─────────────────────────────────────────

const toastQueue = [];
let toastShowing = false;

export function showToast(msg = '已存档') {
  toastQueue.push(msg);
  if (!toastShowing) drainToastQueue();
}

function drainToastQueue() {
  if (toastQueue.length === 0) { toastShowing = false; return; }
  toastShowing = true;
  const msg = toastQueue.shift();

  let toast = document.getElementById('save-toast');
  if (!toast) {
    toast = el('div', '', msg);
    toast.id = 'save-toast';
    document.body.append(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => drainToastQueue(), 300);
  }, 1800);
}

// ─────────────────────────────────────────
//  成就面板
// ─────────────────────────────────────────

export function renderAchievements(allAchievements, unlockedIds) {
  const list = document.getElementById('achieve-list');
  if (!list) return;
  list.innerHTML = '';

  const countText = el('div', 'achieve-count', `已解锁 ${unlockedIds.length} / ${allAchievements.length}`);
  list.append(countText);

  for (const ach of allAchievements) {
    const unlocked = unlockedIds.includes(ach.id);
    const item = el('div', 'achieve-item' + (unlocked ? ' unlocked' : ' locked'));

    const emoji = el('span', 'achieve-emoji', unlocked ? ach.emoji : '🔒');
    const name  = el('span', 'achieve-name', unlocked || !ach.secret ? ach.name : '???');
    const desc  = el('span', 'achieve-desc', unlocked || !ach.secret ? ach.desc : '隐藏成就');

    item.append(emoji, name, desc);
    list.append(item);
  }
}

// ─────────────────────────────────────────
//  季度报告弹窗
// ─────────────────────────────────────────

export function renderQuarterReport(report, competitors, onDismiss) {
  const overlay = document.getElementById('quarter-overlay');
  if (!report) { overlay.classList.add('hidden'); return; }

  overlay.classList.remove('hidden');
  document.getElementById('quarter-title').textContent = `📊 第 ${report.quarter} 季度报告`;

  const body = document.getElementById('quarter-body');
  body.innerHTML = '';

  // 关键指标变化
  const metrics = [
    { key: 'cash',   label: '💰 现金流', unit: '万' },
    { key: 'users',  label: '👥 用户数', unit: '' },
    { key: 'hype',   label: '🔥 热度', unit: '' },
    { key: 'trust',  label: '🤝 信任', unit: '' },
    { key: 'stress', label: '😰 压力', unit: '' },
  ];

  const table = el('div', 'quarter-table');
  for (const m of metrics) {
    const prev = report.prev[m.key] ?? 0;
    const curr = report.current[m.key] ?? 0;
    const delta = curr - prev;
    const sign = delta >= 0 ? '+' : '';
    const cls = delta > 0 ? 'q-up' : delta < 0 ? 'q-down' : 'q-flat';

    const row = el('div', 'quarter-row');
    row.append(
      el('span', 'q-label', m.label),
      el('span', 'q-value', `${fmt(curr)}${m.unit}`),
      el('span', `q-delta ${cls}`, `${sign}${fmt(delta)}${m.unit}`),
    );
    table.append(row);
  }
  body.append(table);

  // 竞对对比
  if (competitors && Object.keys(competitors).length > 0) {
    body.append(el('div', 'quarter-section-title', '🏁 竞争对手'));
    const compTable = el('div', 'quarter-comp-table');
    for (const [id, cs] of Object.entries(competitors)) {
      const compRow = el('div', 'quarter-comp-row');
      compRow.append(
        el('span', 'comp-name', id.replace('rival_', '')),
        el('span', 'comp-stat', `👥${fmt(cs.users || 0)}`),
        el('span', 'comp-stat', `💰${fmt(cs.cash || 0)}万`),
      );
      compTable.append(compRow);
    }
    body.append(compTable);
  }

  document.getElementById('quarter-dismiss').onclick = onDismiss;
}

// ─────────────────────────────────────────
//  竞对小面板（显示在资源区下方）
// ─────────────────────────────────────────

export function renderCompetitors(competitorDefs, competitorState, playerUsers) {
  let panel = document.getElementById('competitor-panel');
  if (!panel) {
    panel = el('div', 'competitor-panel');
    panel.id = 'competitor-panel';
    const resources = document.getElementById('resources');
    resources.parentNode.insertBefore(panel, resources.nextSibling);
  }

  // 如果没有竞对数据，隐藏面板
  if (!competitorState || Object.keys(competitorState).length === 0) {
    panel.style.display = 'none';
    return;
  }
  panel.style.display = '';
  panel.innerHTML = '';

  for (const comp of competitorDefs) {
    const cs = competitorState[comp.id];
    if (!cs) continue;
    const row = el('div', 'comp-row');
    const ahead = (cs.users || 0) > playerUsers;
    row.append(
      el('span', 'comp-emoji', comp.emoji),
      el('span', 'comp-name', comp.name),
      el('span', 'comp-users', `👥${fmt(cs.users || 0)}`),
      el('span', ahead ? 'comp-badge ahead' : 'comp-badge behind', ahead ? '领先你' : '落后你'),
    );
    panel.append(row);
  }
}

// ─────────────────────────────────────────
//  结局收集图鉴
// ─────────────────────────────────────────

export function renderEndingCollection(allEndings, collectedIds) {
  const list = document.getElementById('collection-list');
  if (!list) return;
  list.innerHTML = '';

  const countText = el('div', 'collection-count',
    `📖 已收集 ${collectedIds.length} / ${allEndings.length} 个结局`);
  list.append(countText);

  // 按类型分组显示
  const typeOrder = ['bad', 'neutral', 'good', 'secret'];
  const typeLabels = { bad: '💀 负面结局', neutral: '🤷 中性结局', good: '🌟 好结局', secret: '🔮 隐藏结局' };

  for (const type of typeOrder) {
    const endings = allEndings.filter(e => e.type === type);
    if (endings.length === 0) continue;

    const groupCollected = endings.filter(e => collectedIds.includes(e.id)).length;
    const groupTitle = el('div', 'collection-group-title',
      `${typeLabels[type]} (${groupCollected}/${endings.length})`);
    list.append(groupTitle);

    for (const ending of endings) {
      const collected = collectedIds.includes(ending.id);
      const item = el('div', 'collection-item' + (collected ? ' collected' : ' locked'));

      const emoji = el('span', 'collection-emoji', collected ? ending.emoji : '❓');
      const name = el('span', 'collection-name', collected ? ending.name : '???');
      const desc = el('span', 'collection-desc',
        collected ? ending.epilogue : '尚未解锁此结局');

      item.append(emoji, name, desc);
      list.append(item);
    }
  }
}
