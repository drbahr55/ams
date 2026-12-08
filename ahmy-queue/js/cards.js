/** كارت الحلقة: الفيديو والكابشن وأزرار النشر. */

import { ICONS, el, copy, toast, ar } from './ui.js';
import { PLATFORMS, copyLabel } from './platforms.js';
import { shareItem, captionFor } from './share.js';

/** مسار صورة الغلاف من مسار الفيديو. */
export function posterFor(item) {
  const name = (item.video || '').split('/').pop().replace(/\.mp4$/i, '');
  return 'assets/posters/' + name + '.jpg';
}

function shortLength(value) {
  return String(value || '').replace('ثانية', 'ث').replace('ثانيه', 'ث').trim();
}

function hookLine(caption) {
  const first = String(caption || '').split('\n').find((line) => line.trim().length > 0) || '';
  return first.trim();
}

function flashButton(button, html, ms = 2200) {
  if (!button.dataset.label) button.dataset.label = button.innerHTML;
  button.innerHTML = html;
  clearTimeout(Number(button.dataset.timer || 0));
  button.dataset.timer = String(setTimeout(() => { button.innerHTML = button.dataset.label; }, ms));
}

/**
 * @param {object} item
 * @param {{store: object, onPosted: Function, watchPreload: Function}} ctx
 */
