import { getUniverse, subscribeUniverse } from './store';
import type { Phase } from './voyage';
import { spoken } from './comms';

// Everything heard aboard is synthesised here; there are no recordings. It exists only once the visitor has asked for sound.
type Rig = { context: AudioContext; master: GainNode; room: GainNode; hum: GainNode; tone: BiquadFilterNode; rush: GainNode; sweep: BiquadFilterNode; oscillators: OscillatorNode[] };
let rig: Rig | null = null, unsubscribe = () => {}, last: Phase = 'idle', lastPlace = '', names: Record<string, string> = {}, saying = 0;
const levels: Record<Phase, { hum: number; tone: number; pitch: number; rush: number; sweep: number }> = {
  idle: { hum: .05, tone: 130, pitch: 41, rush: 0, sweep: 300 }, plot: { hum: .09, tone: 190, pitch: 44, rush: .004, sweep: 340 }, burn: { hum: .2, tone: 420, pitch: 58, rush: .035, sweep: 900 }, jump: { hum: .24, tone: 620, pitch: 74, rush: .09, sweep: 2400 }, cruise: { hum: .15, tone: 330, pitch: 66, rush: .05, sweep: 1300 }, slow: { hum: .13, tone: 260, pitch: 50, rush: .03, sweep: 520 }, approach: { hum: .08, tone: 180, pitch: 44, rush: .008, sweep: 320 }, arrived: { hum: .05, tone: 130, pitch: 41, rush: 0, sweep: 300 },
};
function noise(context: AudioContext) { const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate), d = buffer.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * .04) / 1.02; d[i] = b * 5; } const fade = 4000; for (let i = 0; i < fade; i++) d[i] = d[i] * (i / fade) + d[d.length - fade + i] * (1 - i / fade); const s = context.createBufferSource(); s.buffer = buffer; s.loop = true; s.loopEnd = (d.length - fade) / context.sampleRate; s.start(); return s; }
function build(): Rig {
  const context = new AudioContext(), master = context.createGain(), soft = context.createDynamicsCompressor(), gain = (v: number) => { const g = context.createGain(); g.gain.value = v; return g; }, filter = (type: BiquadFilterType, f: number, q = .7) => { const b = context.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  master.gain.value = 0; master.connect(soft).connect(context.destination); const room = gain(.05), hum = gain(0), rush = gain(0), tone = filter('lowpass', 130), sweep = filter('bandpass', 300, .8), air = noise(context); air.connect(filter('lowpass', 420)).connect(room).connect(master); air.connect(sweep).connect(rush).connect(master);
  const oscillators = ([['sawtooth', 1, .35], ['sawtooth', 1.007, .35], ['sine', .5, .9], ['triangle', 1.5, .16]] as const).map(([type, ratio, level]) => { const o = context.createOscillator(); o.type = type; o.frequency.value = 41 * ratio; o.connect(gain(level)).connect(tone); o.start(); return o; }); tone.connect(hum).connect(master); return { context, master, room, hum, tone, rush, sweep, oscillators };
}
/** A soft instrument tone: a confirmation, never an alarm. */
function chime(notes: number[], at = 0, level = .045, length = .5) { if (!rig) return; const { context, master } = rig; notes.forEach((f, i) => { const o = context.createOscillator(), g = context.createGain(), t = context.currentTime + at + i * .085; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + length); o.connect(g).connect(master); o.start(t); o.stop(t + length + .05); }); }
/** A chord that opens slowly as a world fills the bay. */
function swell(notes: number[]) { if (!rig) return; const { context, master } = rig, f = context.createBiquadFilter(), t = context.currentTime; f.type = 'lowpass'; f.frequency.setValueAtTime(200, t); f.frequency.linearRampToValueAtTime(1100, t + 3.5); f.frequency.linearRampToValueAtTime(220, t + 8); f.connect(master); notes.forEach((n, i) => { const o = context.createOscillator(), g = context.createGain(); o.type = 'triangle'; o.frequency.value = n; o.detune.value = i * 4 - 6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.032, t + 2.6); g.gain.linearRampToValueAtTime(0, t + 8); o.connect(g).connect(f); o.start(t); o.stop(t + 8.2); }); }
/** The passage itself: a deep drop under a rising breath. */
function plunge() { if (!rig) return; const { context, master } = rig, t = context.currentTime, o = context.createOscillator(), g = context.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.28, t + .3); g.gain.exponentialRampToValueAtTime(.0001, t + 2.2); o.connect(g).connect(master); o.start(t); o.stop(t + 2.3); }
function settle(phase: Phase) { if (!rig) return; const { context, hum, tone, rush, sweep, oscillators } = rig, l = levels[phase], t = context.currentTime, slow = phase === 'burn' ? .75 : phase === 'jump' ? .3 : .6; hum.gain.setTargetAtTime(l.hum, t, slow); tone.frequency.setTargetAtTime(l.tone, t, slow); rush.gain.setTargetAtTime(l.rush, t, slow); sweep.frequency.setTargetAtTime(l.sweep, t, slow); [1, 1.007, .5, 1.5].forEach((r, i) => oscillators[i].frequency.setTargetAtTime(l.pitch * r, t, slow * 1.4)); }

