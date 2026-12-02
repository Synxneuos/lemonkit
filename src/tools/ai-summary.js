import { h, btn, busy, remark, field, select, download, copyText } from '../lib/ui.js';
import { notesInput } from '../lib/textin.js';
import { aiBar, chat, chunks, liteSummary } from '../lib/ai.js';

export function render(root) {
  const notes = notesInput();
  const ai = aiBar();
  const len = select([{ value: 'short', label: 'Very short (5–7 points)' }, { value: 'medium', label: 'Revision notes (10–15 points)', selected: true }, { value: 'long', label: 'Detailed' }]);
  const langSel = select([
    { value: 'English', label: 'English' },
    { value: 'Spanish (Español)', label: 'Español' },
    { value: 'French (Français)', label: 'Français' },
    { value: 'German (Deutsch)', label: 'Deutsch' },
    { value: 'Portuguese (Português)', label: 'Português' },
    { value: 'Arabic (العربية)', label: 'العربية' },
    { value: 'Chinese (中文)', label: '中文' },
    { value: 'Japanese (日本語)', label: '日本語' },
  ]);
  const outBox = h('div', { class: 'out', hidden: true });
  const text = h('div', { style: { whiteSpace: 'pre-wrap' } });
  outBox.append(text);
  const status = h('div');
  const actions = h('div', { class: 'row-btns' });
  const go = btn('Make short notes', null, 'primary');
  go.onclick = () => busy(go, async () => {
    const src = notes.get();
    if (src.length < 200) throw new Error('Give at least a paragraph or two of notes (200+ characters).');
    outBox.hidden = false; text.textContent = ''; actions.replaceChildren();
    let result;
    if (await ai.ensure()) {
      const n = { short: '5 to 7', medium: '10 to 15', long: '20 to 30' }[len.value];
      const parts = chunks(src, 5500);
      const partials = [];
      for (let i = 0; i < parts.length; i++) {
        text.textContent = parts.length > 1 ? `Reading part ${i + 1} of ${parts.length}…\n\n${partials.join('\n')}` : '';
        partials.push(await chat([
          { role: 'system', content: `You are a helpful study assistant for students. Write exam revision notes in ${langSel.value}. Use short bullet points starting with "• ". Keep key terms, definitions, formulas, dates and numbers exactly as in the notes. Do not add facts that are not in the notes.` },
          { role: 'user', content: `Make ${parts.length > 1 ? 'concise' : n} bullet-point revision notes from these notes:\n\n${parts[i]}` },
        ], { onToken: (t) => { text.textContent = parts.length > 1 ? `${partials.join('\n')}\n${t}` : t; }, max_tokens: 900 }));
      }
      result = partials.join('\n');
      if (parts.length > 1 && len.value !== 'long') {
        result = await chat([
          { role: 'system', content: `You merge revision notes. Output ${n} bullet points starting with "• " in ${langSel.value}. Remove repeats. Do not add new facts.` },
          { role: 'user', content: result },
        ], { onToken: (t) => { text.textContent = t; }, max_tokens: 1000 });
      }
      text.textContent = result;
    } else {
      const count = { short: 6, medium: 12, long: 24 }[len.value];
      result = liteSummary(src, count).map((s) => `• ${s}`).join('\n');
      text.textContent = result || 'Could not find full sentences in these notes.';
    }
    remark(status, 'good', 'Very Good ✓', ai.mode() === 'smart' ? 'Written by the on-device AI. Check it once against your book.' : 'Lite mode picks the most important sentences from your own notes.');
    actions.replaceChildren(btn('Copy', () => copyText(result)), btn('Save .txt', () => download(new Blob([result], { type: 'text/plain' }), 'short_notes.txt')));
  }, status);
  root.append(notes.el, ai.el, h('div', { class: 'grid' }, field('Length', len), field('Language (Smart AI)', langSel)), h('div', { class: 'row-btns' }, go), status, outBox, actions);
}
