/**
 * combos.js — 业务组合（解锁新的公司方向）
 *
 * 每个 combo 字段说明：
 *   id          唯一字符串 ID
 *   name        业务名称
 *   emoji       图标
 *   desc        业务简介
 *   flavor      讽刺文案
 *   requires    { cardId: minCount }  需要哪些卡牌已放置
 *   cost        { resource: 数量 }    启动费用（一次性）
 *   bonus       { resource: 数量/tick } 永久 tick 加成
 *   unlockPhase 最早在哪个阶段可以解锁（null = 无限制）
 *   exclusive   互斥 combo id 数组（解锁这个后，这些 combo 消失）
 *
 * 业务解锁后会持续产生 bonus 加成，相当于一条稳定的收入/增长管线。
 */

export const COMBOS = [

  {
    id: 'saas_office',
    name: 'AI 办公 SaaS',
    emoji: '📝',
    desc: '给企业用户卖 AI 写作/总结/会议纪要工具',
    flavor: '「我们不是 ChatGPT，我们是垂直于职场场景的……」',
    requires: { api_key: 1, fullstack: 1 },
    cost: { cash: 20, compute: 50 },
    bonus: { cash: 0.3, users: 3, trust: 0.1 },
    unlockPhase: null,
    exclusive: [],
  },

  {
    id: 'ai_customer_service',
    name: 'AI 客服 SaaS',
    emoji: '🎧',
    desc: '帮企业替换 400 电话，卖 AI 客服机器人',
    flavor: '「我们节省了 70% 的人力成本」—— 被替换的客服不这么想',
    requires: { api_key: 1, bd: 1 },
    cost: { cash: 30, compute: 40 },
    bonus: { cash: 0.5, users: 2, stress: 0.2 },
    unlockPhase: null,
    exclusive: [],
  },

  {
    id: 'ai_companion',
    name: 'AI 陪伴应用',
    emoji: '💕',
    desc: '情感陪伴 + 虚拟角色，高留存，高监管风险',
    flavor: '用户说「它比我男/女朋友更懂我」，你不知道该高兴还是难过',
    requires: { api_key: 1, community: 1 },
    cost: { cash: 15, compute: 30 },
    bonus: { users: 10, hype: 0.5, regulatory: 0.3 },
    unlockPhase: null,
    exclusive: [],
  },

  {
    id: 'ai_education',
    name: 'AI 教育助手',
    emoji: '📚',
    desc: '学生用的 AI 辅导，家长用的焦虑制造机',
    flavor: '「我们让教育更公平」—— 定价 899 元/月',
    requires: { fullstack: 1, community: 1, wechat_account: 1 },
    cost: { cash: 25, data: 50 },
    bonus: { cash: 0.4, users: 5, regulatory: 0.1 },
    unlockPhase: null,
    exclusive: [],
  },

  {
    id: 'ai_search',
    name: 'AI 搜索引擎',
    emoji: '🔍',
    desc: '挑战百度，用 AI 重做信息检索',
    flavor: '你的 PPT 里有一页：「2026 年，超越谷歌」',
    requires: { gpu_cluster: 1, fullstack: 2, data_crawler: 1 },
    cost: { cash: 200, compute: 200, data: 100 },
    bonus: { users: 20, hype: 1, cash: 0.1, regulatory: 0.3 },
    unlockPhase: 'series_a',
    exclusive: [],
  },

  {
    id: 'open_source_model',
    name: '开源基础模型',
    emoji: '🧠',
    desc: '开源一个大模型，搏名气，GitHub ⭐ 破万',
    flavor: 'MRR = ¥0，GitHub Stars = 15,000，你宣布「我们不做商业化」',
    requires: { gpu_cluster: 1, tech_blog: 1, open_source: 1 },
    cost: { cash: 100, compute: 500 },
    bonus: { hype: 2, trust: 1, users: 15, cash: 0 },
    unlockPhase: 'seed',
    exclusive: ['closed_model'],
  },

  {
    id: 'closed_model',
    name: '闭源大模型 API',
    emoji: '🔐',
    desc: '做一个闭源模型，卖 API，走 OpenAI 路线',
    flavor: '「我们的模型是行业最强的」（无法验证）',
    requires: { gpu_cluster: 2, cto: 1 },
    cost: { cash: 300, compute: 1000 },
    bonus: { cash: 1, users: 5, regulatory: 0.2 },
    unlockPhase: 'series_a',
    exclusive: ['open_source_model'],
  },

  {
    id: 'ai_hardware',
    name: 'AI 硬件设备',
    emoji: '📟',
    desc: '做一个 AI Pin / AI 眼镜 / AI 手环，总之是硬件',
    flavor: '发布会上人人鼓掌，上市后人人退货',
    requires: { cto: 1, pr: 1 },
    cost: { cash: 500, compute: 100 },
    bonus: { hype: 3, cash: 0.2, stress: 1 },
    unlockPhase: 'series_b',
    exclusive: [],
  },

  {
    id: 'ai_legal',
    name: 'AI 法律助手',
    emoji: '⚖️',
    desc: '帮律师写文书，卖给律所',
    flavor: '真正的律师说「这东西不可靠」，他们还是买了',
    requires: { api_key: 1, bd: 1, lawyer: 1 },
    cost: { cash: 40, data: 30 },
    bonus: { cash: 0.6, users: 1, trust: 0.3, regulatory: -0.1 },
    unlockPhase: null,
    exclusive: [],
  },

  {
    id: 'ai_agent_platform',
    name: 'AI Agent 平台',
    emoji: '🤖',
    desc: '做一个 Agent 框架，让所有人都来你平台上搭 AI 工作流',
    flavor: '「下一代操作系统」—— 你 PPT 的第三页',
    requires: { cto: 1, fullstack: 2, open_source: 1 },
    cost: { cash: 150, compute: 200, data: 80 },
    bonus: { users: 12, hype: 1.5, cash: 0.4, trust: 0.5 },
    unlockPhase: 'series_a',
    exclusive: [],
  },

  // ───────── 新增业务方向 ─────────

  {
    id: 'ai_video',
    name: 'AI 短视频生成',
    emoji: '🎥',
    desc: '一键生成爆款短视频，帮 MCN 批量出内容',
    flavor: '「以后没有导演了，只有 Prompt 工程师」—— 你的投资人',
    requires: { gpu_cluster: 1, douyin_account: 1 },
    cost: { cash: 80, compute: 150 },
    bonus: { users: 8, hype: 2, cash: 0.3, regulatory: 0.2 },
    unlockPhase: 'seed',
    exclusive: [],
  },

  {
    id: 'ai_medical',
    name: 'AI 医疗问诊',
    emoji: '🏥',
    desc: '帮医生做预诊断、读片子、写病历',
    flavor: '利润率 80%，审批时间 800 天',
    requires: { fullstack: 2, lawyer: 1, data_crawler: 1 },
    cost: { cash: 200, data: 200, compute: 100 },
    bonus: { cash: 1.5, trust: 0.5, regulatory: 0.8, users: 2 },
    unlockPhase: 'series_a',
    exclusive: [],
  },

  {
    id: 'ai_overseas',
    name: '出海 SaaS',
    emoji: '🌏',
    desc: '把产品卖给海外市场，美元计价，利润翻倍',
    flavor: '「国内卷不动了，出海」—— 2024年创业圈最高频的一句话',
    requires: { fullstack: 1, twitter_kol: 1 },
    cost: { cash: 100, compute: 50 },
    bonus: { cash: 0.8, users: 6, hype: 0.5, stress: 0.3 },
    unlockPhase: 'seed',
    exclusive: [],
  },

  {
    id: 'ai_grey_zone',
    name: '灰产变现',
    emoji: '🌑',
    desc: '做一些「不好明说」的 AI 应用，增长爆炸，风险也爆炸',
    flavor: '「我们只是提供技术，用户怎么用是他们的事」',
    requires: { api_key: 2, data_crawler: 2 },
    cost: { cash: 10, compute: 30 },
    bonus: { cash: 2, users: 20, regulatory: 1.5, trust: -0.5 },
    unlockPhase: null,
    exclusive: [],
  },

  {
    id: 'ai_finance',
    name: 'AI 量化交易',
    emoji: '📈',
    desc: '用 AI 做量化策略，帮基金赚钱（或亏钱）',
    flavor: '回测收益 200%，实盘第一天就爆仓了',
    requires: { cto: 1, fullstack: 2, gpu_cluster: 1 },
    cost: { cash: 300, compute: 300, data: 150 },
    bonus: { cash: 2, stress: 0.5, regulatory: 0.5 },
    unlockPhase: 'series_a',
    exclusive: [],
  },

  {
    id: 'ai_coding',
    name: 'AI 编程助手',
    emoji: '💻',
    desc: '做 Copilot 竞品，帮程序员写代码',
    flavor: '你的产品在帮别人写代码的同时，你自己的代码还是人写的',
    requires: { fullstack: 2, api_key: 1, tech_blog: 1 },
    cost: { cash: 50, compute: 100, data: 80 },
    bonus: { users: 8, cash: 0.5, hype: 1, trust: 0.3 },
    unlockPhase: 'seed',
    exclusive: [],
  },

  {
    id: 'ai_music',
    name: 'AI 音乐生成',
    emoji: '🎵',
    desc: '帮用户一键生成原创音乐，版权归用户（大概）',
    flavor: '「这首歌是 AI 写的」「听不出来啊」「所以问题是？」',
    requires: { gpu_cluster: 1, community: 1 },
    cost: { cash: 60, compute: 80 },
    bonus: { users: 6, hype: 1.5, cash: 0.2, regulatory: 0.1 },
    unlockPhase: 'seed',
    exclusive: [],
  },

  {
    id: 'ai_recruitment',
    name: 'AI 招聘筛选',
    emoji: '📋',
    desc: '帮 HR 筛简历、做初面，效率提升 10 倍',
    flavor: '被拒的候选人永远不知道是 AI 把他筛掉的',
    requires: { api_key: 1, hr: 1, bd: 1 },
    cost: { cash: 30, data: 40 },
    bonus: { cash: 0.4, users: 3, trust: 0.2, stress: -0.2 },
    unlockPhase: null,
    exclusive: [],
  },

  {
    id: 'ai_browser',
    name: 'AI 浏览器',
    emoji: '🌐',
    desc: '做下一代 AI 原生浏览器，重新定义入口',
    flavor: '你的 DAU 是 Chrome 的 0.001%，但你管它叫「下一代入口」',
    requires: { cto: 1, fullstack: 2, gpu_cluster: 1 },
    cost: { cash: 500, compute: 300 },
    bonus: { users: 15, hype: 2, cash: 0.1, stress: 0.8 },
    unlockPhase: 'series_b',
    exclusive: [],
  },

  {
    id: 'ai_crm',
    name: 'AI CRM',
    emoji: '🗂️',
    desc: '用 AI 重做客户管理，自动跟进、自动总结、自动催款',
    flavor: '销售说「挺好用的」，然后继续用 Excel',
    requires: { fullstack: 1, bd: 1 },
    cost: { cash: 25, compute: 30, data: 20 },
    bonus: { cash: 0.4, users: 4, trust: 0.2 },
    unlockPhase: null,
    exclusive: [],
  },
];
