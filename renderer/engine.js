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
import { UPGRADES } from '../content/upgrades.js';
import { ACHIEVEMENTS } from '../content/achievements.js';
import { COMPETITORS } from '../content/competitors.js';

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
      globalCooldown: 0,
    },
    phase: 'idea',
    log: [],
    tick: 0,
    autopilot: false,
    gameOver: false,
    ending: null,
    startedAt: Date.now(),
    lastTickAt: Date.now(),
    // ── 新增 ──
    companyName: '我的 AI 公司',        // 自定义公司名
    founderType: null,                   // 创始人人设 ID（'tech'|'product'|'sales'|'returnee'）
    stats: { upgrades: 0, sells: 0 },   // 统计计数（成就用）
    achievements: [],                     // 已解锁成就 id[]
    competitors: {},                      // { competitorId: { users, cash, hype } }
    quarterData: {                        // 季度报告用的快照
      lastQuarterTick: 0,
      snapshot: null,
      pending: null,
    },
    market: initMarket(),                  // 市场波动状态
    pendingChainEvents: [],                // 连锁事件队列 [{ eventId, triggerAtTick }]
  };
}

// ─────────────────────────────────────────
//  内部工具
// ─────────────────────────────────────────

function initMarket() {
  const m = {};
  for (const cat of (CONFIG.MARKET?.CATEGORIES || [])) {
    m[cat] = 1.0; // 初始系数 = 原价
  }
  m._lastTick = 0;
  return m;
}

function tickMarket(state) {
  const mc = CONFIG.MARKET;
  if (!mc) return;
  if (!state.market) state.market = initMarket();
  if (state.tick - (state.market._lastTick || 0) < (mc.UPDATE_INTERVAL || 30)) return;

  state.market._lastTick = state.tick;
  const floor = mc.FLOOR ?? 0.7;
  const ceiling = mc.CEILING ?? 1.4;
  const drift = mc.DRIFT ?? 0.08;

  for (const cat of mc.CATEGORIES) {
    const current = state.market[cat] ?? 1.0;
    const delta = (Math.random() - 0.5) * 2 * drift; // -drift ~ +drift
    state.market[cat] = Math.max(floor, Math.min(ceiling, current + delta));
  }
}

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
      if (prop === 'addLog') return (msg) => {
        const replaced = typeof msg === 'string'
          ? msg.replace(/\{\{company\}\}/g, target.companyName || '我的 AI 公司')
          : msg;
        addLog(target, replaced);
      };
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

  // ── 连锁事件优先检查 ──
  if (state.pendingChainEvents && state.pendingChainEvents.length > 0) {
    const ready = state.pendingChainEvents.findIndex(ce => state.tick >= ce.triggerAtTick);
    if (ready >= 0) {
      const chain = state.pendingChainEvents.splice(ready, 1)[0];
      const chainEv = EVENTS.find(e => e.id === chain.eventId);
      if (chainEv) {
        state.events.active = chainEv;
        if (chainEv.oneTime) state.events.triggered.push(chainEv.id);
        state.events.globalCooldown = CONFIG.EVENT_GLOBAL_COOLDOWN ?? 30;
        return;
      }
    }
  }

  // 全局冷却：两次事件之间至少间隔一段时间，避免连续弹窗
  if (state.events.globalCooldown > 0) {
    state.events.globalCooldown--;
    return;
  }

  const proxy = makeEffectProxy(state);
  const phaseOrder = ['idea', 'seed', 'series_a', 'series_b', 'late'];
  const currentPhaseIdx = phaseOrder.indexOf(state.phase);

  // 创始人人设事件权重 tag
  const founderDef = state.founderType ? CONFIG.FOUNDER_ARCHETYPES?.[state.founderType] : null;
  const founderTag = founderDef?.eventWeightTag;

  // 收集所有满足条件的候选事件
  const candidates = [];
  for (const ev of EVENTS) {
    // oneTime 且已触发
    if (ev.oneTime && state.events.triggered.includes(ev.id)) continue;
    // 有冷却
    if (state.events.cooldowns[ev.id]) continue;
    // 连锁事件只能被 chain 触发，不走普通检查
    if (ev.chainOnly) continue;
    // 阶段过滤：事件可指定 phase（字符串或数组）限制触发阶段
    if (ev.phase) {
      const allowedPhases = Array.isArray(ev.phase) ? ev.phase : [ev.phase];
      if (!allowedPhases.includes(state.phase)) continue;
    }
    // minPhase：最早在哪个阶段触发
    if (ev.minPhase) {
      if (currentPhaseIdx < phaseOrder.indexOf(ev.minPhase)) continue;
    }
    // 时代背景事件（ambient）：只按 tick 定时触发，不检查 condition
    if (ev.ambient) {
      if (!ev.triggerAtTick || state.tick !== ev.triggerAtTick) continue;
    } else {
      // 条件检查
      try {
        if (!ev.condition(proxy)) continue;
      } catch { continue; }
    }

    candidates.push(ev);
  }

  if (candidates.length === 0) return;

  // 时代背景事件（ambient）直接触发，不走概率
  const ambientEvent = candidates.find(ev => ev.ambient);
  if (ambientEvent) {
    state.events.active = ambientEvent;
    if (ambientEvent.oneTime) state.events.triggered.push(ambientEvent.id);
    state.events.globalCooldown = CONFIG.EVENT_GLOBAL_COOLDOWN ?? 30;
    return;
  }

  // 随机触发概率：每 tick 只有一定概率弹出事件（避免过于频繁）
  const triggerChance = CONFIG.EVENT_TRIGGER_CHANCE ?? 0.02;
  if (Math.random() > triggerChance) return;

  // 从候选事件中随机选一个（带权重：priority 越高权重越大）
  // 创始人人设加成：如果事件有 tags 且匹配创始人 tag，权重 ×2
  const getWeight = (ev) => {
    let weight = ev.priority ?? 1;
    if (founderTag && ev.tags && ev.tags.includes(founderTag)) weight *= 2;
    return weight;
  };
  const totalWeight = candidates.reduce((sum, ev) => sum + getWeight(ev), 0);
  let roll = Math.random() * totalWeight;
  let chosen = candidates[0];
  for (const ev of candidates) {
    roll -= getWeight(ev);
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
  tickCompetitors(state);
  tickMarket(state);

  if (state.autopilot) {
    runAutopilot(state);
  } else {
    checkEvents(state);
  }

  checkAchievements(state);
  checkQuarterReport(state);
  checkEndings(state);

  // 每隔一段 tick 自动记一条状态日志
  if (state.tick % 60 === 0) {
    const p = CONFIG.PHASES[state.phase] || state.phase;
    addLog(state, `⏱ ${p} · 现金 ${state.res.cash.toFixed(1)}万 · 用户 ${Math.floor(state.res.users)}`);
  }
}

