import { h, btn, busy, remark, field, numInput } from '../lib/ui.js';
import { notesInput } from '../lib/textin.js';
import { aiBar, chat, chunks, liteQuiz, parseJsonArray, shuffle } from '../lib/ai.js';

export function render(root) {
  const notes = notesInput();
  const ai = aiBar();
  const count = numInput({ value: 8, min: 3, max: 25 });
  const status = h('div');
  const quizBox = h('div', { class: 'tool-body' });

  const showQuiz = (qs) => {
    const picks = new Array(qs.length).fill(-1);
    const result = h('div');
    const blocks = qs.map((q, qi) => h('div', { class: 'q' }, h('h4', {}, `${qi + 1}. ${q.q}`),
      q.options.map((o, oi) => h('label', {}, h('input', { type: 'radio', name: `q${qi}`, onchange: () => { picks[qi] = oi; } }), h('span', {}, o))),
      h('div', { class: 'why', hidden: true }, q.why ? `Why: ${q.why}` : '')));
    const check = btn('Check answers', () => {
      let score = 0;
      blocks.forEach((b, qi) => {
        const labels = b.querySelectorAll('label');
        labels.forEach((l, oi) => { l.classList.toggle('right', oi === qs[qi].answer); l.classList.toggle('wrong', oi === picks[qi] && oi !== qs[qi].answer); });
        b.querySelector('.why').hidden = false;
        if (picks[qi] === qs[qi].answer) score++;
      });
      const pct = Math.round((score / qs.length) * 100);
      remark(result, pct >= 60 ? 'good' : 'bad', `${score}/${qs.length}`, pct >= 90 ? 'Excellent! Full marks material.' : pct >= 60 ? 'Good. Revise the red ones once more.' : 'Read the notes again and retry — you will get there.');
    }, 'primary');
    quizBox.replaceChildren(h('div', { class: 'subhead' }, 'Your test'), ...blocks, h('div', { class: 'row-btns' }, check, btn('New order', () => showQuiz(shuffle(qs)))), result);
  };

  const go = btn('Make quiz', null, 'primary');
  go.onclick = () => busy(go, async () => {
    const src = notes.get();
    if (src.length < 200) throw new Error('Add more notes first (200+ characters).');
    const n = Math.max(3, Math.min(25, +count.value || 8));
    let qs = [];
    if (await ai.ensure()) {
      const parts = chunks(src, 5000).slice(0, 4);
      const per = Math.ceil(n / parts.length);
      for (let k = 0; k < parts.length; k++) {
        status.textContent = `AI is setting the paper (part ${k + 1} of ${parts.length})…`;
        const reply = await chat([
          { role: 'system', content: 'You set multiple-choice exam questions for students. Reply ONLY with a JSON array like [{"q":"question","options":["A","B","C","D"],"answer":0,"why":"one-line reason"}]. Exactly 4 options, one correct, "answer" is the index (0-3) of the correct option. Questions must be answerable from the notes. Use the same language as the notes.' },
          { role: 'user', content: `Make ${per} MCQs from these notes:\n\n${parts[k]}` },
        ], { temperature: 0.2, max_tokens: 1500 });
        for (const q of parseJsonArray(reply) || []) {
          if (!q?.q || !Array.isArray(q.options) || q.options.length < 2) continue;
          const ans = Number.isInteger(q.answer) ? q.answer : q.options.indexOf(q.answer);
          if (ans < 0 || ans >= q.options.length) continue;
          const correct = String(q.options[ans]);
          const options = shuffle(q.options.map(String));
          qs.push({ q: String(q.q), options, answer: options.indexOf(correct), why: q.why ? String(q.why) : '' });
        }
      }
      if (!qs.length) qs = liteQuiz(src, n);
    } else qs = liteQuiz(src, n);
    qs = qs.slice(0, n);
    if (!qs.length) throw new Error('Not enough facts to make questions. Add longer notes with full sentences.');
    remark(status, 'good', 'Ready ✓', `${qs.length} questions. Pick answers, then press "Check answers".`);
    showQuiz(qs);
  }, status);
  root.append(notes.el, ai.el, field('Number of questions', count), h('div', { class: 'row-btns' }, go), status, quizBox);
}
