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
    oneTime: true,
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
    title: '脉脉匿名区出现了你们公司',
    desc: '有人在脉脉发了一帖：\n「某 AI 独角兽内幕：无休止 996，期权全是饼」\n话题标签 #AI创业真相。评论区炸了。',
    priority: 2,
    minPhase: 'seed',
    condition: (s) => s.res.stress >= 70,
    oneTime: true,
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
    title: '你的产品有了自己的「ChatGPT 时刻」',
    desc: '一位用户的使用截图被疯转：\n「这个 AI 居然帮我写了一封让前任破防的信」\n一夜之间注册量暴涨。服务器在尖叫。',
    priority: 3,
    minPhase: 'seed',
    condition: (s) => s.res.hype >= 60 && s.res.users >= 3000,
    oneTime: true,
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
];
