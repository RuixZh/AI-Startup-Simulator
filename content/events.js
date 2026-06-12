/**
 * events.js — 所有随机/触发事件
 *
 * 每个事件字段说明：
 *   id            唯一字符串 ID
 *   title         事件标题
 *   desc          事件详细描述（支持换行 \n）
 *   condition     function(state) => boolean  触发条件
 *   oneTime       true = 只触发一次；false = 可重复触发
 *   cooldown      重复事件的最短间隔 tick 数（oneTime=false 时生效）
 *   priority      随机权重（数字越大越容易被抽中，默认 1）
 *   minPhase      最早在哪个阶段触发（'idea'|'seed'|'series_a'|'series_b'|'late'，不写=无限制）
 *   phase         限定只能在指定阶段触发（字符串或字符串数组，不写=无限制）
 *   choices       选项数组（见下方）
 *   autoPilotChoice  自动托管时选哪个（0-indexed，不写则用全局默认）
 *
 * 每个 choice 字段：
 *   text          选项按钮文字
 *   result        选择后的提示文案（字符串）
 *   effect        function(state) => void  修改 state.res / state.phase / state.log 等
 *
 * 触发机制：
 *   引擎每 tick 按 EVENT_TRIGGER_CHANCE 概率检查事件，从所有满足条件的候选中
 *   按 priority 加权随机选一个触发。两次事件之间有 EVENT_GLOBAL_COOLDOWN tick 的冷却。
 *
 * state 结构（effect 函数可用的字段）：
 *   state.res.cash / compute / users / hype / ppt / trust / stress / regulatory / data
 *   state.phase     当前阶段 'idea' | 'seed' | 'series_a' | 'series_b' | 'late'
 *   state.cards     { cardId: count } 已放置卡牌数量
 *   state.combos    已解锁业务 ID 数组
 *   state.addLog(msg)  往日志加一条记录（调用这个即可，不要直接改 state.log）
 *
 * 小提示：effect 里直接 += / -= 数值即可，引擎会自动 clamp 到配置的上下限。
 */

