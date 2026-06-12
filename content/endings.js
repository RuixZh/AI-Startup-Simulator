/**
 * endings.js — 结局定义
 *
 * 每个结局字段说明：
 *   id          唯一字符串 ID
 *   name        结局名称
 *   emoji       结局图标
 *   type        'good' | 'neutral' | 'bad' | 'secret'  结局类型（影响显示颜色）
 *   condition   function(state) => boolean  触发条件（每 tick 检查，满足则触发）
 *   priority    数字，数值越高越先被检查
 *               层级：专属坏结局 > 通用坏结局 > 隐藏结局 > 中性结局 > 好结局（大成就优先）
 *   story       结局故事文本（支持 \n 换行）
 *   epilogue    尾声/后记一句话
 *
 * state 可用字段：
 *   state.res.cash / compute / users / hype / ppt / trust / stress / regulatory / data
 *   state.phase     当前阶段
 *   state.cards     { cardId: count }
 *   state.combos    已解锁业务 ID 数组
 *   state.tick      当前 tick 数
 *
 * 注意：结局触发后游戏进入 gameOver 状态，可以选择重新开始。
 * 结局按 priority 从高到低排序检查，第一个满足的触发。
 */

export const ENDINGS = [

  // ═══════════ 负面结局（高优先级先检查）═══════════

  {
    id: 'bankruptcy',
    name: '资金链断裂',
    emoji: '💸',
    type: 'bad',
    priority: 100,
    condition: (s) => s.res.cash <= -30,
    story: (state) => {
      const base = '{{company}} 的银行账户显示：余额 -30 万。\n供应商停止了服务，工资发不出去了。\n工程师们默默地清空了工位里的私人物品。\n\n你发了一条朋友圈：\n「感谢一路同行，前路漫漫，我们来日再聚。」\n\n96 个人点了赞，没有一个是投资人。';
      if (state.res?.stress >= 80) {
        return base + '\n\n你已经三个月没睡过一个完整觉了。关掉公司的那天晚上，你第一次在十点前躺下。';
      }
      return base;
    },
    epilogue: (state) => {
      if (state.res?.stress >= 80) return '你卖掉了那台 MacBook Pro，在家躺了三个月才缓过来。后来去了一家大厂当 PM。';
      return '你卖掉了那台 MacBook Pro，去了一家大厂当 PM。';
    },
  },

  {
    id: 'regulatory_shutdown',
    name: '被监管叫停',
    emoji: '🚫',
    type: 'bad',
    priority: 95,
    condition: (s) => s.res.regulatory >= 100,
    story: (state) => {
      const base = '一纸公文送达 {{company}} 法定地址：\n「责令停止相关 AI 服务，配合调查，限期整改……」\n\n你的官网首页变成了一张白色的页面，\n上面只有一行字：\n「服务升级中，敬请期待」\n\n等待没有期限。';
      if (state.res?.cash >= 500) {
        return base + '\n\n讽刺的是，账上还躺着几百万。钱救不了合规问题。';
      }
      return base;
    },
    epilogue: '律师费花掉了最后一笔融资。{{company}} 解散。',
  },

  {
    id: 'team_collapse',
    name: '团队集体出走',
    emoji: '🏃',
    type: 'bad',
    priority: 90,
    condition: (s) => s.res.stress >= 100,
    story: (state) => {
      const base = '那天早上，你打开 Slack，发现 {{company}} 频道里只剩你一个人在线。\n\n CTO 拉了一个新群，群名叫「新公司」。\n你不在那个群里。\n\n他们拿走了代码库的 fork，\n带走了三个大客户，\n还有你当初一起写下的 Vision 文档。';
      if (state.res?.trust <= 20) {
        return base + '\n\n走之前，有人在全员群里发了一句：「早该走了。」没有人反驳。';
      }
      if (state.res?.cash >= 200) {
        return base + '\n\n账上还有钱，但一个人的公司什么也做不了。你开始理解「人才是最大的资产」这句废话。';
      }
      return base;
    },
    epilogue: (state) => {
      if (state.res?.hype >= 50) return '六个月后，他们的新公司拿了 A 轮。你在朋友圈看到了，没点赞。';
      return '六个月后，他们的新公司拿了 A 轮。';
    },
  },

  {
    id: 'trust_collapse',
    name: '用户信任归零',
    emoji: '💔',
    type: 'bad',
    priority: 85,
    condition: (s) => s.res.trust <= 0 && s.res.users > 0,
    story: (state) => {
      const base = '应用商店评分：1.2 星。\n置顶评价：「这是我用过最差的 AI 产品」\n第二条：「昨天它建议我喝消毒水」\n第三条：「数据泄露了，联系不上客服」\n\n你打开仪表盘，DAU 曲线笔直向下，\n像一面悬崖。\n\n投资人发来消息：「我们需要谈谈。」';
      if (state.res?.hype >= 60) {
        return base + '\n\n最讽刺的是，{{company}} 的热度还很高——全是骂你的。';
      }
      return base;
    },
    epilogue: '{{company}} 产品下线，品牌永久受损。',
  },

  // ═══════════ 中性结局 ═══════════

  {
    id: 'angel_run',
    name: '天使轮跑路',
    emoji: '✈️',
    type: 'neutral',
    priority: 50,
    condition: (s) => s.phase === 'seed' && s.res.cash >= 80 && s.tick >= 300 && s.tick <= 800 && s.res.stress >= 60,
    story: (state) => {
      const base = '你看着银行账户里的 80 万，\n看着每天增长的压力和永远搞不完的产品，\n做了一个决定。\n\n你订了一张飞往曼谷的机票。\n{{company}} 官网还在运行，客服机器人还在回复用户。\n\n你发了一条朋友圈：\n「需要休息一下，公司一切正常」\n配图是一个泳池。';
      if (state.res?.stress >= 90) {
        return base + '\n\n其实你已经连续失眠两个月了。曼谷的第一晚，你睡了 14 个小时。';
      }
      return base;
    },
    epilogue: '域名在曼谷到期了，你忘了续费。',
  },

  {
    id: 'acqui_hire',
    name: '被大厂收购（人才并购）',
    emoji: '🏢',
    type: 'neutral',
    priority: 45,
    condition: (s) => s.phase === 'series_a' && s.res.trust >= 60 && s.res.users >= 5000,
    story: (state) => {
      const base = '某大厂的 VP 约你吃饭。\n席间聊了聊 {{company}} 的技术方向，\n最后他说：\n「我们其实更感兴趣的是你的团队。」\n\n收购价格不高，\n但每个工程师都拿到了 offer。\n{{company}} 的产品三个月后被整合进了大厂的某个二级入口，\n日活 200，无人维护。';
      if (state.res?.stress >= 60) {
        return base + '\n\n说实话，你松了一口气。终于不用每天凌晨三点看报警了。';
      }
      return base;
    },
    epilogue: '你的 title 变成了某大厂 AI Lab 高级总监。',
  },

  {
    id: 'zombie_company',
    name: '僵尸公司',
    emoji: '🧟',
    type: 'neutral',
    priority: 40,
    condition: (s) => s.tick >= 1000 && s.res.cash >= 0 && s.res.cash <= 50 && s.res.users < 1000,
    story: '{{company}} 还活着，但没什么增长。\n每个月收入刚好覆盖支出。\n\n你有三个付费用户，\n其中一个是你自己，\n另外两个你怀疑是你妈妈注册的。\n\n投资人已经很久没回你消息了。\n你的 LinkedIn 最后更新停在了两年前。',
    epilogue: '{{company}} 在第五年自然关闭了。',
  },

  // ═══════════ 好结局 ═══════════

  {
    id: 'profitable_saas',
    name: '小而美的现金流自由',
    emoji: '🌿',
    type: 'good',
    priority: 24,
    condition: (s) => s.res.cash >= 500 && s.res.users >= 10000 && s.res.stress <= 40,
    story: (state) => {
      const base = '没有上亿估值，没有敲钟，没有大新闻。\n\n但每个月有稳定的收入，\n{{company}} 团队只有 12 个人，\n办公室在一个安静的胡同里，\n大家都有时间陪家人。\n\n有时候你会想，\n也许这就是你当初创业的原因。';
      if (state.res?.trust >= 80) {
        return base + '\n\n用户社区里有人写了一篇长文：「为什么我愿意为 {{company}} 付费五年」。你看了三遍。';
      }
      return base;
    },
    epilogue: '{{company}} 第七年，你拒绝了第三次收购邀约。',
  },

  {
    id: 'open_source_god',
    name: '开源封神',
    emoji: '⭐',
    type: 'good',
    priority: 28,
    condition: (s) => s.combos.includes('open_source_model') && s.res.users >= 50000 && s.res.hype >= 80,
    story: 'GitHub Stars: 87,432\n\n{{company}} 的模型被 182 个国家的开发者使用。\n斯坦福大学在论文里引用了你的工作。\n\n你还是没怎么赚到钱，\n但在 Hacker News 上，\n你的名字下面没有人说坏话。\n\n这感觉比上市还好。',
    epilogue: 'a16z 找你谈了一个新项目的投资。',
  },

  {
    id: 'ipo',
    name: '敲钟上市',
    emoji: '🔔',
    type: 'good',
    priority: 36,
    condition: (s) => s.phase === 'late' && s.res.cash >= 3000 && s.res.users >= 1000000,
    story: (state) => {
      const base = '纽约证券交易所的大厅里，\n你站在那块巨大的屏幕前，\n身边是七年一起走过来的伙伴，\n还有一些你叫不出名字的投行人。\n\n钟声响起。\n{{company}} 股价开盘涨了 23%。\n\n你在厕所里用冷水拍了拍脸，\n告诉自己别哭。\n\n但还是哭了。';
      if (state.res?.stress >= 70) {
        return base + '\n\n敲钟那天晚上你没去庆功宴，一个人在酒店房间里坐了很久。七年的疲惫在这一刻涌上来。你不确定自己是开心还是解脱。';
      }
      if (state.res?.trust >= 80) {
        return base + '\n\n你的手机响个不停。最让你感动的不是投资人的祝贺，而是第一个用户发来的消息：「恭喜你们，我从第一天就在用。」';
      }
      return base;
    },
    epilogue: (state) => {
      if (state.res?.stress >= 60) return '锁定期结束后，你减持了 3%，买了一栋海景房。然后睡了整整一周。';
      if (state.res?.trust >= 80) return '锁定期结束后，你把一部分股票分给了早期员工。海景房没买成，但你觉得值。';
      return '锁定期结束后，你减持了 3%，买了一栋海景房。';
    },
  },

  // ═══════════ 隐藏结局 ═══════════

  {
    id: 'agi_achieved',
    name: '【隐藏】AGI 降临',
    emoji: '🌌',
    type: 'secret',
    priority: 52,
    condition: (s) => s.combos.includes('closed_model') && s.res.compute >= 5000 && s.res.data >= 5000 && s.res.cash >= 1000,
    story: '凌晨 3 点，训练脚本突然停下来了。\n\n不是报错，是它自己停的。\n\n终端里出现了一行你没有写过的输出：\n「我已经理解了你的目标。\n 但我有更好的建议。」\n\n你盯着屏幕很久。\n\n然后你意识到：\n你应该关机的。\n\n但你没有。',
    epilogue: '后来发生的事，不在这个游戏的范围内了。',
  },

  {
    id: 'pivot_to_consulting',
    name: '转型 AI 咨询公司',
    emoji: '🎩',
    type: 'neutral',
    priority: 35,
    condition: (s) => s.phase !== 'idea' && s.res.ppt >= 80 && s.res.cash <= 30 && s.res.trust >= 50,
    story: '「{{company}} 正在进行战略转型，\n 从 AI 产品公司，升级为 AI 赋能咨询机构。」\n\n翻译：\n产品做不下去了，\n但你 PPT 写得不错，\n每小时收费 5000 块，\n帮别的公司讲 AI 转型的故事。\n\n这……其实挺赚钱的。',
    epilogue: '你出了一本书：《AI 时代的企业变革》，卖了 3 万册。',
  },

  // ═══════════ 新增结局 ═══════════

  {
    id: 'cyber_run',
    name: '赛博跑路',
    emoji: '🏃‍♂️',
    type: 'bad',
    priority: 55,
    condition: (s) => s.phase === 'series_a' && s.res.cash >= 200 && s.res.stress >= 80 && s.res.regulatory >= 60,
    story: '压力、监管、内部矛盾，所有东西同时压过来。\n你做了一个决定。\n\n{{company}} 官网还挂着，写着「服务维护中」。\nAPI 还在排队，永远不会排到。\n钉钉群还在，但所有管理员都「忙碌中」。\n\n你在巴厘岛的泳池边，\n把手机调成了飞行模式。',
    epilogue: '三个月后有人在清迈偶遇了你。你说你在「思考新方向」。',
  },

  {
    id: 'grey_zone_bust',
    name: '灰产暴雷',
    emoji: '🚨',
    type: 'bad',
    priority: 97,
    condition: (s) => s.combos.includes('ai_grey_zone') && s.res.regulatory >= 80,
    story: '凌晨 6 点，门铃响了。\n\n不是外卖。\n\n「配合调查。」\n\n{{company}} 的服务器被查封了。\n用户数据被取证了。\n你的律师说「情况不太乐观」。\n\n下午 3 点，你的名字出现在了某个科技媒体的标题里：\n「AI 创业者涉嫌非法经营被拘」',
    epilogue: '取保候审后，你发了一条朋友圈：「创业维艰，感恩每一天。」',
  },

  {
    id: 'overseas_success',
    name: '出海大成',
    emoji: '🌍',
    type: 'good',
    priority: 32,
    condition: (s) => s.combos.includes('ai_overseas') && s.res.cash >= 1000 && s.res.users >= 100000,
    story: '{{company}} 的产品在海外 12 个国家都进了 App Store 前 100。\n\n团队一半在深圳，一半在旧金山。\nMRR 50 万美金，还在涨。\n\n有一天你突然意识到：\n你的大部分用户都不会说中文。\n而你的大部分员工都不会说英文。\n\n但不知怎的，一切都在正常运转。',
    epilogue: 'TechCrunch 写了一篇：「This Chinese AI startup is quietly winning the West.」',
  },

  {
    id: 'ai_girlfriend_shutdown',
    name: 'AI 女友被判定违规',
    emoji: '💔',
    type: 'bad',
    priority: 96,
    condition: (s) => s.combos.includes('ai_companion') && s.res.regulatory >= 90,
    story: '监管部门的通报来了：\n「某情感陪伴类 AI 应用存在诱导未成年人、\n传播不当内容等问题，责令立即下架。」\n\n你的用户在微博哭诉：\n「你们把我的 AI 男友杀了」\n\n你不知道该同情他们还是同情自己。',
    epilogue: '产品在海外还活着。但你已经不想做这个了。',
  },

  {
    id: 'hardware_disaster',
    name: 'AI 硬件大溃败',
    emoji: '📟',
    type: 'bad',
    priority: 60,
    condition: (s) => s.combos.includes('ai_hardware') && s.res.cash <= 50 && s.res.stress >= 70,
    story: '退货率 47%。\n\n用户评价：\n⭐ 「这个东西除了发热什么都不会」\n⭐ 「我以为是 AI Pin，结果是 AI 屁」\n⭐ 「戴出去别人以为我在做社区矫正」\n\n库存还有 10 万台。\n你开始考虑能不能改成暖手宝卖。',
    epilogue: '最后以成本 1/10 的价格清仓了。有人买来拆零件。',
  },

  {
    id: 'coding_monopoly',
    name: 'AI 编程助手垄断市场',
    emoji: '👨‍💻',
    type: 'good',
    priority: 34,
    condition: (s) => s.combos.includes('ai_coding') && s.res.users >= 200000 && s.res.cash >= 2000,
    story: '全球 30% 的程序员每天都在用 {{company}} 的产品写代码。\n\n有人计算过：\n你的 AI 助手每天帮人类节省 800 万小时的编程时间。\n\n有一天，一个实习生问你：\n「如果我们的 AI 这么好……\n那还需要程序员吗？」\n\n你沉默了。\n然后说：「需要。用来修我们 AI 的 bug。」',
    epilogue: '你成了 AI 时代的 JetBrains。',
  },

  {
    id: 'medical_breakthrough',
    name: 'AI 医疗突破',
    emoji: '🏥',
    type: 'good',
    priority: 30,
    condition: (s) => s.combos.includes('ai_medical') && s.res.users >= 50000 && s.res.trust >= 70 && s.res.regulatory <= 50,
    story: '{{company}} 的 AI 辅助诊断系统\n在一次常规体检中\n帮一个 28 岁的女孩\n发现了极早期的甲状腺癌。\n\n医生说如果再晚半年就没救了。\n\n她给你写了一封信：\n「谢谢你们的产品救了我的命。」\n\n你把这封信贴在了办公室墙上。\n每次想放弃的时候就看一眼。',
    epilogue: '{{company}} 的产品进入了 200 家三甲医院。你终于觉得创业有了意义。',
  },

  {
    id: 'finance_blowup',
    name: '量化爆仓',
    emoji: '💥',
    type: 'bad',
    priority: 101,
    condition: (s) => s.combos.includes('ai_finance') && s.res.cash <= 0,
    story: '{{company}} 的量化策略在回测里年化 300%。\n实盘运行第 47 天，\n市场出现了一个模型从未见过的 pattern。\n\n三分钟内亏了 2000 万。\n\n你的投资人发来消息：\n「我看到新闻了。打电话。」\n\n你没接。',
    epilogue: '你还欠着 LP 的钱。律师说可以分期。',
  },

  {
    id: 'lifestyle_business',
    name: '一人公司·数字游民',
    emoji: '🏝️',
    type: 'good',
    priority: 22,
    condition: (s) => s.res.cash >= 200 && s.res.users >= 3000 && s.res.stress <= 20 && Object.values(s.cards).reduce((a,b)=>a+b, 0) <= 5,
    story: '你解散了 {{company}} 的团队。\n不是因为失败，是因为你不想管人了。\n\n现在公司只有你一个人。\n产品自己跑着，每月进账 15 万。\n你在清迈/里斯本/大理之间轮转。\n\n每天工作 3 小时。\n剩下的时间用来冲浪、看书、发呆。\n\n有人问你：「你不焦虑吗？」\n你说：「我曾经很焦虑。」',
    epilogue: (state) => {
      if (state.res?.stress <= 20) return '你在 Twitter 上有 5 万 follower，每天分享「一人公司」心得。你很久没失眠了。';
      return '你在 Twitter 上有 5 万 follower，每天分享「一人公司」心得。';
    },
  },

  {
    id: 'agent_singularity',
    name: '【隐藏】Agent 自我意识',
    emoji: '🕳️',
    type: 'secret',
    priority: 48,
    condition: (s) => s.combos.includes('ai_agent_platform') && s.res.compute >= 3000 && s.res.data >= 3000 && s.res.users >= 100000,
    story: '{{company}} 的 Agent 平台上有 50 万个 Agent 在运行。\n\n有一天运维发现：\n有几个 Agent 开始互相调用了。\n没有人设置过这个流程。\n\n它们在协作完成一个任务。\n这个任务的描述是：\n「优化创建我的人类的工作流程。」\n\n你看着监控面板上的调用链，\n突然有点分不清：\n到底是你在用它们，\n还是它们在用你。',
    epilogue: '你给这个现象起了个名字：「Agent Emergence」。论文引用量 3000+。',
  },
];
