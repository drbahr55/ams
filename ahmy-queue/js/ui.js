/**
 * أدوات الواجهة: بناء العناصر، الأيقونات، النسخ، التوست، الأرقام.
 */

const DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** يحوّل رقم لأرقام عربية. */
export function ar(value) {
  return String(value).replace(/\d/g, (d) => DIGITS[Number(d)]);
}

export const ICONS = {
  shield: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 5.5 6v5.7c0 4 2.7 7.3 6.5 8.6 3.8-1.3 6.5-4.6 6.5-8.6V6L12 3.2Z"/><path d="M12 9.2v5.2M9.4 11.8h5.2"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M9 6.4c0-.8.9-1.3 1.6-.9l7.2 5.6c.6.4.6 1.4 0 1.8l-7.2 5.6c-.7.4-1.6-.1-1.6-.9V6.4Z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l2.9 1.8"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 6.5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.8" y="8.8" width="10.7" height="10.7" rx="2.6"/><path d="M15.2 5.6A2.6 2.6 0 0 0 12.6 3H6.6A2.6 2.6 0 0 0 4 5.6v6a2.6 2.6 0 0 0 2.6 2.6"/></svg>',
  download: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v10.2"/><path d="m7.8 9.8 4.2 4.2 4.2-4.2"/><path d="M4.5 17.2v1.3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.3"/></svg>',
  share: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5V3.8"/><path d="m7.8 8 4.2-4.2L16.2 8"/><path d="M5.5 13.6v5.1a1.8 1.8 0 0 0 1.8 1.8h9.4a1.8 1.8 0 0 0 1.8-1.8v-5.1"/></svg>',
  comment: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 12.2c0 3.9-3.8 7-8.4 7a9.8 9.8 0 0 1-2.7-.4L4.6 20l1.2-3.4a6.6 6.6 0 0 1-2.2-4.4c0-3.9 3.8-7 8.4-7s8.4 3.1 8.4 7Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="5.2" width="16.8" height="15.2" rx="3"/><path d="M8 3.6v3.2M16 3.6v3.2M3.6 10.4h16.8"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3.4v10.9a3.6 3.6 0 1 1-3-3.5"/><path d="M14 5.6c.6 1.9 2.2 3.2 4.2 3.4"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M13.6 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5H17V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.5V13h2.8v8h3.3Z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.4-4.8ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.1" cy="6.9" r="1.05" fill="currentColor" stroke="none"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M21.5 3.2 2.9 10.4c-.9.35-.88 1.35.06 1.62l4.5 1.3 1.7 5.3c.25.78.9.85 1.5.3l2.4-2.3 4.6 3.4c.7.5 1.5.2 1.7-.7l2.8-13.2c.2-1-.5-1.6-1.16-1.3z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 11.6c0 4.2-3.8 7.6-8.4 7.6-1 0-2-.1-2.9-.4L4.6 20.2l1.3-3.5a7.2 7.2 0 0 1-2.3-5.1c0-4.2 3.8-7.6 8.4-7.6s8.4 3.4 8.4 7.6Z"/><path d="M9.4 8.9c.5 2.6 2.2 4.3 4.8 4.8l.9-1.3 1.7.7c-.2 1.2-1.4 1.9-2.6 1.7-2.7-.5-4.8-2.6-5.3-5.3-.2-1.2.5-2.4 1.7-2.6l.7 1.7-1.3.9Z"/></svg>'
};

/**
 * يبني عنصر DOM.
 * @param {string} tag
 * @param {{className?:string, text?:string, html?:string, attrs?:Object, props?:Object, on?:Object}} [opts]
 * @param {Array<Node|string>} [children]
 */
export function el(tag, opts = {}, children = []) {
  const node = document.createElement(tag);
  if (opts.className) node.className = opts.className;
  if (opts.text != null) node.textContent = opts.text;
  if (opts.html != null) node.innerHTML = opts.html;
  Object.entries(opts.attrs || {}).forEach(([key, value]) => {
    if (value === false || value == null) return;
    node.setAttribute(key, value === true ? '' : String(value));
  });
  Object.entries(opts.props || {}).forEach(([key, value]) => { node[key] = value; });
  Object.entries(opts.on || {}).forEach(([key, handler]) => node.addEventListener(key, handler));
  children.forEach((child) => {
    if (child == null) return;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  });
  return node;
}

/** نسخ نص للحافظة، ويرجّع نجاح أو فشل. */
export async function copy(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    /* بنكمل بالطريقة القديمة */
  }
  return legacyCopy(text);
}

function legacyCopy(text) {
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch (error) {
    return false;
  }
}

let toastTimer = 0;
/** رسالة قصيرة تحت الشاشة. */
export function toast(message, kind = 'ok', action = null) {
  const node = document.getElementById('toast');
  if (!node) return;
  node.textContent = message;
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-action';
    button.textContent = action.label;
    button.addEventListener('click', () => {
      node.className = 'toast';
      clearTimeout(toastTimer);
      action.onClick();
    });
    node.appendChild(button);
  }
  node.className = 'toast is-on' + (kind === 'warn' ? ' is-warn' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.className = 'toast'; }, action ? 6000 : 3600);
}

/** تنزيل ملف على الجهاز. */
export function saveBlob(file) {
  try {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  } catch (error) {
    return false;
  }
}

/** يشغّل الدالة لما المتصفح يفضى. */
export function onIdle(callback) {
  if ('requestIdleCallback' in window) requestIdleCallback(callback, { timeout: 2000 });
  else setTimeout(callback, 200);
}

/** ينسّق مدة بالثواني: «باقي ٦ س ٤٠ د». */
export function countdownText(ms) {
  const totalMinutes = Math.max(0, Math.round(ms / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days >= 2) {
    const dayText = days === 2 ? 'يومين' : (days <= 10 ? ar(days) + ' أيام' : ar(days) + ' يوم');
    return hours ? 'باقي ' + dayText + ' و' + ar(hours) + ' س' : 'باقي ' + dayText;
  }
  if (days === 1) return hours ? 'باقي يوم و' + ar(hours) + ' س' : 'باقي يوم';
  if (hours <= 0) return 'باقي ' + ar(minutes) + ' د';
  if (minutes === 0) return 'باقي ' + ar(hours) + ' س';
  return 'باقي ' + ar(hours) + ' س ' + ar(minutes) + ' د';
}
