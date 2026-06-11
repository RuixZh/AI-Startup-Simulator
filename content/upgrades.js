/**
 * upgrades.js — 卡牌合成/升级规则
 *
 * 每条规则字段说明：
 *   id          唯一 ID
 *   name        合成名称（展示用）
 *   from        { cardId: count }  需要消耗的卡牌
 *   to          合成产出的卡牌 ID（产出 1 张）
 *   desc        说明文案
 *   flavor      讽刺文案
 *   unlockPhase 最早在哪个阶段可合成（null = 无限制）
 *
 * 合成时会移除 from 中指定数量的卡牌，并添加 1 张 to 卡牌。
 */

export const UPGRADES = [

  {
    id: 'intern_to_fullstack',
    name: '实习生 → 全栈工程师',
    from: { intern: 3 },
    to: 'fullstack',
    desc: '3 个实习生经历了 996、重构和线上故障，成长为 1 个全栈',
    flavor: '「感谢公司培养」—— 但他们下个月就跳槽了',
    unlockPhase: null,
  },

  {
    id: 'fullstack_to_cto',
    name: '全栈工程师 → CTO',
    from: { fullstack: 3 },
    to: 'cto',
    desc: '3 个全栈中最卷的那个，升任 CTO',
    flavor: '他的第一个决策是「我们重写整个系统」',
    unlockPhase: 'seed',
  },

  {
    id: 'data_labeler_to_researcher',
    name: '数据标注员 → AI 研究员',
    from: { data_labeler: 5 },
    to: 'ai_researcher',
    desc: '5 个标注员中有一个自学了论文，成了研究员',
    flavor: '他的第一篇论文标题：《标注员视角下的数据质量反思》',
    unlockPhase: 'seed',
  },

  {
    id: 'server_to_cluster',
    name: '云服务器 → GPU 集群',
    from: { server: 3 },
    to: 'gpu_cluster',
    desc: '3 台小服务器合并升级为一个 GPU 集群',
    flavor: '电费账单让你怀疑人生',
    unlockPhase: 'seed',
  },

  {
    id: 'xiaohongshu_to_kol',
    name: '小红书运营 → 推特 KOL',
    from: { xiaohongshu: 2, douyin_account: 1 },
    to: 'twitter_kol',
    desc: '国内平台玩转了，出海搞推特',
    flavor: '「中国 AI 出海记」—— 36氪的标题已经想好了',
    unlockPhase: 'seed',
  },

  {
    id: 'outsource_to_intern',
    name: '外包团队 → 实习生（内化）',
    from: { outsource_team: 2 },
    to: 'intern',
    desc: '把外包团队拆散，吸收进来当实习生',
    flavor: '成本降了，代码质量……也降了',
    unlockPhase: null,
  },

  {
    id: 'coffee_cowork_to_office',
    name: '咖啡机 + 工位 → 正式办公室',
    from: { coffee_machine: 1, coworking_space: 1 },
    to: 'monitoring',
    desc: '从共享工位搬进了有门禁的正式办公室',
    flavor: '终于不用担心隔壁公司偷听你们的需求评审了',
    unlockPhase: 'seed',
  },
];