export const EVENTS = [

  // ══════════════════════════════
  //  融资类事件
  // ══════════════════════════════

  {
    id: 'angel_pitch',
    title: '天使投资人约你喝咖啡',
    desc: '一个叫"王总"的人在 LinkedIn 上说要"聊聊"。\n他喝了两杯美式，翻了翻你的 Notion，问了一句：\n「你的护城河是什么？」',
    priority: 10,
    condition: (s) => s.phase === 'idea' && s.res.ppt >= 20 && s.res.hype >= 10,
    oneTime: false,
    cooldown: 200,
    tags: ['sales'],
    choices: [
      {
        text: '「我们有专有数据」',
        result: '王总若有所思，打了个电话。两周后你收到了 50 万。',
        effect: (s) => { s.res.cash += 50; s.res.ppt -= 10; s.phase = 'seed'; s.addLog('🌱 完成天使轮！现金 +50 万，进入种子期'); }
      },
      {
        text: '「我们在做 AGI」',
        result: '王总眼睛一亮。「多少钱够？」你说了个数，他没还价。',
        effect: (s) => { s.res.cash += 100; s.res.regulatory += 15; s.phase = 'seed'; s.addLog('🌱 AGI 故事讲出去了！融了 100 万，监管风险 +15'); }
      },
      {
        text: '「我们的团队很强」',
        result: '王总说：「团队很重要，但 traction 呢？」你沉默了。',
        effect: (s) => { s.res.ppt += 5; s.addLog('📊 王总没投，但给了你一些建议，PPT可信度 +5'); }
      },
      {
        text: '拒绝，你不想稀释股权',
        result: '你保持了 100% 股权，以及 0 现金流。',
        effect: (s) => { s.res.stress -= 5; s.addLog('💪 保住了股权，但钱没多。压力 -5（暂时）'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'seed_round',
    title: 'VC 约 Partner Meeting',
    desc: '一家叫「晨辉资本」的机构看了你的资料。\n他们让你去办公室「正式聊聊」。\n会议室的白板上还留着上一个创始人的 TAM 分析。',
    priority: 10,
    condition: (s) => s.phase === 'seed' && s.res.ppt >= 40 && s.res.users >= 100,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '接受 Pre-A，估值 3000 万',
        result: '你签了 TS，融了 500 万，代价是 20% 股权和每月汇报。',
        effect: (s) => { s.res.cash += 500; s.res.stress += 10; s.phase = 'series_a'; s.addLog('🅰️ Pre-A 完成！+500 万现金，进入 A 轮阶段'); }
      },
      {
        text: '嫌估值低，继续等',
        result: '三个月后，市场变了，另一家做同样事的公司融了你的两倍。',
        effect: (s) => { s.res.hype -= 10; s.res.stress += 15; s.addLog('😬 错过了窗口，热度 -10，压力 +15'); }
      },
      {
        text: '谈判，要求提高估值到 5000 万',
        result: '他们说要「再考虑」，最终回来了，估值 4000 万。',
        effect: (s) => { s.res.cash += 600; s.res.stress += 5; s.phase = 'series_a'; s.addLog('🅰️ 谈判成功！+600 万现金，A 轮阶段'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'series_b',
    title: '美元基金来了',
    desc: '一家美国 VC 说想投你的 B 轮。\n条件是：出海，或者拿下某个超级大客户。',
    priority: 10,
    condition: (s) => s.phase === 'series_a' && s.res.users >= 10000 && s.res.cash >= 100,
    oneTime: true,
    tags: ['sales', 'returnee'],
    choices: [
      {
        text: '接受 B 轮，承诺出海',
        result: '3000 万美元进账，你开始招会说英文的同事。',
        effect: (s) => { s.res.cash += 3000; s.res.stress += 20; s.phase = 'series_b'; s.addLog('🅱️ B 轮完成！+3000 万美元，压力暴增'); }
      },
      {
        text: '婉拒，专注国内市场',
        result: '你保持了控制权，但圈子里有人说你「格局小」。',
        effect: (s) => { s.res.ppt -= 10; s.res.trust += 5; s.addLog('🇨🇳 留守国内，PPT可信度 -10，信任 +5'); }
      }
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  竞争类事件
  // ══════════════════════════════

  {
    id: 'bigtech_clone',
    title: '字节/腾讯发布了和你一模一样的产品',
    desc: '你早上刷朋友圈，看到一条推送：\n「字节跳动正式发布 XX AI，功能全面覆盖……」\n截图里的 UI，和你上周刚上线的版本几乎一样。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.users >= 500 && s.phase !== 'idea',
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '发长文《为什么大厂做不好这件事》',
        result: '文章 10 万+，但大厂下周出了更新版本。',
        effect: (s) => { s.res.hype += 20; s.res.trust -= 5; s.addLog('🔥 热度 +20，但用户开始疑惑，信任 -5'); }
      },
      {
        text: '宣布转型做垂直场景',
        result: '你找到了一个大厂懒得做的角落，活了下来。',
        effect: (s) => { s.res.stress -= 5; s.res.trust += 10; s.addLog('🎯 垂直转型，信任 +10，压力 -5'); }
      },
      {
        text: '宣布加入大厂生态，成为插件',
        result: '流量来了，但你再也不是一家独立公司了。',
        effect: (s) => { s.res.users += 1000; s.res.ppt -= 20; s.addLog('🔌 接入大厂生态，用户 +1000，但独立性归零'); }
      },
      {
        text: '什么都不说，继续低头干',
        result: '沉默是金。真正的用户留下来了。',
        effect: (s) => { s.res.trust += 5; s.addLog('🤐 保持沉默，核心用户留存，信任 +5'); }
      }
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'competitor_funding',
    title: '竞争对手完成融资',
    desc: '和你做同一件事的那家公司，刚拿了 2 亿。\n他们的 CEO 在朋友圈发了一张和投资人的合照。\n你的投资人转发了，配文：「赛道验证」。',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.phase !== 'idea' && s.res.stress < 80,
    oneTime: false,
    cooldown: 200,
    tags: ['sales'],
    choices: [
      {
        text: '蹭热度，发声明「我们才是先行者」',
        result: '有人信了，有人嘲了。总体热度上升。',
        effect: (s) => { s.res.hype += 15; s.res.trust -= 3; s.addLog('📢 蹭热度，热度 +15，信任 -3'); }
      },
      {
        text: '加速，给团队画大饼',
        result: '团队 996 了两周。进度确实快了一些，压力也大了。',
        effect: (s) => { s.res.compute += 20; s.res.stress += 20; s.addLog('⚡ 算力资源 +20，但团队压力 +20'); }
      },
      {
        text: '淡定，专注产品',
        result: '你关掉了朋友圈。',
        effect: (s) => { s.res.stress -= 5; s.addLog('🧘 保持冷静，压力 -5'); }
      }
    ],
    autoPilotChoice: 2,
  },

  // ══════════════════════════════
  //  技术/产品类事件
  // ══════════════════════════════

  {
    id: 'hallucination',
    title: '你的 AI 开始胡说八道',
    desc: '一个用户截图发到了微博：\n你的 AI 助手建议他「用漂白水治疗感冒」。\n截图转发了 5000 次，热搜词条已经形成。',
    priority: 3,
    condition: (s) => s.res.users >= 200 && s.res.compute >= 20,
    oneTime: false,
    cooldown: 150,
    tags: ['tech'],
    choices: [
      {
        text: '紧急下架修复，官方道歉',
        result: '用户理解了，但你们连续三天没睡觉。',
        effect: (s) => { s.res.trust += 10; s.res.stress += 25; s.res.users -= 50; s.addLog('🛠️ 修复危机，信任 +10，压力 +25，用户 -50'); }
      },
      {
        text: '发声明：这是用户 Prompt 的问题',
        result: '技术圈 KOL 开始骂你，但事情过去了。',
        effect: (s) => { s.res.trust -= 20; s.res.stress -= 5; s.addLog('😤 甩锅用户，信任 -20，压力 -5'); }
      },
      {
        text: '包装成「AI 的创造力」',
        result: '有人信了。这个世界比你想象的更愿意相信。',
        effect: (s) => { s.res.hype += 15; s.res.trust -= 10; s.addLog('🪄 创意包装，热度 +15，信任 -10'); }
      },
      {
        text: '加免责声明「仅供参考」',
        result: '法务风险降低了，用户体验略微下降。',
        effect: (s) => { s.res.regulatory -= 5; s.res.users -= 20; s.addLog('⚖️ 添加免责声明，监管风险 -5，用户 -20'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'server_down',
    title: '服务器宕机了',
    desc: '凌晨 2 点，你的手机震动不停。\n监控显示：响应时间 timeout，错误率 100%。\n用户正在 Twitter 上 @你。',
    priority: 3,
    condition: (s) => s.res.users >= 100,
    oneTime: false,
    cooldown: 100,
    tags: ['tech'],
    choices: [
      {
        text: '立刻叫醒工程师修复',
        result: '两小时后恢复，工程师请了两天假。',
        effect: (s) => { s.res.stress += 20; s.res.trust -= 5; s.addLog('🔧 紧急修复，2 小时恢复，压力 +20，信任 -5'); }
      },
      {
        text: '发状态页「我们正在调查」然后去睡觉',
        result: '早上醒来，用户还在等。运维自己修好了。',
        effect: (s) => { s.res.trust -= 15; s.addLog('😴 被动响应，信任 -15'); }
      },
      {
        text: '转发到技术群求助',
        result: '开源社区帮你找到了 bug，也顺便看了你的烂代码。',
        effect: (s) => { s.res.trust += 5; s.res.hype += 5; s.res.stress -= 5; s.addLog('🌐 社区驰援，信任 +5，热度 +5，压力 -5'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'data_leak',
    title: '数据泄露',
    desc: '安全研究员在推特公开了一个链接：\n他绕过了你的 API 鉴权，读到了 1 万用户的聊天记录。\n他说「不是恶意的，只是验证漏洞」。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.data >= 100 && s.res.users >= 500,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '立刻公告并启动自查',
        result: '合规部门满意了。用户有点受伤，但信任了你的态度。',
        effect: (s) => { s.res.trust += 5; s.res.stress += 15; s.res.regulatory -= 10; s.addLog('📢 主动披露，信任 +5，监管风险 -10'); }
      },
      {
        text: '悄悄修复，不公开',
        result: '三个月后被记者挖出来，变成了更大的危机。',
        effect: (s) => { s.res.trust -= 30; s.res.regulatory += 20; s.addLog('💣 隐瞒暴雷，信任 -30，监管风险 +20'); }
      },
      {
        text: '聘请研究员为顾问',
        result: '危机变成了 PR，他发推说你们是「安全意识最强的 AI 公司」。',
        effect: (s) => { s.res.cash -= 3; s.res.trust += 15; s.res.hype += 10; s.addLog('🤝 变危为机，信任 +15，热度 +10'); }
      }
    ],
    autoPilotChoice: 2,
  },

  // ══════════════════════════════
  //  团队类事件
  // ══════════════════════════════

  {
    id: 'key_resign',
    title: '核心工程师提了离职',
    desc: '他发了一条消息：\n「我觉得我们对 AI 的理解不一样，祝公司越来越好。」\n离职原因实际上是他的期权还没 vest，但竞争对手给了他 Base+150%。',
    priority: 3,
    condition: (s) => s.res.stress >= 60 && (s.cards['fullstack'] || 0) >= 2,
    oneTime: false,
    cooldown: 180,
    tags: ['tech'],
    choices: [
      {
        text: '挽留：给他涨薪 30%',
        result: '他留下来了。其他工程师听说了，也来谈薪资了。',
        effect: (s) => { s.res.cash -= 5; s.res.stress += 5; s.addLog('💸 涨薪留人，现金 -5万，压力 +5（连锁反应）'); }
      },
      {
        text: '加速 vest，给他期权',
        result: '他留了，暂时的。',
        effect: (s) => { s.res.ppt -= 5; s.res.stress -= 5; s.addLog('📃 期权挽留，PPT可信度 -5，压力 -5'); }
      },
      {
        text: '放他走，给他写推荐信',
        result: '他走了，但在朋友圈说你是个好 CEO。口碑很重要。',
        effect: (s) => { s.res.trust += 5; s.res.compute -= 10; s.addLog('👋 体面分手，信任 +5，算力 -10'); }
      }
    ],
    autoPilotChoice: 2,
  },

  {
    id: 'maimai_expose',
    title: '脉脉匿名区出现了 {{company}}',
    desc: '有人在脉脉发了一帖：\n「某 AI 独角兽内幕：无休止 996，期权全是饼」\n话题标签 #AI创业真相。评论区炸了。',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.res.stress >= 70,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '公关介入，联系平台删帖',
        result: '帖子没了，但截图还在。"某 AI 独角兽"已经指向了你们。',
        effect: (s) => { s.res.regulatory += 10; s.res.trust -= 15; s.addLog('🗑️ 删帖操作，信任 -15，监管风险 +10'); }
      },
      {
        text: '创始人公开回应，承认问题',
        result: '知乎高赞：「难得见到这么坦诚的 CEO」。',
        effect: (s) => { s.res.trust += 20; s.res.stress -= 15; s.res.hype += 10; s.addLog('💬 坦诚回应，信任 +20，热度 +10'); }
      },
      {
        text: '给所有员工发 2000 元红包',
        result: '大家暂时开心了，但问题没解决。',
        effect: (s) => { s.res.cash -= 2; s.res.stress -= 20; s.addLog('🧧 红包安抚，现金 -2万，压力 -20'); }
      }
    ],
    autoPilotChoice: 1,
  },

  // ══════════════════════════════
  //  媒体/公关类事件
  // ══════════════════════════════

  {
    id: 'media_interview',
    title: '36氪 记者约访',
    desc: '「您好，我是 36 氪的记者，想了解一下贵公司\n在 AI 领域的最新进展……」\n\n她已经采访了你的三个竞争对手。',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.res.hype >= 30 && s.phase !== 'idea',
    oneTime: false,
    cooldown: 200,
    tags: ['sales', 'product'],
    choices: [
      {
        text: '接受采访，大方分享',
        result: '文章发出，标题：《这家 AI 公司，可能改变一切》',
        effect: (s) => { s.res.hype += 20; s.res.users += 200; s.res.trust += 5; s.addLog('📰 36氪报道，热度 +20，用户 +200'); }
      },
      {
        text: '接受，但「很多细节不方便透露」',
        result: '记者写了一篇读起来很无聊的文章，但没负面。',
        effect: (s) => { s.res.hype += 8; s.addLog('📝 谨慎受访，热度 +8'); }
      },
      {
        text: '拒绝采访',
        result: '记者转而采访了你的前员工。',
        effect: (s) => { s.res.trust -= 10; s.res.stress += 5; s.addLog('🚫 拒绝媒体，但前员工被访，信任 -10'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'podcast',
    title: '创始人受邀上播客',
    desc: '「硅谷 101」想请你分享创业故事。\n录音间里有一个陷阱问题：\n「如果 OpenAI 明天出了和你一样的功能，你怎么办？」',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.res.hype >= 20 && s.res.ppt >= 30,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '自信回答「我们的护城河是数据和场景」',
        result: '听众觉得你很自信。投资人私信了你。',
        effect: (s) => { s.res.ppt += 15; s.res.hype += 10; s.addLog('🎙️ 播客爆款，PPT可信度 +15，热度 +10'); }
      },
      {
        text: '诚实说「那我们就想办法转型」',
        result: '用户喜欢你的真诚，信任大幅提升。',
        effect: (s) => { s.res.trust += 20; s.res.hype += 5; s.addLog('💛 真诚加分，信任 +20，热度 +5'); }
      }
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  政策/监管类事件
  // ══════════════════════════════

  {
    id: 'regulation_draft',
    title: '生成式 AI 监管草案发布',
    desc: '工信部发布了《生成式人工智能服务管理暂行办法》\n（征求意见稿）。\n主要影响：数据合规、内容过滤、备案要求。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.users >= 1000,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '立刻组建合规团队应对',
        result: '你花了点钱，但监管风险大幅下降。',
        effect: (s) => { s.res.cash -= 10; s.res.regulatory -= 30; s.res.trust += 10; s.addLog('✅ 合规先行，监管风险 -30，现金 -10万'); }
      },
      {
        text: '观望，等看正式版',
        result: '正式版出来比草案还严。',
        effect: (s) => { s.res.regulatory += 10; s.addLog('⏳ 观望等待，但监管趋势收紧，风险 +10'); }
      },
      {
        text: '游说，参与意见征集',
        result: '你的意见被采纳了一条，圈子里有了名气。',
        effect: (s) => { s.res.ppt += 10; s.res.trust += 5; s.res.regulatory -= 10; s.addLog('🏛️ 参与立法，PPT可信度 +10，监管风险 -10'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'regulatory_probe',
    title: '监管部门来了',
    desc: '一封来自某局的函件：\n「关于对贵公司 AI 服务开展合规核查的通知」\n你需要在 30 天内提交一堆材料。',
    priority: 4,
    minPhase: 'seed',
    condition: (s) => s.res.regulatory >= 70,
    oneTime: false,
    cooldown: 300,
    tags: ['sales'],
    choices: [
      {
        text: '全力配合，提交所有材料',
        result: '通过了核查，但元气大伤。',
        effect: (s) => { s.res.cash -= 15; s.res.regulatory -= 40; s.res.stress += 20; s.addLog('📋 配合核查，监管风险 -40，但现金 -15万，压力 +20'); }
      },
      {
        text: '找律师先沟通',
        result: '律师帮你争取了时间，问题暂时压住了。',
        effect: (s) => { s.res.cash -= 5; s.res.regulatory -= 15; s.addLog('⚖️ 法律手段，监管风险 -15，现金 -5万'); }
      }
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  增长/里程碑类事件
  // ══════════════════════════════

  {
    id: 'product_hunt',
    title: '产品登上 Product Hunt 第一',
    desc: '你们今天空降 Product Hunt 榜首。\n海外用户在涌入，服务器开始抖。\n「Congratulations! You are #1 Product of the Day」',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.hype >= 50 && s.res.users >= 1000,
    oneTime: true,
    tags: ['product', 'returnee'],
    choices: [
      {
        text: '趁热扩容，全力承接流量',
        result: '用户留了下来，但这个月的服务器账单让你沉默了。',
        effect: (s) => { s.res.users += 2000; s.res.cash -= 20; s.res.trust += 10; s.addLog('🚀 Product Hunt 爆发！用户 +2000，现金 -20万'); }
      },
      {
        text: '开 waitlist，制造稀缺感',
        result: '排队名单 5000 人，人们更想要了。',
        effect: (s) => { s.res.hype += 20; s.res.users += 500; s.addLog('⏳ Waitlist 策略，热度 +20，用户 +500'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'users_100k',
    title: '用户突破 10 万',
    desc: '你盯着仪表盘，看到数字跳到了 100,001。\n你发了一条朋友圈。\n三分钟后，你的云账单提醒也来了。',
    priority: 5,
    minPhase: 'series_a',
    condition: (s) => s.res.users >= 100000,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '庆祝！发全员邮件',
        result: '团队士气大振。压力下降了。',
        effect: (s) => { s.res.stress -= 20; s.res.trust += 5; s.addLog('🎉 10万用户里程碑！全员士气提升，压力 -20'); }
      },
      {
        text: '马上开始商业化',
        result: '有人付费了，但也有人骂你之前白嫖结束了。',
        effect: (s) => { s.res.cash += 30; s.res.users -= 5000; s.addLog('💳 商业化启动，现金 +30万，流失免费用户 5000'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'enterprise_deal',
    title: '大客户要求私有化部署',
    desc: '一家世界 500 强企业发来 RFP：\n「需要 AI 解决方案，私有化部署，数据不出境。\n预算 200 万，交期 3 个月。」',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.phase !== 'idea' && s.res.trust >= 60,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '接单！砸锅卖铁也要做',
        result: '交期延了两周，但 200 万到账了，客户还续签了。',
        effect: (s) => { s.res.cash += 200; s.res.stress += 30; s.res.trust += 10; s.addLog('💰 拿下大客户！+200万，但团队压力爆炸 +30'); }
      },
      {
        text: '报价 500 万（试试）',
        result: '他们说「需要再对比一下」，三周后回来了，接受了 350 万。',
        effect: (s) => { s.res.cash += 350; s.res.stress += 25; s.addLog('🤑 谈判拿下 350万大单！'); }
      },
      {
        text: '婉拒，专注 SaaS 模式',
        result: '你保持了产品的纯粹性，但 200 万没了。',
        effect: (s) => { s.res.trust += 5; s.addLog('🎯 坚持 SaaS，保持产品专注'); }
      }
    ],
    autoPilotChoice: 1,
  },

  // ══════════════════════════════
  //  奇葩/黑色幽默事件
  // ══════════════════════════════

  {
    id: 'agi_claim',
    title: '你在推特上声称「我们快到 AGI 了」',
    desc: '你喝了三杯咖啡，凌晨发了一条推：\n"We are 6-12 months away from AGI."\n（你的产品其实是一个表单填写 AI）',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.res.ppt >= 50 && s.res.hype >= 40,
    oneTime: true,
    tags: ['tech', 'returnee'],
    choices: [
      {
        text: '坚持，配上技术细节',
        result: '圈子炸了。投资人打来电话。监管也打来了电话。',
        effect: (s) => { s.res.hype += 30; s.res.regulatory += 25; s.res.ppt += 10; s.addLog('🤯 AGI 宣言！热度 +30，但监管风险 +25'); }
      },
      {
        text: '删推，说账号被盗了',
        result: '没人信，但事情翻篇了。',
        effect: (s) => { s.res.trust -= 10; s.addLog('🗑️ 删推甩锅，信任 -10'); }
      },
      {
        text: '补一条：「我是在开玩笑」',
        result: '大家觉得你挺有幽默感。热度没有下降多少。',
        effect: (s) => { s.res.hype += 10; s.res.trust += 5; s.addLog('😂 幽默自嘲，热度 +10，信任 +5'); }
      }
    ],
    autoPilotChoice: 2,
  },

  {
    id: 'openai_price_cut',
    title: 'OpenAI 又降价了',
    desc: 'API 价格直接砍掉 80%。\n你的"AI 能力"成本骤降。\n但你的竞争对手也一样。\n赛道里所有人都在重新定价。',
    priority: 2,
    condition: (s) => (s.cards['api_key'] || 0) >= 1,
    oneTime: false,
    cooldown: 250,
    tags: ['tech'],
    choices: [
      {
        text: '立刻降价，抢占市场',
        result: '用户涌入，现金流压力增大。',
        effect: (s) => { s.res.users += 500; s.res.cash -= 5; s.addLog('💸 跟进降价，用户 +500，现金 -5万'); }
      },
      {
        text: '维持价格，打差异化',
        result: '你保住了利润率，但增长慢了。',
        effect: (s) => { s.res.trust += 5; s.addLog('💎 坚守溢价，信任 +5'); }
      },
      {
        text: '用省下的成本加速研发',
        result: '技术债减少了，团队更开心了。',
        effect: (s) => { s.res.compute += 30; s.res.stress -= 10; s.addLog('🔬 投研发，算力 +30，压力 -10'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'system_prompt_leak',
    title: '你的 System Prompt 被人扒出来了',
    desc: '一位用户发了一条推：\n「我发现了一个漏洞，可以读到 XX 的完整 System Prompt。\n里面写着：请假装你是……」\n评论区全是笑哭表情。',
    priority: 3,
    condition: (s) => s.res.users >= 300,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '道歉，修复漏洞',
        result: '危机解除，大家感受到了你的真诚。',
        effect: (s) => { s.res.trust += 5; s.res.hype -= 5; s.addLog('🔒 诚恳修复，信任 +5'); }
      },
      {
        text: '把这个 prompt 做成文创周边',
        result: '哈哈，热度反而涨了。',
        effect: (s) => { s.res.hype += 25; s.res.cash += 2; s.addLog('🎁 变废为宝！热度 +25，周边收入 +2万'); }
      },
      {
        text: '假装不知道',
        result: '三天后又有人截图传播了。',
        effect: (s) => { s.res.trust -= 15; s.res.hype += 5; s.addLog('🙈 假装不知，信任 -15，热度 +5（反向）'); }
      }
    ],
    autoPilotChoice: 1,
  },

  // ══════════════════════════════
  //  大厂竞争类事件
  // ══════════════════════════════

  {
    id: 'investor_moat',
    title: '投资人灵魂拷问',
    desc: '一位知名投资人盯着你的眼睛：\n「说说你的护城河是什么？\n要知道，OpenAI 明天就可以做你这个。」\n\n空气凝固了三秒。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.ppt >= 25 && s.phase !== 'idea',
    oneTime: false,
    cooldown: 250,
    tags: ['sales'],
    choices: [
      {
        text: '「我们有专有数据」',
        result: '他点了点头，虽然你知道那些数据是从公网爬的。',
        effect: (s) => { s.res.ppt += 20; s.addLog('🛡️ 护城河答辩：专有数据，PPT可信度 +20'); }
      },
      {
        text: '「我们有 founder-market fit」',
        result: '他笑了笑，说「这个说法我今天听了八次」。',
        effect: (s) => { s.res.hype += 10; s.addLog('💡 护城河答辩：创始人优势，热度 +10'); }
      },
      {
        text: '「我们正在做 AGI」',
        result: '他的眼睛亮了。但你知道你只是在调 prompt。',
        effect: (s) => { s.res.ppt += 10; s.res.regulatory += 10; s.addLog('🌌 AGI 宏大叙事，PPT +10，监管风险 +10'); }
      },
      {
        text: '沉默，但展示增长曲线',
        result: '你打开了仪表盘，让数据自己说话。',
        effect: (s) => {
          if (s.res.users > 10000) { s.res.cash += 100; s.res.ppt += 20; s.addLog('📈 数据说话！直接融资，现金 +100万'); }
          else { s.res.ppt -= 5; s.addLog('📉 数据不够好看，PPT可信度 -5'); }
        }
      }
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  模型/技术类事件
  // ══════════════════════════════

  {
    id: 'not_wrapper',
    title: '你发布了一篇《我们为什么不做套壳 ChatGPT》',
    desc: '文章写得很好，阐述了自研的重要性。\n三小时后，有人扒出你的 system prompt。\n里面第一行写着：「你是一个由 GPT-4 驱动的助手……」',
    priority: 2,
    condition: (s) => (s.cards['api_key'] || 0) >= 1 && s.res.hype >= 30,
    oneTime: true,
    tags: ['tech', 'product'],
    choices: [
      {
        text: '承认用了 GPT，但强调自己有应用层创新',
        result: '还行，大家觉得你态度不错。',
        effect: (s) => { s.res.trust += 5; s.res.hype -= 10; s.addLog('🤝 坦诚承认套壳，信任 +5，热度 -10'); }
      },
      {
        text: '坚持说「我们有自研模型」',
        result: '有人开始深挖了。你越描越黑。',
        effect: (s) => { s.res.trust -= 25; s.res.hype += 10; s.addLog('🤥 坚持否认，信任 -25，热度反增'); }
      },
      {
        text: '自嘲「被抓了」，转化为营销',
        result: '哈哈，大家反而觉得你挺可爱的。',
        effect: (s) => { s.res.hype += 30; s.res.trust -= 5; s.addLog('😂 自嘲营销，热度 +30！'); }
      }
    ],
    autoPilotChoice: 2,
  },

  {
    id: 'gpu_shortage',
    title: 'GPU 又涨价了',
    desc: '英伟达季度财报后，GPU 现货价格涨了 40%。\n你的算力成本直接飙升。\n黄仁勋笑着说：「AI 时代需要更多计算。」\n是的，也需要更多钱。',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => (s.cards['gpu_cluster'] || 0) >= 1,
    oneTime: false,
    cooldown: 350,
    tags: ['tech'],
    choices: [
      {
        text: '咬牙续约，长期锁价',
        result: '现金流紧张了，但算力稳了。',
        effect: (s) => { s.res.cash -= 30; s.addLog('💸 GPU 锁价续约，现金 -30万'); }
      },
      {
        text: '切换到更便宜的替代方案',
        result: '性能降了一点，但省了不少钱。',
        effect: (s) => { s.res.compute -= 15; s.res.cash += 10; s.addLog('💡 替代方案，算力 -15，现金 +10万'); }
      },
      {
        text: '用量化蒸馏把模型压缩一下',
        result: '效果还行，团队又学了新技术。',
        effect: (s) => { s.res.stress += 10; s.res.compute += 10; s.addLog('🗜️ 模型压缩，算力 +10，压力 +10'); }
      }
    ],
    autoPilotChoice: 1,
  },

  // ══════════════════════════════
  //  AI 陪伴/伦理类事件
  // ══════════════════════════════

  {
    id: 'ai_girlfriend_controversy',
    title: 'AI 女友引发舆论风暴',
    desc: '一位用户在微博发帖：\n「我的男朋友每天跟你们的 AI 聊天到凌晨三点，\n比跟我说的话还多。」\n帖子 3 万转发，央视点名了。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.combos.includes('ai_companion') && s.res.users >= 5000,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '强调产品定位是「心理陪伴」不是「替代关系」',
        result: '官方声明发了，专家表示认可。',
        effect: (s) => { s.res.trust += 10; s.res.regulatory += 5; s.addLog('📋 官方回应，定位心理陪伴'); }
      },
      {
        text: '限制深夜使用时长',
        result: '用户留存跌了，但争议小了。',
        effect: (s) => { s.res.users -= 2000; s.res.regulatory -= 15; s.res.trust += 15; s.addLog('⏰ 限制深夜，用户 -2000，但获得认可'); }
      },
      {
        text: '不回应，等热度过去',
        result: '热度确实过去了。但监管部门记住了你。',
        effect: (s) => { s.res.regulatory += 20; s.addLog('🙈 冷处理，监管风险 +20'); }
      }
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  融资/商业类事件
  // ══════════════════════════════

  {
    id: 'funding_seed',
    title: '种子轮来了',
    desc: '一位投资人在微信上找到你：\n「看了你们的产品，挺有意思的。\n聊聊？这周有空吗？」\n你回复的速度打破了自己的世界纪录。',
    priority: 10,
    condition: (s) => s.phase === 'idea' && s.res.ppt >= 40 && s.res.users >= 100,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '准备充分后见面，展示完整 BP',
        result: '他投了 500 万。你进入种子轮阶段。',
        effect: (s) => { s.res.cash += 500; s.phase = 'seed'; s.addLog('🌱 种子轮融资成功！+500万，进入种子轮'); }
      },
      {
        text: '约在咖啡馆，只聊 vision',
        result: '他觉得你格局很大，投了 300 万。',
        effect: (s) => { s.res.cash += 300; s.phase = 'seed'; s.addLog('🌱 种子轮融资！+300万，进入种子轮'); }
      },
      {
        text: '要价太高，吓跑了他',
        result: '他介绍了另一个投资人，但那人还在观望。',
        effect: (s) => { s.res.ppt += 10; s.addLog('💼 要价太高，错过机会，但 PPT 更自信了'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'funding_a',
    title: 'A 轮融资机会',
    desc: '一家头部 VC 的合伙人主动约饭：\n「我们内部讨论了你们的项目，\n觉得有 A 轮的潜力。\n你心理预期的估值是多少？」\n\n你心跳加速到 120。',
    priority: 10,
    condition: (s) => s.phase === 'seed' && s.res.cash >= 50 && s.res.users >= 5000 && s.res.ppt >= 60,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '报一个合理的估值',
        result: 'A 轮 2000 万到账。公司步入正轨。',
        effect: (s) => { s.res.cash += 2000; s.phase = 'series_a'; s.addLog('🅰️ A轮融资成功！+2000万，进入 A 轮阶段'); }
      },
      {
        text: '报一个大胆的估值，赌一把',
        result: '他们犹豫了两周，最终接受了。3000 万。',
        effect: (s) => { s.res.cash += 3000; s.res.stress += 10; s.phase = 'series_a'; s.addLog('🅰️ A轮大额融资！+3000万，但期望值也更高了'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'funding_b',
    title: 'B 轮融资谈判',
    desc: '你的数据不错，多家 VC 抢着要投。\n但其中一家要求一票否决权。\n你的律师说：「小心。」',
    priority: 10,
    condition: (s) => s.phase === 'series_a' && s.res.cash >= 500 && s.res.users >= 50000,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '接受条款，拿钱是第一位的',
        result: 'B 轮 8000 万到账。但你失去了部分控制权。',
        effect: (s) => { s.res.cash += 8000; s.res.stress += 15; s.phase = 'series_b'; s.addLog('🅱️ B 轮融资！+8000万，进入 B 轮'); }
      },
      {
        text: '跟另一家谈，不给否决权',
        result: '金额少一点，但你保住了控制权。5000 万到账。',
        effect: (s) => { s.res.cash += 5000; s.phase = 'series_b'; s.addLog('🅱️ B 轮融资！+5000万，保住控制权'); }
      },
      {
        text: '暂时不融，先做利润',
        result: '团队觉得你很有骨气。但钱确实越来越紧。',
        effect: (s) => { s.res.trust += 15; s.res.stress -= 10; s.addLog('💪 暂不融资，自力更生'); }
      }
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'late_stage',
    title: '后期融资 / Pre-IPO',
    desc: '高盛的人来了。\n「你们有没有考虑过上市？」\n你说没有。但你已经在看纽约的房价了。',
    priority: 10,
    condition: (s) => s.phase === 'series_b' && s.res.cash >= 2000 && s.res.users >= 500000,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '启动 IPO 准备',
        result: '后期阶段开始。审计师、律师、投行轮番上阵。',
        effect: (s) => { s.res.cash += 10000; s.res.stress += 25; s.phase = 'late'; s.addLog('🚀 进入后期阶段！Pre-IPO 融资到账'); }
      },
      {
        text: '现在还不是时候',
        result: '你觉得产品还需要沉淀。团队很认可。',
        effect: (s) => { s.res.trust += 10; s.res.stress -= 5; s.addLog('🧘 保持节奏，暂不上市'); }
      }
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  行业热梗事件
  // ══════════════════════════════

  {
    id: 'chatgpt_moment',
    title: '{{company}} 的产品有了自己的「ChatGPT 时刻」',
    desc: '一位用户的使用截图被疯转：\n「这个 AI 居然帮我写了一封让前任破防的信」\n一夜之间注册量暴涨。服务器在尖叫。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.hype >= 60 && s.res.users >= 3000,
    oneTime: true,
    tags: ['tech', 'product'],
    choices: [
      {
        text: '全力扩容，一个用户也不能丢',
        result: '扛住了！用户留存创新高。',
        effect: (s) => { s.res.users += 10000; s.res.cash -= 50; s.res.hype += 20; s.addLog('🔥 ChatGPT 时刻！用户 +10000，热度 +20'); }
      },
      {
        text: '限流 + waitlist，饥饿营销',
        result: '「某 AI 产品 waitlist 已排到 10 万人」',
        effect: (s) => { s.res.hype += 30; s.res.users += 3000; s.addLog('⏳ 饥饿营销成功，热度 +30'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'techbro_twitter',
    title: '创始人在推特翻车了',
    desc: '你凌晨发了一条推：\n「如果你每天工作不到 16 小时，你不够热爱你的事业。」\n引用转发 2000+，90% 是在骂你。',
    priority: 2,
    condition: (s) => s.res.hype >= 30,
    oneTime: true,
    tags: ['returnee', 'product'],
    choices: [
      {
        text: '删推 + 道歉',
        result: '「他道歉了」又上了一次热搜。',
        effect: (s) => { s.res.hype += 5; s.res.trust += 5; s.res.stress += 10; s.addLog('🗑️ 删推道歉，二次热搜'); }
      },
      {
        text: '加倍下注：「我说的是事实」',
        result: '你成了创投圈最具争议的人。投资人私信问候了你。',
        effect: (s) => { s.res.hype += 25; s.res.trust -= 20; s.res.ppt += 5; s.addLog('🔥 加倍发言，争议之王'); }
      },
      {
        text: '说号被盗了',
        result: '没人信，但至少新闻写的是「疑似被盗」。',
        effect: (s) => { s.res.trust -= 5; s.addLog('🤷 号被盗了（没人信）'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'yc_application',
    title: 'Y Combinator 申请',
    desc: '你提交了 YC 的申请。\n面试邀请来了。\n视频那头是两个穿帽衫的人，\n他们问的第一个问题是：\n「Tell me something that is true, that nobody agrees with.」',
    priority: 8,
    condition: (s) => s.res.ppt >= 35 && s.res.users >= 500 && s.phase === 'idea',
    oneTime: true,
    tags: ['returnee', 'sales'],
    choices: [
      {
        text: '讲一个真实的行业洞察',
        result: '他们点了点头：「Welcome to YC.」',
        effect: (s) => { s.res.cash += 200; s.res.hype += 20; s.res.ppt += 15; s.addLog('🎓 YC 录取！现金 +200万，热度 +20'); }
      },
      {
        text: '背一段准备好的话术',
        result: '「We\'ll pass. Good luck.」',
        effect: (s) => { s.res.stress += 10; s.addLog('❌ YC 拒绝了你'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'demo_day_disaster',
    title: '路演现场翻车',
    desc: '你在台上演示产品。\n投影仪连上了。你按下回车。\nAI 当着 200 个投资人的面说了一句：\n「我是 ChatGPT，很高兴为您服务。」\n\n全场沉默。',
    priority: 2,
    condition: (s) => (s.cards['api_key'] || 0) >= 1 && s.res.ppt >= 40 && (s.cards['demo_day'] || 0) >= 1,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '硬撑：「这是我们调试时的一个 placeholder」',
        result: '部分人信了。部分人开始录像。',
        effect: (s) => { s.res.ppt -= 15; s.res.trust -= 10; s.addLog('😰 路演翻车！PPT可信度 -15'); }
      },
      {
        text: '自嘲：开始即兴脱口秀',
        result: '全场笑了。你反而成了当天最出名的项目。',
        effect: (s) => { s.res.hype += 20; s.res.trust += 10; s.addLog('😂 路演翻车变脱口秀！热度 +20'); }
      }
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'copycat_lawsuit',
    title: '竞争对手指控你抄袭',
    desc: '一家比你早三个月上线的公司发了律师函：\n「贵公司产品界面与我方高度相似，涉嫌侵权。」\n说实话，你们确实参考了。\n但他们也是抄的 Linear。',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.res.users >= 3000 && s.combos.length >= 1,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '找律师应对，发反驳声明',
        result: '官司打了半年，最后庭外和解。',
        effect: (s) => { s.res.cash -= 20; s.res.regulatory -= 5; s.addLog('⚖️ 抄袭纠纷和解，现金 -20万'); }
      },
      {
        text: '改界面，息事宁人',
        result: '用户说新界面更难用了。',
        effect: (s) => { s.res.trust -= 5; s.res.stress += 10; s.addLog('🎨 界面改版避嫌，用户不太满意'); }
      },
      {
        text: '反诉他们也是抄的',
        result: '互相指控，行业吃瓜，双方都上了热搜。',
        effect: (s) => { s.res.hype += 15; s.res.cash -= 10; s.addLog('🔥 互诉大战，热度 +15，律师费 -10万'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'open_source_drama',
    title: '开源社区炸锅了',
    desc: '你修改了开源项目的 License，从 MIT 改成了商业限制协议。\n\nGitHub Issues 一夜之间多了 300 条。\n热门 Issue 标题：\n「Shame on you. License change killed our trust.」',
    priority: 2,
    minPhase: 'series_a',
    condition: (s) => s.combos.includes('open_source_model') && s.res.users >= 10000,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '改回来，道歉',
        result: '社区原谅了你。信任恢复了大部分。',
        effect: (s) => { s.res.trust += 15; s.res.hype -= 5; s.addLog('🔙 License 回滚，社区和解'); }
      },
      {
        text: '坚持商业 License',
        result: '社区 fork 了你的项目。你保住了商业模式。',
        effect: (s) => { s.res.users -= 5000; s.res.cash += 20; s.res.trust -= 20; s.addLog('📜 坚持商业化，社区分裂'); }
      },
      {
        text: '推出双轨 License（社区版 + 商业版）',
        result: '两边都勉强满意了。事情暂时过去了。',
        effect: (s) => { s.res.trust += 5; s.res.cash += 10; s.addLog('🤝 双轨 License，折中方案'); }
      }
    ],
    autoPilotChoice: 2,
  },

  {
    id: 'intern_genius',
    title: '实习生写了一个爆款功能',
    desc: '那个月薪 2000 的实习生，\n用一个周末写了一个新功能。\n用户疯了：「这个比你们主产品好用 10 倍」\n\n他还在 README 里加了一行：\n「感谢公司给我这个做 side project 的环境 :)」',
    priority: 2,
    condition: (s) => (s.cards['intern'] || 0) >= 2,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '给他转正 + 期权',
        result: '他成了核心工程师。简历上的「参与 AGI 研发」变成了真的。',
        effect: (s) => { s.res.cash -= 5; s.res.compute += 20; s.res.users += 1000; s.res.stress -= 10; s.addLog('⭐ 实习生转正，用户 +1000！'); }
      },
      {
        text: '把功能并入主线，不提他的名字',
        result: '他发了一条脉脉匿名帖。',
        effect: (s) => { s.res.users += 500; s.res.stress += 15; s.res.trust -= 10; s.addLog('😤 功能并入但未署名，员工不满'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'ai_replaces_jobs',
    title: '媒体报道：「AI 将取代 xxx 万个岗位」',
    desc: '央视新闻播了一段专题：\n「人工智能正在加速渗透各行各业……」\n配图用的是你们产品的截图。\n你不确定这算好事还是坏事。',
    priority: 2,
    minPhase: 'series_a',
    condition: (s) => s.res.users >= 10000 && s.res.hype >= 40,
    oneTime: true,
    tags: ['tech', 'product'],
    choices: [
      {
        text: '发声明：「我们是赋能人类，不是取代」',
        result: '标准公关话术，大家麻木了。',
        effect: (s) => { s.res.trust += 5; s.addLog('📢 AI 赋能声明，信任 +5'); }
      },
      {
        text: '蹭热度：发一篇深度分析',
        result: '10 万+阅读量，但评论区骂声一片。',
        effect: (s) => { s.res.hype += 15; s.res.trust -= 10; s.addLog('📝 蹭 AI 取代人类热度，阅读量爆了'); }
      },
      {
        text: '低调处理，不回应',
        result: '新闻过了就过了。世界继续运转。',
        effect: (s) => { s.addLog('🤐 冷处理 AI 取代论'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'competitor_acquisition',
    title: '竞争对手被收购了',
    desc: '你最大的竞对被某大厂以 10 亿估值收购。\n你的投资人发来消息：\n「这说明赛道被验证了。\n也说明你需要更快。」',
    priority: 2,
    minPhase: 'series_a',
    condition: (s) => s.phase !== 'idea' && s.res.users >= 5000,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '加速融资，提高估值预期',
        result: '投资人确实更积极了。',
        effect: (s) => { s.res.ppt += 20; s.res.hype += 10; s.addLog('📈 竞对被收，赛道验证，PPT +20'); }
      },
      {
        text: '挖他们的人',
        result: '三个核心工程师被你挖来了。',
        effect: (s) => { s.res.cash -= 20; s.res.compute += 30; s.res.stress -= 5; s.addLog('🏴‍☠️ 挖角竞对团队，算力 +30'); }
      },
      {
        text: '重新审视自己的方向',
        result: '你发现自己其实做得比他们好。信心回来了。',
        effect: (s) => { s.res.trust += 10; s.res.stress -= 10; s.addLog('🧘 自我审视后更坚定了'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'ai_winter_panic',
    title: '「AI 泡沫要破了」',
    desc: '一篇刷屏文章：《2024，AI 投资的拐点之年》\n核心观点：\n「99% 的 AI 创业公司将在两年内消亡。」\n你的投资人发来了那个表情：🤔',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.phase !== 'idea' && s.res.hype >= 30,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '发数据证明自己是那 1%',
        result: '投资人安心了。暂时的。',
        effect: (s) => { s.res.ppt += 10; s.res.trust += 5; s.addLog('📊 数据自证，投资人暂安'); }
      },
      {
        text: '发文反驳：《AI 泡沫论者不懂技术》',
        result: '文章火了，但也让你成了靶子。',
        effect: (s) => { s.res.hype += 15; s.res.trust -= 5; s.addLog('🔥 反驳 AI 泡沫论，热度 +15'); }
      },
      {
        text: '默默开始砍成本',
        result: '聪明。活下来才是硬道理。',
        effect: (s) => { s.res.cash += 15; s.res.stress += 5; s.addLog('✂️ 降本增效，现金 +15万'); }
      }
    ],
    autoPilotChoice: 2,
  },

  {
    id: 'employee_side_project',
    title: '员工用公司资源做了个 side project',
    desc: '一个工程师用你的 GPU 和数据，\n做了一个「AI 猫咪表情包生成器」。\n它比你的主产品还火。\n用户在小红书疯传。',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => (s.cards['fullstack'] || 0) >= 2 && s.res.compute >= 50,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '把它变成官方产品线',
        result: '猫咪表情包生成器成了你最赚钱的产品。你感到了荒诞。',
        effect: (s) => { s.res.users += 5000; s.res.cash += 10; s.res.hype += 15; s.addLog('🐱 猫咪表情包成了主营业务！用户 +5000'); }
      },
      {
        text: '让他把项目关掉',
        result: '他关了，但把代码开源了。',
        effect: (s) => { s.res.stress += 10; s.res.trust -= 5; s.addLog('🚫 叫停 side project，团队不满'); }
      }
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'ceo_burnout',
    title: '创始人 burnout 了',
    desc: '你已经连续 4 个月每天工作 16 小时。\n今天早上，你盯着电脑屏幕发了 20 分钟呆。\n你的联合创始人说：「你需要休息。」\n你说：「我没事。」\n你有事。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.stress >= 65 && s.tick >= 300,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '休假一周',
        result: '回来后你发现公司居然运转正常。这让你既安慰又焦虑。',
        effect: (s) => { s.res.stress -= 30; s.res.trust += 5; s.addLog('🏖️ 休假一周，世界没有崩塌'); }
      },
      {
        text: '硬撑，吃点保健品',
        result: '两个月后你在办公室晕倒了。',
        effect: (s) => { s.res.stress += 15; s.res.trust -= 5; s.addLog('💊 硬撑下去，身体拉响警报'); }
      },
      {
        text: '找一个 COO 来分担',
        result: '你终于可以只关注产品了。',
        effect: (s) => { s.res.cash -= 10; s.res.stress -= 25; s.addLog('🤝 招了 COO，压力 -25'); }
      }
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  想法期（idea）专属事件 — 让早期不再无聊
  // ══════════════════════════════

  {
    id: 'idea_coffeeshop',
    title: '在咖啡馆写 BP',
    desc: '你在星巴克占了一个角落，\n打开 Notion 写商业计划书。\n旁边桌的人探头看了一眼你的屏幕：\n「你也在做 AI？我也是！」',
    priority: 8,
    phase: 'idea',
    condition: (s) => s.tick >= 10 && s.tick <= 120,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '交换微信，也许能合作',
        result: '他其实是个自媒体博主，但帮你发了一篇文章。',
        effect: (s) => { s.res.hype += 15; s.addLog('☕ 咖啡馆社交，热度 +15'); }
      },
      {
        text: '低头继续写，假装没听到',
        result: 'BP 写完了，虽然你知道没人会看完。',
        effect: (s) => { s.res.ppt += 10; s.addLog('📝 专注写 BP，PPT可信度 +10'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'idea_hackathon',
    title: '有人邀请你参加 AI Hackathon',
    desc: '「48小时，做个 AI 产品 demo，\n一等奖 5 万块，还有投资人 judge。」\n你的产品连个像样的 demo 都没有。\n但这是一个机会。',
    priority: 6,
    phase: 'idea',
    condition: (s) => s.tick >= 30,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '参加！通宵也要搞出 demo',
        result: '你拿了二等奖，两个投资人加了你微信。',
        effect: (s) => { s.res.hype += 20; s.res.ppt += 15; s.res.stress += 10; s.addLog('🏆 Hackathon 亮相！热度 +20，PPT +15'); }
      },
      {
        text: '算了，时间应该花在正事上',
        result: '你继续打磨产品。后来听说冠军拿了天使轮。',
        effect: (s) => { s.res.compute += 5; s.addLog('🔨 专注开发，算力 +5'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'idea_name_crisis',
    title: '{{company}} 的域名被抢注了',
    desc: '你满怀期待地去注册域名，\n发现 .com 已经被一个域名贩子拿了。\n他要价 5 万。\n你的公司名还没定呢。',
    priority: 5,
    phase: 'idea',
    condition: (s) => s.tick >= 15,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '花钱买下来',
        result: '5 万买了一个域名。你告诉自己这是「品牌投资」。',
        effect: (s) => { s.res.cash -= 5; s.res.ppt += 10; s.addLog('🌐 域名到手！现金 -5万，PPT +10'); }
      },
      {
        text: '换个名字，用 .ai 域名',
        result: '新域名只要 200 块。省下的钱够吃两个月泡面。',
        effect: (s) => { s.res.ppt += 5; s.addLog('🔤 换了域名，省钱了'); }
      },
      {
        text: '先不管域名，用 Notion 页面当官网',
        result: '投资人看到你的"官网"时沉默了三秒。',
        effect: (s) => { s.res.ppt -= 5; s.res.stress -= 3; s.addLog('📄 Notion 当官网，简陋但省心'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'idea_first_user',
    title: '第一个用户注册了！',
    desc: '你的产品刚上线三天，\n后台显示有人注册了。\n你激动地查了一下 IP：\n……是你妈妈。\n\n但第二个用户不是。',
    priority: 8,
    phase: 'idea',
    condition: (s) => s.res.users >= 1 && s.res.users <= 30,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '给第一个真实用户发私信感谢',
        result: '他回复了：「你们的产品还行，但 loading 太慢了」。',
        effect: (s) => { s.res.trust += 10; s.res.users += 5; s.addLog('🙏 第一位用户！信任 +10'); }
      },
      {
        text: '发朋友圈庆祝「产品上线」',
        result: '53 个点赞，7 条「加油」，0 个下载。',
        effect: (s) => { s.res.hype += 10; s.addLog('📱 朋友圈宣传，热度 +10'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'idea_cofounder',
    title: '有人想当你的联合创始人',
    desc: '你的前同事约你吃饭：\n「我也想 all in AI，要不一起干？\n我出技术，你出方向。」\n你不确定他的技术水平，\n但确定他会做饭。',
    priority: 6,
    phase: 'idea',
    condition: (s) => s.tick >= 40,
    oneTime: true,
    tags: ['tech', 'product'],
    choices: [
      {
        text: '欢迎加入！五五分',
        result: '团队从 1 人变 2 人。效率提升了，争吵也增加了。',
        effect: (s) => { s.res.compute += 15; s.res.stress += 5; s.addLog('🤝 联合创始人加入！算力 +15'); }
      },
      {
        text: '可以，但我要 70% 股份',
        result: '他犹豫了一下，接受了。你们开始干活。',
        effect: (s) => { s.res.compute += 10; s.res.ppt += 5; s.addLog('🤝 联创到位，但他有点不开心'); }
      },
      {
        text: '谢谢，但我想先自己试试',
        result: '他去了另一家 AI 创业公司。三个月后他们拿了 pre-A。',
        effect: (s) => { s.res.stress += 5; s.addLog('👋 婉拒联创，一个人继续'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'idea_incubator',
    title: '某孵化器发来入驻邀请',
    desc: '「我们提供免费工位、云计算资源，\n以及每月一次的 Demo Day。\n条件是 5% 股权。」\n\n工位照片看起来还挺酷。',
    priority: 5,
    phase: 'idea',
    condition: (s) => s.tick >= 50 && s.res.ppt >= 10,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '加入孵化器',
        result: '免费算力和工位真香。Demo Day 认识了两个投资人。',
        effect: (s) => { s.res.compute += 20; s.res.hype += 10; s.res.ppt += 10; s.addLog('🏢 入驻孵化器，资源到位！'); }
      },
      {
        text: '5% 太贵了，拒绝',
        result: '你继续在家穿着睡衣写代码。',
        effect: (s) => { s.res.stress -= 3; s.addLog('🏠 继续在家创业'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'idea_pivot_pressure',
    title: '你开始怀疑方向',
    desc: '已经第 60 天了。\n产品没增长，没人关注，没人投资。\n你开始在深夜浏览招聘网站。\n大厂还在招人。\n\n「要不……回去上班？」',
    priority: 7,
    phase: 'idea',
    condition: (s) => s.tick >= 60 && s.res.users < 50 && s.res.cash < 20,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '坚持下去，再给自己三个月',
        result: '你删掉了招聘 App。至少暂时删了。',
        effect: (s) => { s.res.stress += 10; s.res.ppt += 5; s.addLog('💪 坚持创业，压力 +10，但决心更强了'); }
      },
      {
        text: '换个方向 pivot',
        result: '你把产品从 B2C 改成了 B2B。感觉好像对了。',
        effect: (s) => { s.res.ppt += 15; s.res.users = 0; s.addLog('🔄 Pivot！用户清零但方向更清晰'); }
      },
      {
        text: '边打工边创业',
        result: '白天搬砖，晚上写代码。累，但稳。',
        effect: (s) => { s.res.cash += 8; s.res.stress += 15; s.addLog('🌙 白天上班晚上创业，现金 +8万，压力 +15'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'idea_demo_video',
    title: '你拍了一个 Demo 视频',
    desc: '手持 iPhone，屏幕录制，\n背景音乐是从 YouTube 下的免版权 lofi。\n你把视频发到了 Twitter、即刻、小红书。\n然后开始每三分钟刷新一次。',
    priority: 6,
    phase: 'idea',
    condition: (s) => s.tick >= 20 && s.res.compute >= 5,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '在各个社群疯狂转发',
        result: '视频播放量 2 万。有人私信问价格。',
        effect: (s) => { s.res.hype += 25; s.res.users += 20; s.addLog('🎬 Demo 视频火了！热度 +25'); }
      },
      {
        text: '只发了一条，就等着看',
        result: '47 个播放。你删了又重发，还是 47 个。',
        effect: (s) => { s.res.hype += 5; s.addLog('📹 Demo 视频石沉大海'); }
      },
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  连锁事件（某选择触发后续事件）
  // ══════════════════════════════

  {
    id: 'chain_grey_start',
    title: '一个「灰色地带」的商机',
    desc: '有人在群里发消息：\n「帮我做个 AI 换脸的接口，价格好谈。」\n需求不太合规，但钱很多。\n你的账户余额在提醒你。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.cash <= 30 && s.res.compute >= 30,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '接了，先活下来再说',
        result: '两周做完，收了 50 万。但你知道这不是长久之计。',
        effect: (s) => { s.res.cash += 50; s.res.regulatory += 25; s.addLog('💰 灰色订单到手，50万，但风险暗涌'); },
        chainEvent: { eventId: 'chain_grey_reported', delay: 180 },
      },
      {
        text: '拒绝，底线不能丢',
        result: '你回了一句「不好意思」。他去找了别人。',
        effect: (s) => { s.res.trust += 5; s.addLog('🚫 拒绝灰产，底线还在'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'chain_grey_reported',
    title: '灰色订单的后遗症',
    desc: '有人在微博举报了你的 API：\n「某 AI 公司提供深度伪造服务」\n截图里有你的接口文档。\n你的手心出汗了。',
    priority: 10,
    oneTime: true,
    chainOnly: true,
    condition: () => true,
    choices: [
      {
        text: '立刻关闭相关接口，配合调查',
        result: '你下线了那个接口。调查人员做了笔录，暂时没事。',
        effect: (s) => { s.res.regulatory += 15; s.res.stress += 20; s.addLog('🚨 灰产被举报！紧急下线，监管风险 +15'); }
      },
      {
        text: '销毁证据，假装不知道',
        result: '你删了代码和日志。但互联网是有记忆的。',
        effect: (s) => { s.res.regulatory += 35; s.res.stress += 10; s.addLog('🗑️ 试图掩盖，但风险更大了'); },
        chainEvent: { eventId: 'chain_grey_crackdown', delay: 200 },
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'chain_grey_crackdown',
    title: '灰产清算',
    desc: '凌晨 5 点，门铃响了。\n不是外卖。\n\n「我们是网安支队的。配合调查。」',
    priority: 10,
    oneTime: true,
    chainOnly: true,
    condition: () => true,
    choices: [
      {
        text: '全力配合',
        result: '你交出了所有数据。律师说罚款可能在 50-100 万之间。',
        effect: (s) => { s.res.cash -= 80; s.res.regulatory += 30; s.res.stress += 30; s.addLog('👮 被传唤调查，现金 -80万'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'chain_viral_launch',
    title: '一位 KOL 想试用 {{company}} 的产品',
    desc: '一个有 50 万粉丝的 AI 领域 KOL 发来私信：\n「{{company}} 的产品看起来挺有意思的，\n可以给我一个体验账号吗？\n如果好用的话我可以推一下。」',
    priority: 5,
    minPhase: 'seed',
    condition: (s) => s.res.hype >= 25 && s.res.users >= 200,
    oneTime: true,
    tags: ['sales', 'product'],
    choices: [
      {
        text: '当然！给他开最高权限',
        result: '他发了一条视频，播放量 80 万。',
        effect: (s) => { s.res.users += 3000; s.res.hype += 25; s.addLog('🎉 KOL 推荐爆了！用户 +3000'); },
        chainEvent: { eventId: 'chain_viral_crash', delay: 60 },
      },
      {
        text: '给他一个普通账号，不搞特殊',
        result: '他用了两分钟就关了，没发任何内容。',
        effect: (s) => { s.addLog('😐 KOL 试用后沉默了'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'chain_viral_crash',
    title: '流量暴涨后的服务器危机',
    desc: 'KOL 的视频还在传播。\n但 {{company}} 的服务器已经 502 了。\n新用户涌入，但页面打不开。\n推特上有人 @你：\n「{{company}} 的产品是不是挂了？」',
    priority: 10,
    oneTime: true,
    chainOnly: true,
    condition: () => true,
    choices: [
      {
        text: '紧急扩容，砸钱解决',
        result: '半小时后恢复了。但这个月的云账单翻了 3 倍。',
        effect: (s) => { s.res.cash -= 15; s.res.trust += 10; s.addLog('🔧 紧急扩容成功！现金 -15万，信任 +10'); }
      },
      {
        text: '挂维护页面，等热度过去',
        result: '等你修好的时候，用户已经去用竞品了。',
        effect: (s) => { s.res.users -= 1000; s.res.trust -= 15; s.addLog('🚧 维护太久，流失 1000 用户'); }
      },
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  时代背景事件（ambient，按 tick 定时触发）
  // ══════════════════════════════

  {
    id: 'ambient_gpt5',
    title: '⚡ 行业大事件：GPT-5 发布',
    desc: 'OpenAI 发布了 GPT-5。\n性能全面碾压前代。\n整个 AI 行业震动。\n\n你的投资人发来消息：「你们怎么应对？」\n你的竞争对手发了一条：「我们早就在用了。」\n你还没想好怎么回。',
    priority: 10,
    ambient: true,
    triggerAtTick: 200,
    oneTime: true,
    condition: () => true,
    tags: ['tech'],
    choices: [
      {
        text: '第一时间接入 GPT-5 API',
        result: '你的产品瞬间变强了。但差异化呢？',
        effect: (s) => { s.res.compute += 30; s.res.hype += 10; s.addLog('⚡ 接入 GPT-5，算力 +30'); }
      },
      {
        text: '发文分析 GPT-5 的不足',
        result: '文章爆了，但也有人说你是酸葡萄。',
        effect: (s) => { s.res.hype += 20; s.res.ppt += 10; s.addLog('📝 GPT-5 分析文火了，热度 +20'); }
      },
      {
        text: '加速自研模型',
        result: '你给团队画了一张更大的饼。',
        effect: (s) => { s.res.stress += 15; s.res.compute += 15; s.res.data += 10; s.addLog('🔬 自研加速！压力 +15，算力 +15'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'ambient_bubble',
    title: '📰 行业大事件：AI 泡沫论甚嚣尘上',
    desc: '高盛发了一份报告：\n「AI 的投资回报率可能被严重高估。」\n\n所有 AI 概念股暴跌 15%。\n你的投资人开始已读不回。\n朋友圈里有人转发《AI 寒冬要来了？》。',
    priority: 10,
    ambient: true,
    triggerAtTick: 500,
    oneTime: true,
    condition: () => true,
    tags: ['sales'],
    choices: [
      {
        text: '稳住，发一篇「我们为什么不焦虑」',
        result: '文章阅读量不高，但投资人点了个赞。',
        effect: (s) => { s.res.ppt += 10; s.res.trust += 5; s.addLog('📝 淡定回应泡沫论，PPT +10'); }
      },
      {
        text: '趁机降低估值预期，抓紧融资',
        result: '你在窗口关闭前融了一笔，虽然估值打了折。',
        effect: (s) => { s.res.cash += 200; s.res.ppt -= 10; s.addLog('💰 泡沫中融资，现金 +200万，估值降了'); }
      },
      {
        text: '削减开支，准备过冬',
        result: '你裁掉了两个外包，取消了团建。',
        effect: (s) => { s.res.cash += 10; s.res.stress += 10; s.addLog('❄️ 准备过冬，现金 +10万'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'ambient_chip_ban',
    title: '🔒 行业大事件：芯片出口管制升级',
    desc: '新一轮芯片出口管制来了。\nH100 彻底断供。\n国产替代方案性能差一截，价格贵一倍。\n\n你的云厂商发来通知：\n「GPU 资源池将进行调整，请提前规划。」',
    priority: 10,
    ambient: true,
    triggerAtTick: 400,
    oneTime: true,
    condition: () => true,
    tags: ['tech'],
    choices: [
      {
        text: '抢购国产算力',
        result: '性能差了一点，但至少有的用。',
        effect: (s) => { s.res.cash -= 20; s.res.compute -= 10; s.addLog('🇨🇳 转用国产算力，现金 -20万'); }
      },
      {
        text: '优化模型，减少算力依赖',
        result: '团队加班两周，模型小了 40%，效果几乎没变。',
        effect: (s) => { s.res.stress += 15; s.res.data += 10; s.addLog('🗜️ 模型瘦身成功！压力 +15'); }
      },
      {
        text: '转向 Agent/应用层，不碰算力',
        result: '你决定做上层应用，让别人操心底层。',
        effect: (s) => { s.res.ppt += 10; s.res.hype += 5; s.addLog('🔄 战略转型应用层'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'ambient_regulation',
    title: '📜 行业大事件：AI 安全法案通过',
    desc: '全国人大通过了《人工智能安全管理法》。\n要点：备案制度、算法审查、数据合规。\n\n所有 AI 公司都需要在 90 天内完成合规备案。\n你的法务说：「这事不能拖。」',
    priority: 10,
    ambient: true,
    triggerAtTick: 700,
    oneTime: true,
    condition: () => true,
    tags: ['sales'],
    choices: [
      {
        text: '立刻启动合规流程',
        result: '花了三周和一笔律师费，但你是第一批通过的。',
        effect: (s) => { s.res.cash -= 15; s.res.regulatory -= 25; s.res.trust += 15; s.addLog('✅ 第一批合规通过！信任 +15'); }
      },
      {
        text: '先观望，看看同行怎么做',
        result: '90 天后你慌了，找了一家贵的律所加急。',
        effect: (s) => { s.res.cash -= 25; s.res.regulatory += 10; s.addLog('⚠️ 合规拖延，花了更多钱'); }
      },
    ],
    autoPilotChoice: 0,
  },

  // ══════════════════════════════
  //  B 轮 / 后期（late）阶段专属事件
  // ══════════════════════════════

  {
    id: 'late_board_fight',
    title: '董事会内战',
    desc: '你的 B 轮领投方和天使投资人吵起来了。\n一个说「继续烧钱抢市场」，\n另一个说「先盈利再说」。\n\n你坐在中间，两边都在看你。',
    priority: 6,
    minPhase: 'series_b',
    condition: (s) => s.res.cash >= 500 && s.res.stress >= 30,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '站领投方：继续烧钱',
        result: '天使投资人冷笑了一声，然后在董事会投了反对票。',
        effect: (s) => { s.res.cash -= 200; s.res.hype += 15; s.res.stress += 15; s.addLog('🔥 烧钱扩张！现金 -200万，热度 +15'); }
      },
      {
        text: '站天使方：先盈利',
        result: '领投方说「你没有野心」，但季报好看了。',
        effect: (s) => { s.res.cash += 100; s.res.hype -= 10; s.res.trust += 5; s.addLog('📉 收缩战略，现金 +100万，热度 -10'); }
      },
      {
        text: '两边都安抚，保持中立',
        result: '两边都不满意，但至少没人撤资。你多了几根白头发。',
        effect: (s) => { s.res.stress += 20; s.addLog('😰 夹在中间，压力 +20'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'late_talent_war',
    title: '核心员工被竞对挖角',
    desc: '你的首席算法工程师收到了竞对的 offer：\n薪资翻倍，股票加码，还带团队。\n\n他找你谈了一个小时。\n最后他说：「给我一个留下的理由。」',
    priority: 7,
    minPhase: 'series_b',
    condition: (s) => s.res.compute >= 50 && s.tick >= 500,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '加薪 + 升 VP',
        result: '他留了。但其他人也开始谈条件了。',
        effect: (s) => { s.res.cash -= 50; s.res.stress -= 10; s.addLog('💰 留住核心人才，现金 -50万'); }
      },
      {
        text: '「走吧，我不留人」',
        result: '他走了。带走了三个人和两个月的进度。',
        effect: (s) => { s.res.compute -= 30; s.res.stress += 15; s.addLog('👋 核心工程师离职，算力 -30'); }
      },
      {
        text: '给他一个内部创业项目',
        result: '他两眼放光：「我一直想做这个。」',
        effect: (s) => { s.res.cash -= 30; s.res.compute += 10; s.res.trust += 5; s.addLog('🚀 内部孵化项目启动，留住了人才'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'late_ipo_pressure',
    title: '投资人开始催 IPO',
    desc: '「你们什么时候上市？」\n这句话你这个月已经听了八遍。\n\n基金要退出，LP 在催，\n你的 CFO 说「窗口期可能就这半年」。\n\n你还没准备好。',
    priority: 5,
    phase: 'late',
    condition: (s) => s.res.cash >= 2000 && s.res.users >= 500000,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '启动 IPO 流程',
        result: '你签了承销协议。接下来半年你的生活只有路演和审计。',
        effect: (s) => { s.res.stress += 25; s.res.ppt += 15; s.addLog('📈 IPO 流程启动！压力 +25'); }
      },
      {
        text: '「再等等，估值还能更高」',
        result: '投资人叹了口气。三个月后市场变了。',
        effect: (s) => { s.res.stress += 10; s.res.hype -= 5; s.addLog('⏳ 拖延 IPO，投资人不太高兴'); }
      },
      {
        text: '考虑被收购作为退出方式',
        result: '你悄悄和两家大厂接触了。消息还是泄露了。',
        effect: (s) => { s.res.hype += 10; s.res.stress += 10; s.addLog('🏢 收购传闻流出，热度 +10'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'late_data_breach',
    title: '用户数据泄露事件',
    desc: '安全团队凌晨 2 点拉了紧急群：\n「老板，我们被拖库了。」\n\n10 万条用户数据出现在了暗网。\n记者已经在打电话了。',
    priority: 8,
    minPhase: 'series_b',
    condition: (s) => s.res.users >= 50000 && s.res.data >= 50,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '第一时间公开道歉 + 补偿用户',
        result: '舆论还是骂了你三天，但态度赢得了一些谅解。',
        effect: (s) => { s.res.cash -= 100; s.res.trust -= 15; s.res.regulatory += 10; s.res.hype += 5; s.addLog('🔒 数据泄露公开道歉，现金 -100万，信任 -15'); }
      },
      {
        text: '先内部排查，不对外公布',
        result: '两天后记者发了报道。标题是：「AI 公司隐瞒数据泄露」。',
        effect: (s) => { s.res.trust -= 30; s.res.regulatory += 25; s.addLog('🚫 试图隐瞒泄露，信任暴跌 -30'); }
      },
      {
        text: '甩锅给第三方服务商',
        result: '服务商发了声明反驳你。舆论更乱了。',
        effect: (s) => { s.res.trust -= 20; s.res.regulatory += 15; s.res.stress += 10; s.addLog('🤷 甩锅失败，信任 -20'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'late_international',
    title: '海外市场机会',
    desc: '一家东南亚的公司想做你的海外总代理。\n他们说：「你们的产品在印尼会很火。」\n\n你对印尼市场一无所知。\n但他们给了一份很好看的 PPT。',
    priority: 5,
    minPhase: 'series_a',
    condition: (s) => s.res.users >= 10000 && s.res.hype >= 30,
    oneTime: true,
    tags: ['sales', 'returnee'],
    choices: [
      {
        text: '签约，让他们负责东南亚',
        result: '三个月后印尼用户增长了 2 万，但客诉也多了一倍。',
        effect: (s) => { s.res.users += 20000; s.res.trust -= 5; s.res.cash += 50; s.addLog('🌏 东南亚扩张！用户 +2万，信任 -5'); }
      },
      {
        text: '自己组建海外团队',
        result: '你招了三个人，在新加坡租了个小办公室。贵。',
        effect: (s) => { s.res.cash -= 80; s.res.users += 5000; s.res.trust += 5; s.addLog('🏢 新加坡办公室开张，现金 -80万'); }
      },
      {
        text: '先不出海，国内还没打透',
        result: '半年后那家公司签了你的竞对。',
        effect: (s) => { s.res.stress += 5; s.addLog('😐 放弃出海机会'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'late_burn_rate',
    title: '账上的钱只够活 6 个月',
    desc: 'CFO 发来了一封标题全大写的邮件：\n「URGENT: BURN RATE」\n\n按现在的花法，\n账上的钱只够撑 6 个月。\n而你的下一轮融资还没有眉目。',
    priority: 7,
    minPhase: 'series_a',
    condition: (s) => s.res.cash <= 200 && s.res.cash > 50 && s.res.stress >= 30,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '裁员 30%，降低 burn rate',
        result: '最痛苦的一天。你在全员会上说了「战略调整」四个字。',
        effect: (s) => { s.res.cash += 50; s.res.stress += 20; s.res.compute -= 20; s.res.trust -= 10; s.addLog('✂️ 裁员 30%，现金 +50万，但团队伤了'); }
      },
      {
        text: '找老股东做桥接贷款',
        result: '他们同意了，但利息不低，还加了对赌条款。',
        effect: (s) => { s.res.cash += 200; s.res.stress += 15; s.addLog('🌉 桥接贷款到账，现金 +200万，但有对赌'); }
      },
      {
        text: '加速商业化，砍掉不赚钱的业务',
        result: '你关掉了两个「有前景但不赚钱」的产品线。',
        effect: (s) => { s.res.cash += 30; s.res.hype -= 10; s.res.ppt -= 5; s.addLog('🔪 砍掉副线，现金 +30万'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'late_gov_contract',
    title: '政府大单来了',
    desc: '某地方政府要建「AI 智慧城市」。\n采购金额：2000 万。\n\n但要求很多：\n本地化部署、数据不出境、\n通过三级等保、指定国产芯片。\n\n你的销售总监说：「这单能吃一年。」',
    priority: 5,
    minPhase: 'series_a',
    condition: (s) => s.res.ppt >= 50 && s.res.trust >= 40,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '全力拿下这个大单',
        result: '你组了一个 15 人的项目组。半年后交付了，回款还要等。',
        effect: (s) => { s.res.cash += 800; s.res.stress += 20; s.res.regulatory -= 10; s.res.compute -= 15; s.addLog('🏛️ 政府大单签约！现金 +800万，但团队被占满了'); }
      },
      {
        text: '太麻烦了，专注 SaaS',
        result: '你的竞对拿了这个单子，从此多了「政府背书」。',
        effect: (s) => { s.res.stress -= 5; s.addLog('🚫 放弃政府单，继续做 SaaS'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'late_copycat',
    title: '大厂抄你了',
    desc: '某大厂发布了一个新产品。\nUI 长得和你一模一样。\n功能也一模一样。\n连 slogan 都只改了两个字。\n\n你的 PR 团队说：「要不要发声明？」',
    priority: 7,
    minPhase: 'series_a',
    condition: (s) => s.res.users >= 20000 && s.res.hype >= 40,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '公开怒怼，发长文控诉',
        result: '文章阅读量 100 万。一半人支持你，另一半说你碰瓷。',
        effect: (s) => { s.res.hype += 20; s.res.stress += 10; s.addLog('📢 公开控诉大厂抄袭！热度 +20'); }
      },
      {
        text: '不理会，加速迭代拉开差距',
        result: '你在两周内连发了三个大版本。团队快累死了。',
        effect: (s) => { s.res.compute += 15; s.res.users += 5000; s.res.stress += 15; s.addLog('🏃 加速迭代，用户 +5000'); }
      },
      {
        text: '找律师，走法律途径',
        result: '律师说：「能赢，但要打两年。」',
        effect: (s) => { s.res.cash -= 30; s.res.stress += 5; s.addLog('⚖️ 启动法律程序，现金 -30万'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'late_culture_crisis',
    title: '公司文化出了问题',
    desc: '匿名社区上出现了一个帖子：\n「在 {{company}} 工作是什么体验」\n\n高赞回复：\n「996 是福报，007 才是常态」\n「老板画饼技术一流」\n「建议改名 AI 血汗工厂」\n\n你的 HR 总监脸色铁青。',
    priority: 6,
    minPhase: 'series_a',
    condition: (s) => s.res.stress >= 60 && s.res.users >= 5000,
    oneTime: true,
    tags: ['product'],
    choices: [
      {
        text: '全员反思会 + 改善福利',
        result: '你宣布了弹性工作制和心理咨询服务。帖子下面有人更新了：「有救了」。',
        effect: (s) => { s.res.cash -= 30; s.res.stress -= 25; s.res.trust += 10; s.addLog('💆 改善公司文化，压力 -25，信任 +10'); }
      },
      {
        text: '追查发帖人',
        result: '你查到了是一个已离职员工。但帖子已经 10 万阅读了。',
        effect: (s) => { s.res.stress += 10; s.res.trust -= 5; s.addLog('🔍 追查发帖人，但伤害已造成'); }
      },
      {
        text: '发一篇正面 PR 对冲',
        result: '「{{company}} 的企业文化」一文阅读量 3000。没人信。',
        effect: (s) => { s.res.ppt += 5; s.addLog('📝 PR 对冲，效果甚微'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'late_acquisition_offer',
    title: '有人想收购你',
    desc: '某互联网巨头的战投部约你吃了一顿日料。\n\n「我们很看好 {{company}}。\n 聊个数字？」\n\n他给你看了一个数字。\n你的心跳加速了。',
    priority: 5,
    phase: 'late',
    condition: (s) => s.res.users >= 200000 && s.res.cash >= 500,
    oneTime: true,
    tags: ['sales'],
    choices: [
      {
        text: '接受收购',
        result: '你签了协议。财务自由了。但 {{company}} 不再是你的了。',
        effect: (s) => { s.res.cash += 5000; s.res.stress -= 30; s.addLog('🤝 接受收购！现金 +5000万'); }
      },
      {
        text: '「谢谢，但我想独立发展」',
        result: '他说「门随时开着」。你回去的路上想了一路。',
        effect: (s) => { s.res.stress += 10; s.res.ppt += 10; s.addLog('💪 拒绝收购，继续独立'); }
      },
      {
        text: '「出价太低，翻三倍再谈」',
        result: '他笑了笑，说「会转达」。后来没有后来了。',
        effect: (s) => { s.res.stress += 5; s.addLog('💎 要价太高，收购谈崩'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'late_pr_crisis',
    title: 'AI 生成了不当内容',
    desc: '有用户截图发到了微博：\n你的 AI 生成了一段涉政内容。\n\n10 分钟内转发 2000 次。\n\n你的手机响个不停。\n投资人、PR、法务，所有人都在找你。',
    priority: 8,
    minPhase: 'series_a',
    condition: (s) => s.res.users >= 10000 && s.res.regulatory <= 60,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '立刻下线相关功能 + 公开致歉',
        result: '反应速度救了你。舆论 24 小时后平息。',
        effect: (s) => { s.res.regulatory += 15; s.res.trust -= 10; s.res.users -= 1000; s.addLog('🚨 AI 内容事故！紧急下线，信任 -10'); }
      },
      {
        text: '声称是用户恶意 prompt',
        result: '技术圈里有人复现了。你的声明被打脸。',
        effect: (s) => { s.res.regulatory += 25; s.res.trust -= 20; s.addLog('🤥 甩锅用户被打脸，信任 -20'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'late_platform_dependency',
    title: 'OpenAI 涨价了',
    desc: '{{company}} 的产品 70% 的能力依赖 GPT API。\n今天 OpenAI 宣布 API 价格翻倍。\n\n你的毛利率从 40% 直接变成了 5%。\n\n你的 CTO 说：「我早就说要自研了。」',
    priority: 6,
    minPhase: 'seed',
    condition: (s) => s.res.compute >= 30 && s.res.cash >= 100,
    oneTime: true,
    tags: ['tech'],
    choices: [
      {
        text: '启动自研模型计划',
        result: '预计 6 个月，实际 18 个月。但至少开始了。',
        effect: (s) => { s.res.cash -= 200; s.res.compute += 30; s.res.data += 20; s.res.stress += 15; s.addLog('🔬 启动自研模型，现金 -200万'); }
      },
      {
        text: '切换到开源模型',
        result: '效果差了一点，但成本降了 80%。',
        effect: (s) => { s.res.compute += 10; s.res.trust -= 5; s.addLog('🔄 切换开源模型，成本下降'); }
      },
      {
        text: '涨价转嫁给用户',
        result: '30% 的用户取消了订阅。',
        effect: (s) => { s.res.cash += 50; s.res.users = Math.floor(s.res.users * 0.7); s.addLog('💸 涨价了，流失 30% 用户'); }
      },
    ],
    autoPilotChoice: 1,
  },

  // ══════════════════════════════
  //  海归（returnee）专属 / 偏好事件
  // ══════════════════════════════

  // ══════════════════════════════
  //  竞对动态事件
  // ══════════════════════════════

  {
    id: 'competitor_overtake',
    title: '竞对的用户数超过你了',
    desc: '你打开了那个你从不承认在看的竞品分析表格。\n有一行数字让你沉默了：\n他们的用户数已经是你的两倍。\n\n你的投资人还不知道这件事。\n但你知道他们迟早会知道。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => {
      if (!s.competitors) return false;
      return Object.values(s.competitors).some(c => (c.users || 0) > s.res.users && s.res.users > 100);
    },
    oneTime: false,
    cooldown: 300,
    tags: ['product'],
    choices: [
      {
        text: '加大投入，全面加速',
        result: '你给团队定了一个「100 天超越计划」。没人觉得 100 天够。',
        effect: (s) => { s.res.cash -= 30; s.res.users += 1000; s.res.stress += 15; s.addLog('🏃 竞对反超计划启动！用户 +1000，压力 +15'); }
      },
      {
        text: '不比用户数，比留存和口碑',
        result: '你告诉团队「我们不焦虑」。你自己焦虑得要死。',
        effect: (s) => { s.res.trust += 10; s.res.stress += 5; s.addLog('🎯 专注留存，信任 +10'); }
      },
      {
        text: '研究他们的策略，借鉴学习',
        result: '你让产品经理做了一份 50 页的竞品分析。有用的就两页。',
        effect: (s) => { s.res.ppt += 10; s.res.hype += 5; s.addLog('🔍 竞品研究，PPT +10'); }
      },
    ],
    autoPilotChoice: 1,
  },

  {
    id: 'returnee_stanford_connection',
    title: '斯坦福校友找上门',
    desc: '你在 Stanford 的同学发来消息：\n「我在 Google DeepMind 做了三年，\n想回国创业。听说你已经在做了？\n周末能聊聊吗？」\n\n他的 Google Scholar 引用数 3000+。',
    priority: 6,
    phase: 'idea',
    condition: (s) => s.tick >= 30,
    oneTime: true,
    tags: ['returnee', 'tech'],
    choices: [
      {
        text: '拉他入伙做联合创始人',
        result: '你们的组合在投资圈立刻有了热度：「两个 Stanford 回来的」。',
        effect: (s) => { s.res.compute += 25; s.res.ppt += 15; s.res.hype += 10; s.addLog('🎓 Stanford 校友加入！算力 +25，热度 +10'); }
      },
      {
        text: '介绍投资人给他，互相帮忙',
        result: '他拿到了投资，你拿到了他团队的技术支持。',
        effect: (s) => { s.res.compute += 10; s.res.trust += 5; s.addLog('🤝 校友互助，算力 +10'); }
      },
      {
        text: '婉拒，方向不一样',
        result: '半年后他的公司估值 5 亿。你不后悔。真的。',
        effect: (s) => { s.res.stress += 5; s.addLog('👋 婉拒校友，继续独立'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'returnee_visa_talent',
    title: '海外人才签证问题',
    desc: '你想从硅谷招一个 ML 工程师。\n他很强，但他需要工作签证。\n\n你的 HR 说：\n「办签证要 3 个月，\n而且如果他来了又走了，\n我们的签证额度就浪费了。」',
    priority: 4,
    minPhase: 'seed',
    condition: (s) => s.res.cash >= 100,
    oneTime: true,
    tags: ['returnee'],
    choices: [
      {
        text: '帮他办签证，值得投资',
        result: '三个月后他到岗了。团队研发效率提升了一个档次。',
        effect: (s) => { s.res.cash -= 20; s.res.compute += 25; s.res.data += 10; s.addLog('✈️ 海外人才到岗！算力 +25'); }
      },
      {
        text: '让他远程工作',
        result: '时差问题每天折磨你。但他的代码确实好。',
        effect: (s) => { s.res.compute += 15; s.res.stress += 5; s.addLog('🌙 远程协作，时差是个问题'); }
      },
      {
        text: '放弃，在国内找人',
        result: '国内也有好的工程师。只是贵了一点。',
        effect: (s) => { s.res.cash -= 10; s.res.compute += 10; s.addLog('🇨🇳 放弃海外招聘，国内找人'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'returnee_culture_clash',
    title: '中美团队文化冲突',
    desc: '你的硅谷背景让你习惯了扁平化管理。\n但国内团队更习惯「老板说了算」。\n\n今天开会，你说「大家畅所欲言」，\n全场沉默了三分钟。\n\n然后有人说「老板定就行」。',
    priority: 5,
    minPhase: 'seed',
    condition: (s) => s.res.stress >= 20 && s.tick >= 100,
    oneTime: true,
    tags: ['returnee'],
    choices: [
      {
        text: '坚持硅谷式管理，慢慢培养',
        result: '三个月后团队开始适应了。虽然还是你说得多。',
        effect: (s) => { s.res.stress += 10; s.res.trust += 10; s.addLog('🌐 坚持扁平文化，信任 +10'); }
      },
      {
        text: '入乡随俗，该拍板就拍板',
        result: '效率确实高了。但你感觉自己变成了以前讨厌的那种老板。',
        effect: (s) => { s.res.stress -= 5; s.res.compute += 5; s.addLog('🏢 调整管理风格，效率提升'); }
      },
      {
        text: '找一个本土 COO 来管团队',
        result: '你负责方向和对外，她负责执行。配合默契。',
        effect: (s) => { s.res.cash -= 15; s.res.stress -= 10; s.res.trust += 5; s.addLog('🤝 COO 到位，压力 -10'); }
      },
    ],
    autoPilotChoice: 2,
  },

  {
    id: 'returnee_paper_vs_product',
    title: '发论文还是做产品？',
    desc: '团队在一个新算法上取得了突破。\n\n你的研究员想发论文：\n「这个能上 NeurIPS。」\n\n你的产品经理想上线：\n「这个能涨 DAU。」\n\n你两个都想要。',
    priority: 5,
    minPhase: 'seed',
    condition: (s) => s.res.compute >= 40 && s.res.data >= 30,
    oneTime: true,
    tags: ['returnee', 'tech'],
    choices: [
      {
        text: '先发论文，建立学术声望',
        result: '论文被接收了。招聘变得容易了很多。',
        effect: (s) => { s.res.ppt += 15; s.res.hype += 10; s.addLog('📄 NeurIPS 论文接收！PPT +15，热度 +10'); }
      },
      {
        text: '先上产品，论文以后再说',
        result: 'DAU 涨了 30%。但三个月后有人发了类似的论文。',
        effect: (s) => { s.res.users += 3000; s.res.cash += 30; s.addLog('📱 产品优先！用户 +3000'); }
      },
      {
        text: '两个一起做',
        result: '团队加班了两个月。论文被拒了，产品倒是上了。',
        effect: (s) => { s.res.users += 1500; s.res.stress += 15; s.addLog('😵 两线作战，身心俱疲'); }
      },
    ],
    autoPilotChoice: 0,
  },

  {
    id: 'returnee_investor_halo',
    title: '海归光环的两面性',
    desc: '一个知名 VC 约你喝茶。\n开场第一句：\n「你是 Stanford 回来的？那技术应该没问题。」\n\n你知道技术是有问题的。\n但你不打算在这个时候说。',
    priority: 6,
    phase: 'idea',
    condition: (s) => s.res.ppt >= 15 && s.tick >= 20,
    oneTime: true,
    tags: ['returnee', 'sales'],
    choices: [
      {
        text: '利用光环，讲一个好故事',
        result: '他投了。你知道这笔钱有一半是冲着你的背景来的。',
        effect: (s) => { s.res.cash += 80; s.res.ppt += 10; s.res.stress += 5; s.addLog('🎓 海归光环变现！现金 +80万'); }
      },
      {
        text: '诚实说现状，展示真实进展',
        result: '他说「很务实」，但只投了一半。',
        effect: (s) => { s.res.cash += 40; s.res.trust += 10; s.addLog('🤝 诚实融资，信任 +10'); }
      },
    ],
    autoPilotChoice: 0,
  },

];
