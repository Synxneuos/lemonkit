import { h, btn, busy, remark, field, numInput, download, store } from '../lib/ui.js';
import { notesInput } from '../lib/textin.js';
import { aiBar, chat, chunks, liteFlashcards, parseJsonArray, shuffle } from '../lib/ai.js';

export function render(root) {
  const notes = notesInput();
  const ai = aiBar();
  const count = numInput({ value: 12, min: 3, max: 40 });
  const status = h('div');
  const practice = h('div', { class: 'cards-wrap' });
  let deck = store.get('deck', []);

  const showDeck = () => {
    if (!deck.length) { practice.replaceChildren(); return; }
    let i = 0, known = 0, again = 0;
    let order = deck.map((_, k) => k);
    const card = h('div', { class: 'flash', tabindex: 0, role: 'button', 'aria-label': 'Flip card' });
    const counter = h('div', { class: 'progress-text' });
    const paint = () => {
      const c = deck[order[i]];
      card.classList.remove('flip');
      card.replaceChildren(h('div', { class: 'flash-in' },
        h('div', { class: 'flash-face' }, h('small', {}, `Card ${i + 1} / ${order.length} · tap to flip`), c.q),
        h('div', { class: 'flash-face back' }, h('small', {}, 'Answer'), c.a)));
      counter.textContent = `Knew: ${known} · Again: ${again}`;
    };
    const next = (knew) => { if (knew) known++; else { again++; order.push(order[i]); } i = Math.min(i + 1, order.length - 1); paint(); };
    card.onclick = () => card.classList.toggle('flip');
    card.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); card.classList.toggle('flip'); } };
    const csv = () => deck.map((c) => `${c.q.replace(/\t|\n/g, ' ')}\t${c.a.replace(/\t|\n/g, ' ')}`).join('\n');
    practice.replaceChildren(h('div', { class: 'subhead' }, `Practice (${deck.length} cards)`), card, counter,
      h('div', { class: 'row-btns' }, btn('✗ Again', () => next(false), 'red'), btn('✓ I knew it', () => next(true), 'primary'),
        btn('Shuffle', () => { order = shuffle(deck.map((_, k) => k)); i = 0; known = again = 0; paint(); }),
        btn('Export for Anki (.txt)', () => download(new Blob([csv()], { type: 'text/plain' }), 'flashcards_anki.txt')),
        btn('Clear deck', () => { deck = []; store.set('deck', deck); showDeck(); }, 'small red')),
      h('div', { class: 'out' }, h('div', { class: 'mono' }, deck.map((c, k) => `${k + 1}. Q: ${c.q}\n   A: ${c.a}`).join('\n'))));
    paint();
  };
  showDeck();

  const go = btn('Make flashcards', null, 'primary');
  go.onclick = () => busy(go, async () => {
    const src = notes.get();
    if (src.length < 150) throw new Error('Add more notes first (150+ characters).');
    const n = Math.max(3, Math.min(40, +count.value || 12));
    let cards = [];
    if (await ai.ensure()) {
      const parts = chunks(src, 5000).slice(0, 4);
      const per = Math.ceil(n / parts.length);
      for (let k = 0; k < parts.length; k++) {
        status.textContent = `AI is writing cards (part ${k + 1} of ${parts.length})…`;
        const reply = await chat([
          { role: 'system', content: 'You create exam flashcards for students. Reply ONLY with a JSON array like [{"q":"question","a":"short answer"}]. Questions must be answerable from the notes. Answers under 25 words. Use the same language as the notes.' },
          { role: 'user', content: `Make ${per} flashcards from these notes:\n\n${parts[k]}` },
        ], { temperature: 0.2, max_tokens: 1200 });
        const arr = parseJsonArray(reply) || [];
        cards.push(...arr.filter((c) => c && c.q && c.a).map((c) => ({ q: String(c.q).trim(), a: String(c.a).trim() })));
      }
      if (!cards.length) cards = liteFlashcards(src, n);
    } else cards = liteFlashcards(src, n);
    cards = cards.slice(0, n);
    if (!cards.length) throw new Error('Could not find enough facts in these notes. Add full sentences (not just headings).');
    deck = cards;
    store.set('deck', deck);
    remark(status, 'good', 'Very Good ✓', `${cards.length} cards ready. Your deck is saved on this device.`);
    showDeck();
  }, status);
  root.append(notes.el, ai.el, field('How many cards', count), h('div', { class: 'row-btns' }, go), status, practice);
}
