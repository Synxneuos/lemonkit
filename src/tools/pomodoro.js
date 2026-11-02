import { h, btn, field, numInput, input, store } from '../lib/ui.js';

let timer = null; // survives page changes so the clock keeps running if you open another tool

export function render(root) {
  const cfg = store.get('pomo', { focus: 25, short: 5, long: 15, every: 4 });
  const focus = numInput({ value: cfg.focus, min: 1, max: 180 }), short = numInput({ value: cfg.short, min: 1, max: 60 });
  const long = numInput({ value: cfg.long, min: 1, max: 90 }), every = numInput({ value: cfg.every, min: 2, max: 10 });
  const subject = input({ placeholder: 'What are you studying? e.g. Maths ch-5', value: store.get('pomoSubject', '') });
  const clock = h('div', { class: 'clock', 'aria-live': 'off' });
  const phaseEl = h('div', { style: { textAlign: 'center', fontFamily: 'var(--hand)', fontSize: '24px', color: 'var(--kraft-deep)' } });
  const logEl = h('div', { class: 'out' });
  if (!timer) timer = { phase: 'focus', left: cfg.focus * 60, running: false, end: 0, done: 0, tick: null };
  const startBtn = btn('Start', null, 'primary');

  const save = () => store.set('pomo', { focus: +focus.value || 25, short: +short.value || 5, long: +long.value || 15, every: +every.value || 4 });
  const durOf = (p) => 60 * (p === 'focus' ? +focus.value || 25 : p === 'short' ? +short.value || 5 : +long.value || 15);
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const label = { focus: 'Focus time — phone away 📵', short: 'Short break — stretch, drink water', long: 'Long break — well done!' };

  const today = () => new Date().toISOString().slice(0, 10);
  const drawLog = () => {
    const log = store.get('pomoLog', {})[today()] || [];
    const total = log.reduce((a, x) => a + x.m, 0);
    const by = log.reduce((m, x) => ((m[x.s || 'Study'] = (m[x.s || 'Study'] || 0) + x.m), m), {});
    logEl.replaceChildren(h('b', {}, `Today: ${Math.floor(total / 60)}h ${total % 60}m focused · ${log.length} session(s)`),
      h('div', { class: 'progress-text' }, Object.entries(by).map(([s, m]) => `${s}: ${m} min`).join(' · ') || 'No sessions yet today.'));
  };
  const beep = () => {
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach((t) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.25, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + 0.3); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.3); });
    } catch { /* no audio */ }
    if ('Notification' in window && Notification.permission === 'granted') new Notification('Lemonkit timer', { body: label[timer.phase] });
  };
  const paint = () => {
    const left = timer.running ? Math.max(0, (timer.end - Date.now()) / 1000) : timer.left;
    clock.textContent = fmt(Math.ceil(left));
    phaseEl.textContent = label[timer.phase];
    startBtn.textContent = timer.running ? 'Pause' : 'Start';
    document.title = timer.running ? `${fmt(Math.ceil(left))} · Lemonkit` : document.title;
  };
  const next = () => {
    if (timer.phase === 'focus') {
      timer.done++;
      const all = store.get('pomoLog', {});
      (all[today()] = all[today()] || []).push({ s: subject.value.trim(), m: Math.round(durOf('focus') / 60) });
      store.set('pomoLog', all);
      timer.phase = timer.done % (+every.value || 4) === 0 ? 'long' : 'short';
    } else timer.phase = 'focus';
    timer.left = durOf(timer.phase);
    timer.end = Date.now() + timer.left * 1000;
    beep();
    if (clock.isConnected) drawLog();
  };
  const loop = () => {
    clearInterval(timer.tick);
    timer.tick = setInterval(() => {
      if (!timer.running) return;
      if (Date.now() >= timer.end) next();
      if (clock.isConnected) paint();
    }, 250);
  };
  startBtn.onclick = () => {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    if (timer.running) { timer.left = Math.max(0, (timer.end - Date.now()) / 1000); timer.running = false; }
    else { timer.end = Date.now() + timer.left * 1000; timer.running = true; loop(); }
    paint();
  };
  const reset = btn('Reset', () => { timer.running = false; timer.phase = 'focus'; timer.left = durOf('focus'); paint(); });
  const skip = btn('Skip', () => { const was = timer.running; next(); timer.running = was; paint(); });
  [focus, short, long, every].forEach((e) => e.addEventListener('input', () => { save(); if (!timer.running) { timer.left = durOf(timer.phase); paint(); } }));
  subject.addEventListener('input', () => store.set('pomoSubject', subject.value));
  if (timer.running) loop();
  paint(); drawLog();
  root.append(field('Subject / chapter', subject), phaseEl, clock, h('div', { class: 'row-btns', style: { justifyContent: 'center' } }, startBtn, reset, skip),
    h('div', { class: 'grid' }, field('Focus (min)', focus), field('Short break', short), field('Long break', long), field('Long break after', every)), logEl);
}
