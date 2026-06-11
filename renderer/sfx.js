/**
 * sfx.js — Web Audio API 合成音效
 * 无需外部音频文件，纯代码生成 8-bit 风格音效。
 */

let audioContext = null;
let muted = false;

function getCtx() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
}

/** 静音切换 */
export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

// ── 基础工具 ──

function playTone(frequency, duration, type = 'square', volume = 0.12) {
  if (muted) return;
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

function playNotes(notes, interval = 0.08, type = 'square', volume = 0.1) {
  if (muted) return;
  const ctx = getCtx();
  notes.forEach((freq, index) => {
    const startTime = ctx.currentTime + index * interval;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + interval * 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + interval);
  });
}

// ── 游戏音效 ──

/** 放置卡牌 — 短促上升音 */
export function sfxBuyCard() {
  playNotes([440, 587, 784], 0.06, 'square', 0.08);
}

/** 卖出卡牌 — 短促下降音 */
export function sfxSellCard() {
  playNotes([587, 440, 330], 0.06, 'square', 0.08);
}

/** 合成/升级卡牌 — 华丽上升琶音 */
export function sfxUpgrade() {
  playNotes([523, 659, 784, 1047], 0.07, 'triangle', 0.1);
}

/** 事件弹出 — 提示音 */
export function sfxEvent() {
  playNotes([660, 880], 0.1, 'sine', 0.1);
}

/** 事件选择 — 确认音 */
export function sfxChoice() {
  playTone(520, 0.12, 'square', 0.08);
}

/** 业务启动 — 成功音 */
export function sfxLaunch() {
  playNotes([523, 659, 784, 1047, 1319], 0.08, 'triangle', 0.1);
}

/** 成就解锁 — 胜利音 */
export function sfxAchievement() {
  playNotes([784, 988, 1175, 1568], 0.1, 'triangle', 0.12);
}

/** 结局触发 — 低沉长音 */
export function sfxEnding() {
  playTone(220, 0.8, 'sawtooth', 0.1);
}

/** 新解锁 toast — 轻柔提示 */
export function sfxUnlock() {
  playNotes([880, 1100], 0.09, 'sine', 0.07);
}

/** 存档 — 短滴 */
export function sfxSave() {
  playTone(1000, 0.08, 'sine', 0.06);
}
