/**
 * engine.js — 游戏核心引擎
 * 只负责状态计算，不碰 DOM。
 * 读取 content/ 下的纯数据，不含任何文案逻辑。
 */

import { CONFIG } from '../content/config.js';
import { CARDS }   from '../content/cards.js';
import { EVENTS }  from '../content/events.js';
import { COMBOS }  from '../content/combos.js';
import { ENDINGS } from '../content/endings.js';

// 快速查找表
const CARD_MAP   = Object.fromEntries(CARDS.map(c => [c.id, c]));
const COMBO_MAP  = Object.fromEntries(COMBOS.map(c => [c.id, c]));
const ENDING_MAP = Object.fromEntries(ENDINGS.map(e => [e.id, e]));
const BAD_RESOURCES = new Set(['stress', 'regulatory']);

// 结局按 priority 降序排列（高优先级先检查）
const SORTED_ENDINGS = [...ENDINGS].sort((a, b) => b.priority - a.priority);

// ─────────────────────────────────────────
//  state 初始化
// ─────────────────────────────────────────

function freshState() {
  return {
    res: { ...CONFIG.INITIAL_RESOURCES },
    cards: {},       // { cardId: count }
    combos: [],      // 已解锁（启动）的业务 id[]
    events: {
      triggered: [], // 已触发过的 oneTime 事件 id[]
      cooldowns: {}, // { eventId: remainingTicks }
      active: null,  // 当前弹出的事件对象（带 choices）
      globalCooldown: 0, // 全局事件冷却（两次事件之间的最小间隔 tick 数）
    },
    phase: 'idea',
    log: [],
    tick: 0,
    autopilot: false,
    gameOver: false,
    ending: null,
    startedAt: Date.now(),
    lastTickAt: Date.now(),
  };
}

// ─────────────────────────────────────────
//  内部工具
// ─────────────────────────────────────────

function clampRes(state) {
  for (const key of Object.keys(state.res)) {
    const cap   = CONFIG.RESOURCE_CAPS[key]   ?? Infinity;
    const floor = CONFIG.RESOURCE_FLOOR[key]  ?? 0;
    state.res[key] = Math.max(floor, Math.min(cap, state.res[key]));
  }
}

function addLog(state, msg) {
  state.log.unshift({ tick: state.tick, msg, ts: Date.now() });
  if (state.log.length > 80) state.log.length = 80;
}

function applyUpkeep(state, res, val, multiplier = 1) {
  const signedValue = BAD_RESOURCES.has(res) ? val : -val;
  state.res[res] = (state.res[res] || 0) + signedValue * multiplier;
}

// 给 effect 函数注入 addLog 方法，并对 res 赋值自动加随机波动
// 例如 s.res.cash += 20 实际效果为 cash += 20 * (0.7~1.3)
function makeEffectProxy(state, { jitter = false } = {}) {
  const jitterFactor = () => 0.7 + Math.random() * 0.6; // 0.7 ~ 1.3

  const resProxy = jitter ? new Proxy(state.res, {
    set(target, prop, value) {
      if (typeof value === 'number' && prop in target) {
        const oldVal = target[prop];
        const delta = value - oldVal;
        if (delta !== 0) {
          const jittered = delta * jitterFactor();
          target[prop] = oldVal + (Number.isInteger(delta) ? Math.round(jittered) : jittered);
        } else {
          target[prop] = value;
        }
      } else {
        target[prop] = value;
      }
      return true;
    }
  }) : state.res;

  return new Proxy(state, {
    get(target, prop) {
      if (prop === 'addLog') return (msg) => addLog(target, msg);
      if (prop === 'res') return resProxy;
      return target[prop];
    }
  });
}

// ─────────────────────────────────────────
//  tick 处理
// ─────────────────────────────────────────

function applyCardTick(state) {
  for (const [cardId, count] of Object.entries(state.cards)) {
    if (count <= 0) continue;
    const def = CARD_MAP[cardId];
    if (!def) continue;

    for (let i = 0; i < count; i++) {
      if (def.produces) {
        for (const [res, val] of Object.entries(def.produces)) {
          state.res[res] = (state.res[res] || 0) + val;
        }
      }
      if (def.upkeep) {
        for (const [res, val] of Object.entries(def.upkeep)) {
          applyUpkeep(state, res, val);
        }
      }
    }
  }
}