// ─────────────────────────────────────────
//  动态定价：获取卡牌当前实际价格
// ─────────────────────────────────────────

export function getCardPrice(state, cardId) {
  const def = CARD_MAP[cardId];
  if (!def) return {};
  const count = state.cards[cardId] || 0;
  const scaling = CONFIG.CARD_PRICE_SCALING ?? 1.4;
  const countMultiplier = Math.pow(scaling, count);

  // 市场波动系数（按卡牌品类）
  const marketFactor = state.market?.[def.category] ?? 1.0;

  const price = {};
  for (const [res, baseCost] of Object.entries(def.cost || {})) {
    price[res] = Math.round(baseCost * countMultiplier * marketFactor * 10) / 10;
  }
  return price;
}

// ─────────────────────────────────────────
//  购买卡牌（动态定价）
// ─────────────────────────────────────────

export function canBuyCard(state, cardId) {
  const def = CARD_MAP[cardId];
  if (!def) return false;
  if (def.unlock) {
    try { if (!def.unlock(state)) return false; } catch { return false; }
  }
  const count = state.cards[cardId] || 0;
  if (def.maxCount !== null && count >= def.maxCount) return false;
  const price = getCardPrice(state, cardId);
  for (const [res, cost] of Object.entries(price)) {
    if ((state.res[res] || 0) < cost) return false;
  }
  return true;
}

export function buyCard(state, cardId) {
  if (!canBuyCard(state, cardId)) return false;
  const def = CARD_MAP[cardId];
  const price = getCardPrice(state, cardId);
  for (const [res, cost] of Object.entries(price)) {
    state.res[res] -= cost;
  }
  state.cards[cardId] = (state.cards[cardId] || 0) + 1;
  addLog(state, `🃏 放置：${def.emoji} ${def.name}`);
  return true;
}

// ─────────────────────────────────────────
//  卖出/回收卡牌
// ─────────────────────────────────────────

export function canSellCard(state, cardId) {
  return (state.cards[cardId] || 0) > 0;
}

