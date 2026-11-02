import { h, btn, busy, input } from '../lib/ui.js';
import { notesInput } from '../lib/textin.js';
import { aiBar, chat, chunks, liteAnswer } from '../lib/ai.js';

export function render(root) {
  const notes = notesInput({ rows: 7 });
  const ai = aiBar();
  const log = h('div', { class: 'chat', 'aria-live': 'polite' });
  const q = input({ placeholder: 'Ask a doubt, e.g. "What is the difference between mitosis and meiosis?"' });
  const history = [];
  const say = (who, text) => { const b = h('div', { class: `bubble ${who}` }, text); log.append(b); log.scrollTop = log.scrollHeight; return b; };
  const ask = btn('Ask', null, 'primary');
  const run = () => busy(ask, async () => {
    const question = q.value.trim();
    const src = notes.get();
    if (!question) return;
    if (src.length < 80) throw new Error('First give your notes above — answers come only from them.');
    say('me', question);
    q.value = '';
    if (await ai.ensure()) {
      // pick the most relevant parts of the notes so they fit the small model's memory
      const parts = chunks(src, 2200);
      const ranked = parts.map((p) => ({ p, s: liteAnswer(p, question, 5).length })).sort((a, b) => b.s - a.s).slice(0, 2).map((x) => x.p);
      const bubble = say('ai', '…');
      const reply = await chat([
        { role: 'system', content: `You are a patient tutor. Answer ONLY using the student's notes below. If the notes do not contain the answer, say "Your notes don't cover this." Keep it simple and short. Reply in the language of the question.\n\nNOTES:\n${ranked.join('\n\n')}` },
        ...history.slice(-4),
        { role: 'user', content: question },
      ], { onToken: (t) => { bubble.textContent = t; log.scrollTop = log.scrollHeight; }, max_tokens: 600 });
      history.push({ role: 'user', content: question }, { role: 'assistant', content: reply });
    } else {
      const hits = liteAnswer(src, question, 3);
      say('ai', hits.length ? `From your notes:\n\n${hits.map((s) => `• ${s}`).join('\n')}` : "Your notes don't seem to mention this. Try other words, or switch to Smart AI.");
    }
  });
  ask.onclick = run;
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  root.append(notes.el, ai.el, h('div', { class: 'out' }, log, h('div', { class: 'row-btns', style: { marginTop: '10px' } }, h('div', { style: { flex: 1, minWidth: '220px' }, class: 'field' }, q), ask)));
}
