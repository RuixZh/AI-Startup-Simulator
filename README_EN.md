# 🧑‍💻 AI Startup Simulator: From Prompt to Pivot

> A low-effort, high-stakes, highly satirical, multi-ending AI startup idle novel game.
> Plays like an idle game, feels like doomscrolling through startup dark humor.

![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white)
![Platform](https://img.shields.io/badge/Platform-macOS-000000?logo=apple)
![License](https://img.shields.io/badge/License-MIT-green)

[中文版 README](./README.md)

---

## 🎮 About the Game

You are an AI founder.

You have a laptop, $15K in the bank, a blank landing page, and a heart full of dreams (or exit strategies).

**Place text cards** to generate resources, **choose business directions** to unlock growth pipelines, **respond to random events** with critical decisions, and ultimately reach one of many endings — fundraising, IPO, open-source godhood, acqui-hire, regulatory crackdown, team mutiny, or the classic cyber-runaway.

Every event reads like a tweet you just scrolled past in startup Twitter.

---

## ✨ Key Features

- **🃏 38 Placeable Cards** — From "Founder" and "Intern" to "GPU Cluster" and "Xiaohongshu Operator", each with satirical flavor text
- **🚀 20 Business Directions** — AI Office SaaS, AI Companion, AI Medical, Grey Zone, Overseas SaaS… each with unique risk/reward profiles
- **💬 40+ Random Events** — Investor grilling, big tech cloning your product, system prompt leak, anonymous workplace exposé…
- **🎭 22 Endings** — IPO bell-ringing, open-source legend, cyber-runaway, AGI emergence, quant blowup, solo digital nomad…
- **📊 9 Resource Types** — Cash, Compute, Users, Hype, PPT Credibility, User Trust, Team Stress, Regulatory Risk, Data Assets
- **🤖 Autopilot Mode** — AFK auto-play with AI-driven decisions
- **💾 Auto-save** — Runs in background when minimized, with offline earnings
- **📌 Desktop Widget** — Always-on-top small window, hustle while you work

---

## 🏗️ Project Structure

```
text-desktop/
├── main.js                 # Electron main process (window, tray, save/load)
├── preload.js              # Preload script (secure bridge)
├── package.json
├── renderer/               # Renderer layer
│   ├── index.html          # Page structure
│   ├── style.css           # Global styles (dark theme)
│   ├── game.js             # Game entry (wires engine ↔ ui)
│   ├── engine.js           # Core game engine (pure state computation)
│   └── ui.js               # DOM rendering layer (pure UI)
└── content/                # 📁 Game content data (independently maintainable)
    ├── config.js            # Global balance values
    ├── cards.js             # All placeable cards
    ├── events.js            # All random events
    ├── combos.js            # Business direction combos
    └── endings.js           # Ending definitions
```

### Architecture

- **Data/Logic Separation** — All game content (cards, events, combos, endings) lives in `content/`, easy to maintain and extend independently
- **Engine/UI Separation** — `engine.js` handles pure state computation with zero DOM access; `ui.js` handles rendering with zero game logic
- **Hidden Until Unlocked** — Locked cards and business directions are completely hidden, revealed only upon unlock to preserve discovery

---

## 🚀 Quick Start

### Requirements

- **Node.js** >= 18
- **macOS** (Electron desktop app)

### Install & Run

```bash
# Clone the project
git clone <repo-url>
cd text-desktop

# Install dependencies
npm install

# Start the game
npm start
```

---

## 🎲 How to Play

### Core Loop

```
Place Cards → Resources Grow → Unlock Business Directions → Random Events Fire → Make Choices → New Phase / Ending
```

### Resource System

| Resource | Description |
|----------|-------------|
| 💰 Cash | Salaries, servers, marketing — hit -30 and you're bankrupt |
| ⚡ Compute | Foundation for training, inference, and demos |
| 👥 Users | Growth metric, key to fundraising and endings |
| 🔥 Hype | Tweets, hot takes, podcast appearances |
| 📊 PPT Credibility | The core fundraising resource |
| 🤝 User Trust | Too low triggers the trust collapse ending |
| 😰 Team Stress | Too high triggers the team walkout ending |
| ⚠️ Regulatory Risk | Too high and regulators shut you down |
| 🗄️ Data Assets | Training data, prerequisite for advanced business lines |

### Startup Phases

**💡 Idea Stage** → **🌱 Seed Round** → **🅰️ Series A** → **🅱️ Series B** → **🚀 Late Stage**

Each phase is unlocked through fundraising events. Different phases unlock different cards, businesses, and events.

### Event System

- Events fire with **random probability**, not in fixed order
- **Cooldown interval** between events prevents spam
- Events are **phase-gated** — early-game events won't appear in late game and vice versa
- Eligible events are selected via **weighted random** (priority-based)

---

## 📝 Adding Content

### Add a Card

Edit `content/cards.js`:

```js
{
  id: 'my_card',           // Unique ID
  name: 'Card Name',
  emoji: '🎯',
  desc: 'Effect description',
  flavor: 'Satirical one-liner',
  cost: { cash: 5 },       // One-time purchase cost
  produces: { users: 3 },  // Per-second output
  upkeep: { stress: 0.5 }, // Per-second drain (optional)
  maxCount: 3,             // Max placements (null = unlimited)
  unlock: (s) => s.res.users >= 100,  // Unlock condition (null = always)
  category: 'people',
}
```

### Add an Event

Edit `content/events.js`:

```js
{
  id: 'my_event',
  title: 'Event Title',
  desc: 'Event description\nSupports line breaks',
  priority: 3,              // Random weight (higher = more likely)
  minPhase: 'seed',         // Earliest phase to trigger (omit = no restriction)
  condition: (s) => s.res.users >= 1000,
  oneTime: true,
  cooldown: 200,            // Cooldown ticks for repeatable events
  choices: [
    {
      text: 'Choice text',
      result: 'Outcome description',
      effect: (s) => { s.res.cash += 10; s.addLog('💰 +$10K'); }
    },
  ],
  autoPilotChoice: 0,
}
```

### Add a Business Direction

Edit `content/combos.js`:

```js
{
  id: 'my_combo',
  name: 'Business Name',
  emoji: '🎯',
  desc: 'Business description',
  flavor: 'Satirical one-liner',
  requires: { fullstack: 1, api_key: 1 },
  cost: { cash: 50, compute: 100 },
  bonus: { cash: 0.5, users: 5 },  // Permanent per-second bonus
  unlockPhase: 'seed',
  exclusive: [],
}
```

### Add an Ending

Edit `content/endings.js`:

```js
{
  id: 'my_ending',
  name: 'Ending Name',
  emoji: '🎯',
  type: 'good',             // 'good' | 'bad' | 'neutral' | 'secret'
  priority: 30,             // Higher = checked first
  condition: (s) => s.res.cash >= 1000 && s.res.users >= 100000,
  story: 'Ending story\nSupports line breaks',
  epilogue: 'One-line epilogue',
}
```

---

## 🎯 Selected Endings

| Type | Ending | Trigger Hint |
|------|--------|--------------|
| 💀 | Bankruptcy | Cash drops to -30 |
| 💀 | Regulatory Shutdown | Regulatory risk hits 100 |
| 💀 | Team Walkout | Team stress hits 100 |
| 💀 | Grey Zone Bust | Grey zone business + high regulatory |
| ✈️ | Angel Round Runaway | Seed stage + cash + high stress |
| 🏢 | Acqui-hired by Big Tech | Series A + high trust + enough users |
| 🌿 | Profitable Indie SaaS | High cash + users + low stress |
| ⭐ | Open Source Legend | Open source model + high users + hype |
| 🔔 | IPO Bell-ringing | Late stage + massive cash and users |
| 🏝️ | Solo Digital Nomad | Cash + users + very low stress + few cards |
| 🌌 | [Hidden] AGI Emergence | Closed model + extreme compute/data/cash |
| 🕳️ | [Hidden] Agent Sentience | Agent platform + extreme compute/data/users |

---

## 📄 License

MIT

---

*"You published a blog post: 'Why We Don't Just Wrap ChatGPT.' Three hours later, someone leaked your system prompt. Hype +50, Trust -30."*