export function sellCard(state, cardId) {
  if (!canSellCard(state, cardId)) return false;
  const def = CARD_MAP[cardId];
  if (!def) return false;
  state.cards[cardId]--;
  if (state.cards[cardId] <= 0) delete state.cards[cardId];
  // 返还基础价格的一定比例
  const refundRatio = CONFIG.CARD_SELL_REFUND_RATIO ?? 0.4;
  for (const [res, baseCost] of Object.entries(def.cost || {})) {
    state.res[res] = (state.res[res] || 0) + baseCost * refundRatio;
  }
  if (!state.stats) state.stats = { upgrades: 0, sells: 0 };
  state.stats.sells++;
  addLog(state, `✂️ 回收：${def.emoji} ${def.name}（返还 ${Math.round(refundRatio * 100)}%）`);
  return true;
}

// ─────────────────────────────────────────
//  卡牌合成/升级
// ─────────────────────────────────────────

export function getAvailableUpgrades(state) {
  const phaseOrder = ['idea', 'seed', 'series_a', 'series_b', 'late'];
  const currentIdx = phaseOrder.indexOf(state.phase);
  return UPGRADES.filter(up => {
    if (up.unlockPhase && currentIdx < phaseOrder.indexOf(up.unlockPhase)) return false;
    for (const [cardId, need] of Object.entries(up.from)) {
      if ((state.cards[cardId] || 0) < need) return false;
    }
    // 目标卡牌不能超上限
    const toDef = CARD_MAP[up.to];
    if (toDef && toDef.maxCount !== null) {
      if ((state.cards[up.to] || 0) >= toDef.maxCount) return false;
    }
    return true;
  });
}

