/**
 * achievements.js — 成就定义
 *
 * 每个成就字段说明：
 *   id          唯一 ID
 *   name        成就名称
 *   emoji       成就图标
 *   desc        解锁条件描述
 *   condition   function(state) => boolean  解锁条件
 *   secret      true = 隐藏成就，解锁前不显示名称和描述
 *
 * 成就一旦解锁永久保留，不会因重置游戏而丢失（存储在全局存档中）。
 */

export const ACHIEVEMENTS = [

  // ───── 里程碑 ─────
  {
    id: 'first_card',
    name: '万事开头难',
    emoji: '🃏',
    desc: '放置第一张卡牌',
    condition: (s) => Object.values(s.cards).some(c => c > 0),
    secret: false,
  },
  {
    id: 'first_user',
    name: '第一个用户',
    emoji: '👤',
    desc: '用户数达到 1',
    condition: (s) => s.res.users >= 1,
    secret: false,
  },
  {
    id: 'users_100',
    name: '产品市场契合？',
    emoji: '📈',
    desc: '用户数达到 100',
    condition: (s) => s.res.users >= 100,
    secret: false,
  },
  {
    id: 'users_10k',
    name: '增长飞轮',
    emoji: '🚀',
    desc: '用户数达到 10,000',
    condition: (s) => s.res.users >= 10000,
    secret: false,
  },
  {
    id: 'users_100k',
    name: '十万用户俱乐部',
    emoji: '🏆',
    desc: '用户数达到 100,000',
    condition: (s) => s.res.users >= 100000,
    secret: false,
  },
  {
    id: 'users_1m',
    name: '国民应用',
    emoji: '👑',
    desc: '用户数达到 1,000,000',
    condition: (s) => s.res.users >= 1000000,
    secret: false,
  },

  // ───── 资源类 ─────
  {
    id: 'cash_100',
    name: '百万富翁',
    emoji: '💰',
    desc: '现金流达到 100 万',
    condition: (s) => s.res.cash >= 100,
    secret: false,
  },
  {
    id: 'cash_1000',
    name: '千万身家',
    emoji: '💎',
    desc: '现金流达到 1000 万',
    condition: (s) => s.res.cash >= 1000,
    secret: false,
  },
  {
    id: 'hype_max',
    name: '顶流',
    emoji: '🔥',
    desc: '热度达到 100',
    condition: (s) => s.res.hype >= 100,
    secret: false,
  },
  {
    id: 'ppt_max',
    name: 'PPT 大师',
    emoji: '📊',
    desc: 'PPT可信度达到 100',
    condition: (s) => s.res.ppt >= 100,
    secret: false,
  },

  // ───── 阶段类 ─────
  {
    id: 'reach_seed',
    name: '拿到第一笔钱',
    emoji: '🌱',
    desc: '进入种子轮',
    condition: (s) => s.phase !== 'idea',
    secret: false,
  },
  {
    id: 'reach_series_a',
    name: 'A 轮选手',
    emoji: '🅰️',
    desc: '进入 A 轮',
    condition: (s) => ['series_a', 'series_b', 'late'].includes(s.phase),
    secret: false,
  },
  {
    id: 'reach_late',
    name: '临门一脚',
    emoji: '🚀',
    desc: '进入后期阶段',
    condition: (s) => s.phase === 'late',
    secret: false,
  },

  // ───── 卡牌/业务类 ─────
  {
    id: 'cards_10',
    name: '小团队',
    emoji: '👥',
    desc: '累计放置 10 张卡牌',
    condition: (s) => Object.values(s.cards).reduce((a, b) => a + b, 0) >= 10,
    secret: false,
  },
  {
    id: 'cards_30',
    name: '正规军',
    emoji: '🏢',
    desc: '累计放置 30 张卡牌',
    condition: (s) => Object.values(s.cards).reduce((a, b) => a + b, 0) >= 30,
    secret: false,
  },
  {
    id: 'first_combo',
    name: '找到方向了',
    emoji: '🧭',
    desc: '启动第一个业务方向',
    condition: (s) => s.combos.length >= 1,
    secret: false,
  },
  {
    id: 'combos_3',
    name: '多元化经营',
    emoji: '🌐',
    desc: '同时运营 3 个业务方向',
    condition: (s) => s.combos.length >= 3,
    secret: false,
  },
  {
    id: 'first_upgrade',
    name: '人才升级',
    emoji: '⬆️',
    desc: '完成第一次卡牌合成',
    condition: (s) => (s.stats?.upgrades || 0) >= 1,
    secret: false,
  },
  {
    id: 'first_sell',
    name: '优化组织',
    emoji: '✂️',
    desc: '第一次卖出卡牌',
    condition: (s) => (s.stats?.sells || 0) >= 1,
    secret: false,
  },

  // ───── 负面/挑战类 ─────
  {
    id: 'stress_80',
    name: '高压锅',
    emoji: '🫠',
    desc: '团队压力达到 80',
    condition: (s) => s.res.stress >= 80,
    secret: false,
  },
  {
    id: 'regulatory_80',
    name: '走钢丝',
    emoji: '⚠️',
    desc: '监管风险达到 80',
    condition: (s) => s.res.regulatory >= 80,
    secret: false,
  },
  {
    id: 'near_bankruptcy',
    name: '悬崖边',
    emoji: '😱',
    desc: '现金流跌到 -20 万但活了下来',
    condition: (s) => s.res.cash <= -20 && s.res.cash > -30,
    secret: false,
  },
  {
    id: 'trust_below_10',
    name: '口碑崩盘',
    emoji: '💔',
    desc: '用户信任跌到 10 以下',
    condition: (s) => s.res.trust < 10 && s.res.trust > 0,
    secret: false,
  },

  // ───── 隐藏成就 ─────
  {
    id: 'grey_zone_rich',
    name: '灰色地带',
    emoji: '🌑',
    desc: '???',
    condition: (s) => s.combos.includes('ai_grey_zone') && s.res.cash >= 500,
    secret: true,
  },
  {
    id: 'open_source_10k_stars',
    name: '⭐ 一万星',
    emoji: '⭐',
    desc: '???',
    condition: (s) => s.combos.includes('open_source_model') && s.res.users >= 50000,
    secret: true,
  },
  {
    id: 'survivor',
    name: '幸存者',
    emoji: '🛡️',
    desc: '???',
    condition: (s) => s.tick >= 1500 && s.res.cash > 0,
    secret: true,
  },
  {
    id: 'speed_runner',
    name: '闪电侠',
    emoji: '⚡',
    desc: '???',
    condition: (s) => s.phase === 'late' && s.tick <= 600,
    secret: true,
  },
];