function applyComboTick(state) {
  for (const comboId of state.combos) {
    const def = COMBO_MAP[comboId];
    if (!def) continue;
    for (const [res, val] of Object.entries(def.bonus)) {
      state.res[res] = (state.res[res] || 0) + val;
    }
  }
}

function tickCooldowns(state) {
  for (const id of Object.keys(state.events.cooldowns)) {
    state.events.cooldowns[id]--;
    if (state.events.cooldowns[id] <= 0) {
      delete state.events.cooldowns[id];
    }
  }
}

// ─────────────────────────────────────────
//  事件检查
// ─────────────────────────────────────────

function checkEvents(state) {
  if (state.events.active) return; // 有未处理事件，不触发新的

  // 全局冷却：两次事件之间至少间隔一段时间，避免连续弹窗
  if (state.events.globalCooldown > 0) {
    state.events.globalCooldown--;
    return;
  }

  const proxy = makeEffectProxy(state);
  const phaseOrder = ['idea', 'seed', 'series_a', 'series_b', 'late'];
  const currentPhaseIdx = phaseOrder.indexOf(state.phase);

  // 收集所有满足条件的候选事件
  const candidates = [];
  for (const ev of EVENTS) {
    // oneTime 且已触发
    if (ev.oneTime && state.events.triggered.includes(ev.id)) continue;
    // 有冷却
    if (state.events.cooldowns[ev.id]) continue;
    // 阶段过滤：事件可指定 phase（字符串或数组）限制触发阶段
    if (ev.phase) {
      const allowedPhases = Array.isArray(ev.phase) ? ev.phase : [ev.phase];
      if (!allowedPhases.includes(state.phase)) continue;
    }
    // minPhase：最早在哪个阶段触发
    if (ev.minPhase) {
      if (currentPhaseIdx < phaseOrder.indexOf(ev.minPhase)) continue;
    }
    // 条件检查
    try {
      if (!ev.condition(proxy)) continue;
    } catch { continue; }

    candidates.push(ev);
  }

  if (candidates.length === 0) return;

  // 随机触发概率：每 tick 只有一定概率弹出事件（避免过于频繁）
  const triggerChance = CONFIG.EVENT_TRIGGER_CHANCE ?? 0.02;
  if (Math.random() > triggerChance) return;

  // 从候选事件中随机选一个（带权重：priority 越高权重越大）
  const totalWeight = candidates.reduce((sum, ev) => sum + (ev.priority ?? 1), 0);
  let roll = Math.random() * totalWeight;
  let chosen = candidates[0];
  for (const ev of candidates) {
    roll -= (ev.priority ?? 1);
    if (roll <= 0) { chosen = ev; break; }
  }

  // 触发
  state.events.active = chosen;
  if (chosen.oneTime) {
    state.events.triggered.push(chosen.id);
  }
  // 设置全局冷却
  state.events.globalCooldown = CONFIG.EVENT_GLOBAL_COOLDOWN ?? 30;
}

// ─────────────────────────────────────────
//  结局检查
// ─────────────────────────────────────────

function checkEndings(state) {
  if (state.gameOver) return;
  const proxy = makeEffectProxy(state);
  for (const ending of SORTED_ENDINGS) {
    try {
      if (ending.condition(proxy)) {
        state.gameOver = true;
        state.ending = ending.id;
        addLog(state, `🎭 结局触发：${ending.name}`);
        return;
      }
    } catch { /* skip */ }
  }
}

// ─────────────────────────────────────────
//  自动托管（autopilot）
// ─────────────────────────────────────────

function runAutopilot(state) {
  // 自动处理当前事件
  if (state.events.active) {
    const ev = state.events.active;
    const idx = ev.autoPilotChoice ?? CONFIG.AUTOPILOT_DEFAULT_CHOICE;
    const choice = ev.choices[idx] ?? ev.choices[0];
    if (choice) {
      resolveEvent(state, idx);
    }
  }

  // 自动购买：找到当前买得起的最贵卡（简单策略，可扩展）
  const affordable = CARDS.filter(card => {
    if (!canBuyCard(state, card.id)) return false;
    const maxCount = card.maxCount ?? Infinity;
    return (state.cards[card.id] || 0) < maxCount;
  });
  if (affordable.length > 0) {
    // 优先买成本最高的（但不超过现金的 30%，避免破产）
    const budget = state.res.cash * 0.3;
    const candidates = affordable.filter(c => (c.cost.cash || 0) <= budget);
    if (candidates.length > 0) {
      candidates.sort((a, b) => (b.cost.cash || 0) - (a.cost.cash || 0));
      buyCard(state, candidates[0].id);
    }
  }
}