const voices = () => 'speechSynthesis' in window ? speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang)) : [];
/** The best English voice this device offers; no named person is imitated. */
const pick = () => { const all = voices(), score = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 8 : 0) + (/google (uk|us)|samantha|serena|ava|zoe|aria|jenny|sonia|libby|karen|daniel/i.test(v.name) ? 4 : 0) + (/en[-_](gb|us)/i.test(v.lang) ? 1 : 0) - (/albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name) ? 20 : 0); return all.sort((a, b) => score(b) - score(a))[0]; };
export function hush() { clearTimeout(saying); if ('speechSynthesis' in window) speechSynthesis.cancel(); rig?.master.gain.setTargetAtTime(.8, rig.context.currentTime, .3); }
function say(text: string) {
  if (!('speechSynthesis' in window)) return; hush(); chime([1180], 0, .018, .16);
  saying = window.setTimeout(() => { if (!getUniverse().sound) return; const u = new SpeechSynthesisUtterance(text), voice = pick(); if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US'; u.rate = .98; u.pitch = .96; u.volume = 1; u.onstart = () => rig?.master.gain.setTargetAtTime(.42, rig.context.currentTime, .12); u.onend = u.onerror = () => rig?.master.gain.setTargetAtTime(.8, rig!.context.currentTime, .4); speechSynthesis.speak(u); }, 130);
}
function follow() {
  const { phase, bound, sound, place, flying } = getUniverse(); if (!sound || !rig) return; const at = JSON.stringify(place);
  if (phase !== last) { last = phase; settle(phase); if (phase === 'plot') chime([660, 990]); if (phase === 'burn') chime([440, 550, 660], 0, .03); if (phase === 'jump') plunge(); if (phase === 'approach') swell([110, 164.8, 220, 277.2, 329.6]); if (phase === 'arrived') chime([880, 1320], 0, .035, .9); if (phase === 'idle') hush(); const line = bound && spoken(phase, names[bound] ?? bound); if (line) say(line); }
  else if (at !== lastPlace && !flying) chime([740], 0, .025, .25); lastPlace = at;
}
/** Called from a click, as browsers require. */
export async function soundOn(all: Record<string, string>) { names = all; rig ??= build(); voices(); await rig.context.resume(); rig.master.gain.setTargetAtTime(.8, rig.context.currentTime, .5); last = 'idle'; lastPlace = JSON.stringify(getUniverse().place); settle(getUniverse().phase); unsubscribe(); unsubscribe = subscribeUniverse(follow); chime([523, 784]); }
export function soundOff() { unsubscribe(); unsubscribe = () => {}; hush(); if (!rig) return; const { context, master } = rig; master.gain.setTargetAtTime(0, context.currentTime, .12); window.setTimeout(() => { if (!getUniverse().sound) void context.suspend(); }, 700); }
/** A hidden tab is a silent tab. */
export function soundPause(hidden: boolean) { if (!rig || !getUniverse().sound) return; if (hidden) { hush(); void rig.context.suspend(); } else void rig.context.resume(); }
