/**
 * competitors.js — 虚拟竞争对手
 *
 * 每个竞对字段说明：
 *   id          唯一 ID
 *   name        公司名称
 *   emoji       图标
 *   desc        简介
 *   growthRate  每 tick 的用户增长速度
 *   startTick   从第几个 tick 开始出现
 *   milestones  [{ tick, event }]  竞对在特定 tick 触发的新闻事件
 *
 * 竞对的数据是模拟的，不影响玩家的资源，但会在 UI 上形成对比和紧迫感。
 * milestones 中的 event 会作为日志显示。
 */

export const COMPETITORS = [

  {
    id: 'rival_alpha',
    name: 'AlphaBot AI',
    emoji: '🤖',
    desc: '比你早 3 个月成立的竞对，创始人是前大厂 P9',
    growthRate: { users: 3, cash: 0.15, hype: 0.05 },
    startTick: 0,
    initialState: { users: 50, cash: 30, hype: 5 },
    milestones: [
      { tick: 100,  event: '🤖 AlphaBot AI 完成了种子轮融资' },
      { tick: 250,  event: '🤖 AlphaBot AI 用户突破 1 万' },
      { tick: 500,  event: '🤖 AlphaBot AI 完成 A 轮融资，估值 2 亿' },
      { tick: 800,  event: '🤖 AlphaBot AI 登上了 36 氪头条' },
      { tick: 1200, event: '🤖 AlphaBot AI 被传正在筹备 B 轮' },
    ],
  },

  {
    id: 'rival_beta',
    name: 'BetaMind',
    emoji: '🧠',
    desc: '硅谷归来的技术派团队，号称自研大模型',
    growthRate: { users: 5, cash: 0.1, hype: 0.08 },
    startTick: 150,
    initialState: { users: 0, cash: 100, hype: 10 },
    milestones: [
      { tick: 200,  event: '🧠 BetaMind 宣布开源了一个小模型，GitHub 1000 ⭐' },
      { tick: 400,  event: '🧠 BetaMind 发布了技术博客，Hacker News 头条' },
      { tick: 700,  event: '🧠 BetaMind 获得知名 VC 领投 A 轮' },
      { tick: 1000, event: '🧠 BetaMind 用户突破 10 万' },
      { tick: 1400, event: '🧠 BetaMind 据说在谈收购' },
    ],
  },

  {
    id: 'rival_gamma',
    name: '灵犀 AI',
    emoji: '🦊',
    desc: '国企背景的 AI 公司，资源雄厚但节奏慢',
    growthRate: { users: 2, cash: 0.3, hype: 0.02 },
    startTick: 300,
    initialState: { users: 1000, cash: 500, hype: 3 },
    milestones: [
      { tick: 350,  event: '🦊 灵犀 AI 拿下了三个政府智慧城市项目' },
      { tick: 600,  event: '🦊 灵犀 AI 获得国资战略投资 5 亿' },
      { tick: 900,  event: '🦊 灵犀 AI 宣布进军 ToC 市场' },
      { tick: 1100, event: '🦊 灵犀 AI 的 App 上线了，UI 像政务系统' },
      { tick: 1500, event: '🦊 灵犀 AI 据说在筹备科创板上市' },
    ],
  },

  {
    id: 'rival_delta',
    name: 'NovaSpark',
    emoji: '✨',
    desc: '00 后大学生团队，产品感极强，在小红书上很火',
    growthRate: { users: 8, cash: 0.05, hype: 0.12 },
    startTick: 200,
    initialState: { users: 500, cash: 5, hype: 20 },
    milestones: [
      { tick: 250,  event: '✨ NovaSpark 在小红书爆了一条视频，50 万赞' },
      { tick: 450,  event: '✨ NovaSpark 完成天使轮，投资人是一位网红' },
      { tick: 650,  event: '✨ NovaSpark 用户突破 5 万，都是 Z 世代' },
      { tick: 850,  event: '✨ NovaSpark 创始人上了《创业新势力》节目' },
      { tick: 1100, event: '✨ NovaSpark 被爆出增长全靠刷量，股价暴跌' },
      { tick: 1300, event: '✨ NovaSpark 转型做 AI 教育，又活过来了' },
    ],
  },
];