// ─────────────────────────────────────────
//  主 tick
// ─────────────────────────────────────────

export function tick(state) {
  if (state.gameOver) return;

  state.tick++;
  state.lastTickAt = Date.now();

  applyCardTick(state);
  applyComboTick(state);
  clampRes(state);
  tickCooldowns(state);

  if (state.autopilot) {
    runAutopilot(state);
  } else {
    checkEvents(state);
  }

  checkEndings(state);

  // 每隔一段 tick 自动记一条状态日志
  if (state.tick % 60 === 0) {
    const p = CONFIG.PHASES[state.phase] || state.phase;
    addLog(state, `⏱ ${p} · 现金 ${state.res.cash.toFixed(1)}万 · 用户 ${Math.floor(state.res.users)}`);
  }
}

// ─────────────────────────────────────────
//  购买卡牌
// ─────────────────────────────────────────

export function canBuyCard(state, cardId) {
  const def = CARD_MAP[cardId];
  if (!def) return false;
  // 解锁条件
  if (def.unlock) {
    try { if (!def.unlock(state)) return false; } catch { return false; }
  }
  // 数量上限
  const count = state.cards[cardId] || 0;
  if (def.maxCount !== null && count >= def.maxCount) return false;
  // 资源足够
  for (const [res, cost] of Object.entries(def.cost || {})) {
    if ((state.res[res] || 0) < cost) return false;
  }
  return true;
}

export function buyCard(state, cardId) {
  if (!canBuyCard(state, cardId)) return false;
  const def = CARD_MAP[cardId];
  for (const [res, cost] of Object.entries(def.cost || {})) {
    state.res[res] -= cost;
  }
  state.cards[cardId] = (state.cards[cardId] || 0) + 1;
  addLog(state, `🃏 放置：${def.emoji} ${def.name}`);
  return true;
}

// ─────────────────────────────────────────
//  业务组合
// ─────────────────────────────────────────

export function getAvailableCombos(state) {
  return COMBOS.filter(combo => {
    if (state.combos.includes(combo.id)) return false;
    // 互斥检查
    if (combo.exclusive && combo.exclusive.some(id => state.combos.includes(id))) return false;
    // 阶段检查
    const phaseOrder = ['idea', 'seed', 'series_a', 'series_b', 'late'];
    if (combo.unlockPhase) {
      if (phaseOrder.indexOf(state.phase) < phaseOrder.indexOf(combo.unlockPhase)) return false;
    }
    // 卡牌要求
    for (const [cardId, minCount] of Object.entries(combo.requires || {})) {
      if ((state.cards[cardId] || 0) < minCount) return false;
    }
    return true;
  });
}

export function canLaunchCombo(state, comboId) {
  const def = COMBO_MAP[comboId];
  if (!def) return false;
  if (state.combos.includes(comboId)) return false;
  for (const [res, cost] of Object.entries(def.cost || {})) {
    if ((state.res[res] || 0) < cost) return false;
  }
  return true;
}

export function launchCombo(state, comboId) {
  if (!canLaunchCombo(state, comboId)) return false;
  const def = COMBO_MAP[comboId];
  for (const [res, cost] of Object.entries(def.cost || {})) {
    state.res[res] -= cost;
  }
  state.combos.push(comboId);
  // 排除互斥项
  if (def.exclusive) {
    state.combos = state.combos.filter(id => !def.exclusive.includes(id));
  }
  addLog(state, `🚀 业务启动：${def.emoji} ${def.name}`);
  return true;
}

// ─────────────────────────────────────────
//  事件选择
// ─────────────────────────────────────────

export function resolveEvent(state, choiceIndex) {
  const ev = state.events.active;
  if (!ev) return;
  const choice = ev.choices[choiceIndex];
  if (!choice) return;

  // 事件效果启用 jitter：资源变动自动 ±30% 随机波动
  const proxy = makeEffectProxy(state, { jitter: true });
  try { choice.effect(proxy); } catch (e) { console.error('Event effect error', e); }
  clampRes(state);

  addLog(state, `💬 ${ev.title} → ${choice.result}`);

  if (!ev.oneTime && ev.cooldown) {
    state.events.cooldowns[ev.id] = ev.cooldown;
  }
  state.events.active = null;
}

// ─────────────────────────────────────────
//  离线收益
// ─────────────────────────────────────────