export function upgradeCard(state, upgradeId) {
  const up = UPGRADES.find(u => u.id === upgradeId);
  if (!up) return false;
  // 验证
  for (const [cardId, need] of Object.entries(up.from)) {
    if ((state.cards[cardId] || 0) < need) return false;
  }
  // 消耗
  for (const [cardId, need] of Object.entries(up.from)) {
    state.cards[cardId] -= need;
    if (state.cards[cardId] <= 0) delete state.cards[cardId];
  }
  // 产出
  state.cards[up.to] = (state.cards[up.to] || 0) + 1;
  if (!state.stats) state.stats = { upgrades: 0, sells: 0 };
  state.stats.upgrades++;
  const toDef = CARD_MAP[up.to];
  addLog(state, `⬆️ 合成：${up.name} → ${toDef?.emoji || '?'} ${toDef?.name || up.to}`);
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

  // 替换文案中的 {{company}}
  const resultText = (typeof choice.result === 'string')
    ? choice.result.replace(/\{\{company\}\}/g, state.companyName || '我的 AI 公司')
    : choice.result;
  addLog(state, `💬 ${ev.title} → ${resultText}`);

  // ── 连锁事件：选择后延迟触发后续事件 ──
  if (choice.chainEvent) {
    const delay = choice.chainEvent.delay ?? 120;  // 默认 120 tick ≈ 2 分钟
    if (!state.pendingChainEvents) state.pendingChainEvents = [];
    state.pendingChainEvents.push({
      eventId: choice.chainEvent.eventId,
      triggerAtTick: state.tick + delay,
    });
  }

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
    companyName: state.companyName,
    founderType: state.founderType,
    stats: { ...state.stats },
    achievements: [...state.achievements],
    competitors: JSON.parse(JSON.stringify(state.competitors)),
    market: { ...state.market },
    quarterData: {
      lastQuarterTick: state.quarterData.lastQuarterTick,
      snapshot: state.quarterData.snapshot ? { ...state.quarterData.snapshot } : null,
    },
    pendingChainEvents: state.pendingChainEvents ? [...state.pendingChainEvents] : [],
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
  state.companyName = raw.companyName || '我的 AI 公司';
  state.founderType = raw.founderType || null;
  state.stats = raw.stats || { upgrades: 0, sells: 0 };
  state.achievements = raw.achievements || [];
  state.competitors = raw.competitors || {};
  state.market = raw.market || initMarket();
  state.quarterData = {
    lastQuarterTick: raw.quarterData?.lastQuarterTick || 0,
    snapshot: raw.quarterData?.snapshot || null,
    pending: null,
  };
  state.pendingChainEvents = raw.pendingChainEvents || [];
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

// ─────────────────────────────────────────
//  竞争对手 tick
// ─────────────────────────────────────────

function tickCompetitors(state) {
  for (const comp of COMPETITORS) {
    if (state.tick < comp.startTick) continue;
    // 初始化竞对状态
    if (!state.competitors[comp.id]) {
      state.competitors[comp.id] = { ...comp.initialState };
    }
    const cs = state.competitors[comp.id];

    // ── 随机化增长：基础速率 ×(0.5~1.8) + 偶发爆发/低谷 ──
    const roll = Math.random();
    let multiplier = 0.5 + Math.random() * 1.3;  // 0.5 ~ 1.8
    if (roll < 0.02) multiplier = 3.0;            // 2% 概率爆发增长
    else if (roll < 0.05) multiplier = 0.1;       // 3% 概率几乎停滞

    for (const [key, rate] of Object.entries(comp.growthRate)) {
      cs[key] = (cs[key] || 0) + rate * multiplier;
    }

    // 偶发负面事件：竞对也会翻车（每 tick 0.1% 概率）
    if (Math.random() < 0.001 && state.tick > comp.startTick + 100) {
      const setbacks = [
        { msg: `${comp.emoji} ${comp.name} 被曝出数据造假，用户流失`, users: -0.15, hype: -0.3 },
        { msg: `${comp.emoji} ${comp.name} CTO 离职了`, hype: -0.2 },
        { msg: `${comp.emoji} ${comp.name} 融资谈崩，估值腰斩`, cash: -0.3, hype: -0.2 },
      ];
      const sb = setbacks[Math.floor(Math.random() * setbacks.length)];
      for (const [key, ratio] of Object.entries(sb)) {
        if (key === 'msg') continue;
        cs[key] = Math.max(0, (cs[key] || 0) * (1 + ratio));
      }
      addLog(state, sb.msg);
    }

    // 检查里程碑事件
    for (const ms of comp.milestones) {
      if (state.tick === ms.tick) {
        addLog(state, ms.event);
      }
    }
  }
}

// ─────────────────────────────────────────
//  季度报告
// ─────────────────────────────────────────

function checkQuarterReport(state) {
  const interval = CONFIG.QUARTER_REPORT_INTERVAL ?? 120;
  if (state.tick - state.quarterData.lastQuarterTick < interval) return;
  if (state.tick < interval) {
    // 首个季度只拍快照，不出报告
    state.quarterData.lastQuarterTick = state.tick;
    state.quarterData.snapshot = takeSnapshot(state);
    return;
  }

  const prevSnap = state.quarterData.snapshot;
  const currentSnap = takeSnapshot(state);

  if (prevSnap) {
    state.quarterData.pending = {
      quarter: Math.floor(state.tick / interval),
      prev: prevSnap,
      current: currentSnap,
      competitors: JSON.parse(JSON.stringify(state.competitors)),
    };
  }

  state.quarterData.lastQuarterTick = state.tick;
  state.quarterData.snapshot = currentSnap;
}

function takeSnapshot(state) {
  return {
    cash: Math.round(state.res.cash * 10) / 10,
    users: Math.floor(state.res.users),
    hype: Math.round(state.res.hype),
    trust: Math.round(state.res.trust),
    stress: Math.round(state.res.stress),
    regulatory: Math.round(state.res.regulatory),
    phase: state.phase,
    cardCount: Object.values(state.cards).reduce((a, b) => a + b, 0),
    comboCount: state.combos.length,
  };
}

export function dismissQuarterReport(state) {
  state.quarterData.pending = null;
}

// ─────────────────────────────────────────
//  成就检查
// ─────────────────────────────────────────

function checkAchievements(state) {
  // 每 10 tick 检查一次，减少性能开销
  if (state.tick % 10 !== 0) return;

  const proxy = makeEffectProxy(state);
  for (const ach of ACHIEVEMENTS) {
    if (state.achievements.includes(ach.id)) continue;
    try {
      if (ach.condition(proxy)) {
        state.achievements.push(ach.id);
        addLog(state, `🏆 成就解锁：${ach.emoji} ${ach.name}`);
      }
    } catch { /* ignore */ }
  }
}

export function getCardDef(id)  { return CARD_MAP[id]; }
export function getComboDef(id) { return COMBO_MAP[id]; }
export function getEndingDef(id){ return ENDING_MAP[id]; }

/** 应用创始人人设加成到 state（开局时调用一次） */
export function applyFounderBonus(state, founderType) {
  const def = CONFIG.FOUNDER_ARCHETYPES?.[founderType];
  if (!def) return;
  state.founderType = founderType;
  for (const [res, val] of Object.entries(def.bonus || {})) {
    state.res[res] = (state.res[res] || 0) + val;
  }
}

export { CARDS, COMBOS, CONFIG, UPGRADES, ACHIEVEMENTS, COMPETITORS, ENDINGS };
export { freshState };