export function buildCard(item, ctx) {
  const platform = PLATFORMS[ctx.store.platform];
  const posted = ctx.store.isPosted(item.id);
  const card = el('article', { className: 'card', attrs: { 'data-posted': posted ? 'true' : 'false', 'data-id': item.id } });

  const poster = el('a', {
    className: 'poster',
    attrs: { href: item.video, target: '_blank', rel: 'noopener', 'aria-label': 'شوف فيديو ' + item.title }
  }, [
    el('img', { attrs: { src: posterFor(item), alt: '', width: '82', height: '110', loading: 'lazy', decoding: 'async', fetchpriority: 'low' } }),
    el('span', { className: 'poster-play', html: '<span>' + ICONS.play + '</span>' }),
    item.length ? el('span', { className: 'poster-dur', text: shortLength(item.length) }) : null
  ]);

  const captionPanel = el('div', { className: 'caption', attrs: { id: 'cap-' + item.id, hidden: true }, text: item.caption || '' });

  const hookToggle = el('button', {
    className: 'hook-toggle',
    attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'cap-' + item.id },
    html: 'الكابشن كامل' + ICONS.chevron
  });
  hookToggle.addEventListener('click', () => {
    const open = captionPanel.hidden;
    captionPanel.hidden = !open;
    hookToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  const chip = el('button', {
    className: 'chip',
    attrs: { type: 'button', 'aria-pressed': posted ? 'true' : 'false' },
    html: (posted ? ICONS.check : '') + (posted ? 'تم النشر' : 'جديد')
  });
  chip.addEventListener('click', () => {
    const next = ctx.store.togglePosted(item.id);
    card.setAttribute('data-posted', next ? 'true' : 'false');
    chip.setAttribute('aria-pressed', next ? 'true' : 'false');
    chip.innerHTML = next ? ICONS.check + 'تم النشر' : 'جديد';
    flag.hidden = !next;
    ctx.onPosted();
  });

  const flag = el('p', { className: 'card-flag', attrs: { hidden: !posted } }, [
    el('span', { html: ICONS.check }),
    el('span', { text: 'اترفعت على ' + platform.label })
  ]);

  const body = el('div', { className: 'card-body' }, [
    el('p', { className: 'card-eyebrow', text: item.label || '' }),
    el('h2', { className: 'card-title', text: item.title || '' }),
    item.slot ? el('p', { className: 'card-slot', html: ICONS.clock + '<span>' + item.slot + '</span>' }) : null,
    el('p', { className: 'card-hook', text: hookLine(item.caption) }),
    el('div', { className: 'card-meta' }, [chip, hookToggle])
  ]);

  card.appendChild(flag);
  card.appendChild(el('div', { className: 'card-head' }, [poster, body]));
  card.appendChild(captionPanel);

  if (platform.isVideo) {
    const titleCopy = el('button', { className: 'btn-sub', attrs: { type: 'button' }, html: ICONS.copy + 'نسخ العنوان' });
    titleCopy.addEventListener('click', async () => {
      const ok = await copy(item.title);
      if (ok) flashButton(titleCopy, ICONS.check + 'اتنسخ');
      else toast('مش قادر أنسخ العنوان', 'warn');
    });
    card.appendChild(el('div', { className: 'yt' }, [
      el('div', { className: 'yt-body' }, [
        el('p', { className: 'yt-label', text: 'عنوان الفيديو' }),
        el('p', { className: 'yt-value', text: item.title || '' })
      ]),
      titleCopy
    ]));
  }

  const confirmText = el('p', { className: 'confirm-text', text: 'نشرتها على ' + platform.label + '؟' });
  const confirmYes = el('button', { className: 'btn-mini is-yes', attrs: { type: 'button' }, text: 'أيوه، علّمها' });
  const confirmNo = el('button', { className: 'btn-mini', attrs: { type: 'button' }, text: 'لسه' });
  const confirmRow = el('div', { className: 'confirm', attrs: { hidden: true } }, [
    confirmText, el('div', { className: 'confirm-actions' }, [confirmYes, confirmNo])
  ]);
  confirmYes.addEventListener('click', () => {
    if (!ctx.store.isPosted(item.id)) {
      ctx.store.togglePosted(item.id);
      card.setAttribute('data-posted', 'true');
      chip.setAttribute('aria-pressed', 'true');
      chip.innerHTML = ICONS.check + 'تم النشر';
      flag.hidden = false;
      ctx.onPosted();
    }
    confirmRow.hidden = true;
    toast('اتعلمت كمرفوعة على ' + platform.label, 'ok', {
      label: 'تراجع',
      onClick: () => {
        if (ctx.store.isPosted(item.id)) {
          ctx.store.togglePosted(item.id);
          card.setAttribute('data-posted', 'false');
          chip.setAttribute('aria-pressed', 'false');
          chip.innerHTML = 'جديد';
          flag.hidden = true;
          ctx.onPosted();
        }
        toast('شيلنا العلامة');
      }
    });
  });
  confirmNo.addEventListener('click', () => { confirmRow.hidden = true; });

  const shareButton = el('button', {
    className: 'btn btn-primary',
    attrs: { type: 'button' },
    html: ICONS.share + 'مشاركة الفيديو'
  });
  shareButton.addEventListener('click', async () => {
    if (shareButton.disabled) return;
    shareButton.disabled = true;
    const label = shareButton.innerHTML;
    shareButton.innerHTML = '<span class="spinner" aria-hidden="true"></span>بنجهّز الفيديو';
    const result = await shareItem(item, ctx.store.note(item.id), {
      onPrepare: () => { shareButton.innerHTML = '<span class="spinner" aria-hidden="true"></span>بنجهّز الفيديو'; }
    });
    shareButton.disabled = false;
    shareButton.innerHTML = label;

    if (result.mode === 'shared') {
      toast('الشيت اتفتح، والكابشن متنسخ. الصقه وضيف سطرك.');
      if (!ctx.store.isPosted(item.id)) confirmRow.hidden = false;
    } else if (result.mode === 'downloaded') {
      toast('مشاركة الملفات مش متاحة هنا، نزّلنا الفيديو والكابشن متنسخ.', 'warn');
      if (!ctx.store.isPosted(item.id)) confirmRow.hidden = false;
    }
    else if (result.mode === 'copied') toast('الكابشن اتنسخ. نزّل الفيديو من الزرار تحت.', 'warn');
    else if (result.mode === 'failed') toast('مش قادر أنسخ ولا أبعت. جرّب زرار «نسخ الكابشن» تحت.', 'warn');
  });

  const downloadLink = el('a', {
    className: 'btn-sub',
    attrs: { href: item.video, download: item.file || '', target: '_blank', rel: 'noopener' },
    html: ICONS.download + 'تحميل الفيديو'
  });

  const copyButton = el('button', {
    className: 'btn-sub',
    attrs: { type: 'button' },
    html: ICONS.copy + copyLabel(platform.key)
  });
  copyButton.addEventListener('click', async () => {
    const ok = await copy(captionFor(item, ctx.store.note(item.id)));
    if (ok) flashButton(copyButton, ICONS.check + 'تم النسخ');
    else toast('مش قادر أنسخ، جرّب تاني', 'warn');
  });

  const openLink = el('a', {
    className: 'btn-sub',
    attrs: { href: platform.url, target: '_blank', rel: 'noopener' },
    html: platform.icon + platform.action
  });

  const grid = el('div', { className: 'grid2' }, [downloadLink, copyButton, openLink]);

  if (item.firstComment) {
    const commentButton = el('button', {
      className: 'btn-sub',
      attrs: { type: 'button' },
      html: ICONS.comment + 'أول تعليق'
    });
    commentButton.addEventListener('click', async () => {
      const ok = await copy(item.firstComment);
      if (ok) flashButton(commentButton, ICONS.check + 'اتنسخ');
      else toast('مش قادر أنسخ التعليق', 'warn');
    });
    grid.appendChild(commentButton);
  }

  const noteInput = el('textarea', {
    className: 'note-input',
    attrs: { rows: 2, dir: 'rtl', placeholder: 'سطر من عندك، هيتضاف آخر الكابشن', 'aria-label': 'ملاحظتك على الحلقة' },
    props: { value: ctx.store.note(item.id) }
  });
  const noteState = el('span', { className: 'note-state', text: 'اتحفظ' });
  const noteField = el('div', { className: 'note-field', attrs: { hidden: !ctx.store.note(item.id) } }, [
    noteInput,
    el('div', { className: 'note-foot' }, [
      el('span', { text: 'سطرك بيتضاف آخر الكابشن قبل المشاركة' }),
      noteState
    ])
  ]);
  const noteToggle = el('button', {
    className: 'note-toggle',
    attrs: { type: 'button', 'aria-expanded': ctx.store.note(item.id) ? 'true' : 'false' },
    html: ICONS.plus + 'ضيف سطر للكابشن'
  });
  noteToggle.addEventListener('click', () => {
    const open = noteField.hidden;
    noteField.hidden = !open;
    noteToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) noteInput.focus();
  });
  let noteTimer = 0;
  noteInput.addEventListener('input', () => {
    ctx.store.setNote(item.id, noteInput.value);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      noteState.classList.add('is-on');
      setTimeout(() => noteState.classList.remove('is-on'), 1400);
    }, 400);
  });

  if (platform.note) {
    card.appendChild(el('p', { className: 'plat-note', text: platform.note }));
  }

  card.appendChild(el('div', { className: 'actions' }, [
    shareButton,
    confirmRow,
    el('p', { className: 'btn-note', text: 'بيفتح شيت المشاركة في تليفونك، الفيديو رايح معاه، والكابشن متنسخ قبله.' }),
    grid,
    el('div', { className: 'note' }, [noteToggle, noteField])
  ]));

  ctx.watchPreload(card, item);
  return card;
}