export function applyOfflineEarnings(state, nowTs) {
  const elapsed = Math.floor((nowTs - state.lastTickAt) / 1000);
  if (elapsed <= 1) return 0;
  const ticks = Math.min(elapsed, CONFIG.OFFLINE_CAP_SECONDS);
  const eff = CONFIG.OFFLINE_EFFICIENCY;

  // 模拟简化的离线 tick（不触发事件/结局，只算卡牌+combo产出）
  for (let i = 0; i < ticks; i++) {
    for (const [cardId, count] of Object.entries(state.cards)) {
      const def = CARD_MAP[cardId];
      if (!def || count <= 0) continue;
      for (let j = 0; j < count; j++) {
        if (def.produces) {
          for (const [res, val] of Object.entries(def.produces)) {
            state.res[res] = (state.res[res] || 0) + val * eff;
          }
        }
        if (def.upkeep) {
          for (const [res, val] of Object.entries(def.upkeep)) {
            applyUpkeep(state, res, val, eff);
          }
        }
      }
    }
    for (const comboId of state.combos) {
      const def = COMBO_MAP[comboId];
      if (!def) continue;
      for (const [res, val] of Object.entries(def.bonus)) {
        state.res[res] = (state.res[res] || 0) + val * eff;
      }
    }
  }
  clampRes(state);

  const hrs = (ticks / 3600).toFixed(1);
  addLog(state, `💤 离线 ${hrs}h，收益按 ${Math.round(eff * 100)}% 效率结算`);
  state.tick += ticks;
  state.lastTickAt = nowTs;
  return ticks;
}

// ─────────────────────────────────────────
//  存档 / 读档
// ─────────────────────────────────────────

export function serialize(state) {
  return {
    res: { ...state.res },
    cards: { ...state.cards },
    combos: [...state.combos],
    events: {
      triggered: [...state.events.triggered],
      cooldowns: { ...state.events.cooldowns },
      active: state.events.active ? state.events.active.id : null,
      globalCooldown: state.events.globalCooldown || 0,
    },
    phase: state.phase,
    log: state.log.slice(0, 40),
    tick: state.tick,
    autopilot: state.autopilot,
    gameOver: state.gameOver,
    ending: state.ending,
    startedAt: state.startedAt,
    lastTickAt: state.lastTickAt,
  };
}

export function deserialize(raw) {
  const state = freshState();
  if (!raw) return state;

  Object.assign(state.res, raw.res || {});
  state.cards = raw.cards || {};
  state.combos = raw.combos || [];
  state.events.triggered = raw.events?.triggered || [];
  state.events.cooldowns = raw.events?.cooldowns || {};
  state.events.globalCooldown = raw.events?.globalCooldown || 0;
  // 如果存档时有 active 事件，重新找出来
  if (raw.events?.active) {
    state.events.active = EVENTS.find(e => e.id === raw.events.active) || null;
  }
  state.phase = raw.phase || 'idea';
  state.log = raw.log || [];
  state.tick = raw.tick || 0;
  state.autopilot = raw.autopilot || false;
  state.gameOver = raw.gameOver || false;
  state.ending = raw.ending || null;
  state.startedAt = raw.startedAt || Date.now();
  state.lastTickAt = raw.lastTickAt || Date.now();
  return state;
}

// ─────────────────────────────────────────
//  辅助：获取每秒净产出（用于 UI 显示 +X/s）
// ─────────────────────────────────────────

export function getPerSecond(state) {
  const ps = {};
  for (const [cardId, count] of Object.entries(state.cards)) {
    const def = CARD_MAP[cardId];
    if (!def || count <= 0) continue;
    for (let i = 0; i < count; i++) {
      if (def.produces) for (const [r, v] of Object.entries(def.produces)) ps[r] = (ps[r] || 0) + v;
      if (def.upkeep)   for (const [r, v] of Object.entries(def.upkeep))   ps[r] = (ps[r] || 0) + (BAD_RESOURCES.has(r) ? v : -v);
    }
  }
  for (const comboId of state.combos) {
    const def = COMBO_MAP[comboId];
    if (!def) continue;
    for (const [r, v] of Object.entries(def.bonus)) ps[r] = (ps[r] || 0) + v;
  }
  return ps;
}

export function getCardDef(id)  { return CARD_MAP[id]; }
export function getComboDef(id) { return COMBO_MAP[id]; }
export function getEndingDef(id){ return ENDING_MAP[id]; }
export { CARDS, COMBOS, CONFIG };
export { freshState };
