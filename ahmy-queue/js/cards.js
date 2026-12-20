/** كارت الحلقة: الفيديو والكابشن وأزرار النشر. */

import { ICONS, el, copy, toast, ar } from './ui.js?v=19';
import { PLATFORMS, PUBLISH_KEYS, copyLabel, telegramShareUrl } from './platforms.js?v=19';
import { shareItem, captionFor } from './share.js?v=18';

/** مسار صورة الغلاف من مسار الفيديو. */
export function posterFor(item) {
  if (item && item.poster) return item.poster;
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

/** مشغّل بسيط جوه الصفحة: بيفتح الفيديو فوق الكروت بدل ما يفتح تاب جديد. */
function openPlayer(item) {
  const overlay = el('div', {
    className: 'player-overlay',
    attrs: { style: 'position:fixed;inset:0;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9999' }
  });
  const video = el('video', {
    attrs: {
      src: item.video, controls: '', playsinline: '', autoplay: '', preload: 'metadata',
      style: 'max-width:100%;max-height:100%;border-radius:12px;background:#000'
    }
  });
  const close = el('button', {
    className: 'player-close',
    attrs: { type: 'button', style: 'position:absolute;top:14px;inset-inline-end:14px;padding:8px 14px;border-radius:999px;border:0;background:#fff;color:#111;font:inherit;cursor:pointer' },
    text: 'إغلاق'
  });
  const shut = () => {
    try { video.pause(); } catch (error) { /* المتصفح ممكن يرفض */ }
    overlay.remove();
  };
  close.addEventListener('click', shut);
  overlay.addEventListener('click', (event) => { if (event.target === overlay) shut(); });
  document.addEventListener('keydown', function onKey(event) {
    if (event.key === 'Escape') { shut(); document.removeEventListener('keydown', onKey); }
  });
  overlay.append(video, close);
  document.body.appendChild(overlay);
  const playing = video.play();
  if (playing && typeof playing.catch === 'function') playing.catch(() => {});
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
  const posted = PUBLISH_KEYS.every((key) => ctx.store.postedOn(key, item.id));
  const card = el('article', { className: 'card', attrs: { 'data-posted': posted ? 'true' : 'false', 'data-id': item.id } });

  const poster = el('a', {
    className: 'poster',
    attrs: { href: item.video, target: '_blank', rel: 'noopener', 'aria-label': 'شوف فيديو ' + item.title }
  }, [
    el('img', { attrs: { src: posterFor(item), alt: '', width: '82', height: '110', loading: 'lazy', decoding: 'async', fetchpriority: 'low' } }),
    el('span', { className: 'poster-play', html: '<span>' + ICONS.play + '</span>' }),
    item.length ? el('span', { className: 'poster-dur', text: shortLength(item.length) }) : null
  ]);
  poster.addEventListener('click', (event) => {
    event.preventDefault();
    openPlayer(item);
  });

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

  const flag = el('p', { className: 'card-flag', attrs: { hidden: !posted } }, [
    el('span', { html: ICONS.check }),
    el('span', { text: 'خلصت على المنصات الأربعة' })
  ]);

  /* ===== علامة كل منصة على الكارت ===== */
  const pubButtons = [];
  const pubsRow = el('div', { className: 'pubs-row' });
  PUBLISH_KEYS.forEach((key) => {
    const info = PLATFORMS[key];
    const button = el('button', {
      className: 'pub',
      attrs: { type: 'button', 'aria-pressed': 'false', 'data-key': key },
      html: info.icon + '<span class="pub-name">' + info.label + '</span>'
    });
    button.addEventListener('click', () => {
      const wasDone = doneEverywhere();
      const on = ctx.store.toggleOn(key, item.id);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      const nowDone = doneEverywhere();
      card.setAttribute('data-posted', nowDone ? 'true' : 'false');
      flag.hidden = !nowDone;
      if (nowDone && !wasDone) {
        toast('خلصت الحلقة، نزلت لقسم «منشور»', 'ok');
        ctx.onPosted({ finished: item.id });
      } else if (!nowDone && wasDone) {
        ctx.onPosted({ finished: null });
      } else {
        ctx.onProgress();
      }
    });
    pubButtons.push(button);
    pubsRow.appendChild(button);
  });

  function doneEverywhere() {
    return PUBLISH_KEYS.every((key) => ctx.store.postedOn(key, item.id));
  }

  /** يزامن علامات المنصات مع الحالة المحفوظة. */
  function syncPubs() {
    pubButtons.forEach((button) => {
      const on = ctx.store.postedOn(button.dataset.key, item.id);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const done = doneEverywhere();
    card.setAttribute('data-posted', done ? 'true' : 'false');
    flag.hidden = !done;
  }

  const body = el('div', { className: 'card-body' }, [
    el('p', { className: 'card-eyebrow', text: item.label || '' }),
    el('h2', { className: 'card-title', text: item.title || '' }),
    item.slot ? el('p', { className: 'card-slot', html: ICONS.clock + '<span>' + item.slot + '</span>' }) : null,
    el('p', { className: 'card-hook', text: hookLine(item.caption) }),
    el('div', { className: 'card-meta' }, [hookToggle])
  ]);

  card.appendChild(flag);
  card.appendChild(el('div', { className: 'card-head' }, [poster, body]));
  card.appendChild(el('div', { className: 'pubs' }, [
    el('p', { className: 'pubs-label', text: 'نزلت على' }),
    pubsRow
  ]));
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
    const wasDone = doneEverywhere();
    if (!ctx.store.postedOn(platform.key, item.id)) ctx.store.toggleOn(platform.key, item.id);
    syncPubs();
    confirmRow.hidden = true;
    const nowDone = doneEverywhere();
    if (nowDone && !wasDone) {
      toast('خلصت الحلقة على المنصات الأربعة', 'ok');
      ctx.onPosted({ finished: item.id });
      return;
    }
    toast('اتعلمت كمرفوعة على ' + platform.label, 'ok', {
      label: 'تراجع',
      onClick: () => {
        ctx.store.toggleOn(platform.key, item.id);
        syncPubs();
        ctx.onProgress();
        toast('شيلنا العلامة');
      }
    });
    ctx.onProgress();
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

  const tgShare = el('a', {
    className: 'btn-sub',
    attrs: {
      href: telegramShareUrl(captionFor(item, ctx.store.note(item.id))),
      target: '_blank',
      rel: 'noopener',
      title: 'يفتح تليجرام بالكابشن والقناة جاهزين للنشر'
    },
    html: ICONS.telegram + 'مشاركة على تليجرام'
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

  const grid = el('div', { className: 'grid2' }, [tgShare, downloadLink, copyButton, openLink]);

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

  syncPubs();
  ctx.watchPreload(card, item);
  return card;
}
