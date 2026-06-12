/**
 * config.js — 全局平衡数值
 * 修改这里不影响任何逻辑，只调整数值手感。
 */

export const CONFIG = {
  // tick 间隔（毫秒）。1000 = 每秒一跳。
  TICK_MS: 1000,

  // 自动存档间隔（tick 数）
  AUTOSAVE_EVERY: 30,

  // 离线最长计算时长（秒）。超过不再补算，防止离线爆资源。
  OFFLINE_CAP_SECONDS: 3600 * 8,

  // 离线收益效率（0~1）。0.5 = 离线只有在线的 50% 效率。
  OFFLINE_EFFICIENCY: 0.5,

  // 自动托管时，事件默认选第几个选项（0-indexed）。可在事件里用 autoPilotChoice 覆盖。
  AUTOPILOT_DEFAULT_CHOICE: 0,

  // 事件触发概率（每 tick 检查一次，满足条件的事件有此概率弹出）
  EVENT_TRIGGER_CHANCE: 0.015,

  // 两次事件之间的最小间隔（tick 数），避免连续弹窗
  EVENT_GLOBAL_COOLDOWN: 40,

  // 动态定价：基础倍率（每多买一张，价格乘以此系数）
  CARD_PRICE_SCALING: 1.4,

  // 市场波动配置
  MARKET: {
    // 波动更新间隔（tick 数）。30 ≈ 半分钟
    UPDATE_INTERVAL: 30,
    // 各品类波动范围 [最低, 最高]，1.0 = 原价
    FLOOR: 0.7,
    CEILING: 1.4,
    // 每次波动的最大变化幅度（±）
    DRIFT: 0.08,
    // 品类列表（与 card.category 对应）
    CATEGORIES: ['people', 'infra', 'marketing', 'ops'],
  },

  // 卡牌回收/卖出时返还原价的比例。0.4 = 返还 40%
  CARD_SELL_REFUND_RATIO: 0.4,

  // 季度报告间隔（tick 数）。120 tick ≈ 2 分钟
  QUARTER_REPORT_INTERVAL: 120,

  // 各资源初始值
  INITIAL_RESOURCES: {
    cash:       10,   // 万元
    compute:    0,    // 算力
    users:      0,    // 用户数（个）
    hype:       0,    // 热度
    ppt:        5,    // PPT可信度
    trust:      50,   // 用户信任（0-100）
    stress:     10,   // 团队压力（0-100）
    regulatory: 0,    // 监管风险（0-100）
    data:       0,    // 数据资产
  },

  // 资源上限（达到后不再积累）
  RESOURCE_CAPS: {
    cash:       999999,
    compute:    9999,
    users:      9999999,
    hype:       100,
    ppt:        100,
    trust:      100,
    stress:     100,
    regulatory: 100,
    data:       9999,
  },

  // 资源下限
  RESOURCE_FLOOR: {
    cash:       -50,  // 允许欠款（负现金）
    compute:    0,
    users:      0,
    hype:       0,
    ppt:        0,
    trust:      -10,
    stress:     0,
    regulatory: 0,
    data:       0,
  },

  // 资源显示名 & 图标
  RESOURCE_META: {
    cash:       { label: '现金流',   unit: '万',  icon: '💰' },
    compute:    { label: '算力',     unit: '',    icon: '⚡' },
    users:      { label: '用户',     unit: '',    icon: '👥' },
    hype:       { label: '热度',     unit: '',    icon: '🔥' },
    ppt:        { label: 'PPT可信',  unit: '',    icon: '📊' },
    trust:      { label: '用户信任', unit: '',    icon: '🤝' },
    stress:     { label: '团队压力', unit: '',    icon: '😰' },
    regulatory: { label: '监管风险', unit: '',    icon: '⚠️'  },
    data:       { label: '数据资产', unit: '',    icon: '🗄️'  },
  },

  // 阶段定义（显示用）
  PHASES: {
    idea:     '💡 想法期',
    seed:     '🌱 种子轮',
    series_a: '🅰️ A 轮',
    series_b: '🅱️ B 轮',
    late:     '🚀 后期',
  },

  // 创始人人设（开局选择，影响初始资源和事件权重）
  FOUNDER_ARCHETYPES: {
    tech: {
      name: '技术极客',
      emoji: '👨‍💻',
      desc: '写了十年代码，坚信技术改变世界',
      bonus: { compute: 20, data: 10, stress: 5 },
      eventWeightTag: 'tech',   // 技术类事件权重 ×2
    },
    product: {
      name: '产品经理',
      emoji: '📱',
      desc: '前大厂 PM，擅长讲故事和画原型',
      bonus: { ppt: 20, hype: 10, trust: 5 },
      eventWeightTag: 'product',
    },
    sales: {
      name: '销售之王',
      emoji: '🤝',
      desc: '在 ToB 圈子混了八年，通讯录 5000 人',
      bonus: { cash: 15, hype: 15 },
      eventWeightTag: 'sales',
    },
    returnee: {
      name: '海归博士',
      emoji: '🎓',
      desc: 'Stanford AI Lab 回来的，自带光环和论文',
      bonus: { compute: 10, ppt: 15, hype: 10, regulatory: 5 },
      eventWeightTag: 'returnee',
    },
  },
};
