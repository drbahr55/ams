/**
 * المشاركة: بنجهز الكابشن والفيديو كملف حقيقي، وبعدها بنفتح شيت المشاركة في التليفون.
 * لو المتصفح مش بيدعم مشاركة الملفات، بننزّل الفيديو وبننسخ الكابشن.
 */

import { copy, saveBlob } from './ui.js?v=17';

/** هل الفيديو مستضاف بره الموقع؟ (زي GitHub Releases) */
function isExternal(url) {
  try {
    return new URL(url, location.href).origin !== location.origin;
  } catch (error) {
    return false;
  }
}

/**
 * تنزيل مباشر من رابط خارجي.
 * بنستخدم <a download> بدل fetch، لأن أصول الـRelease مش بتبعت CORS فمقدرناش نعمل Blob.
 */
function saveLink(url, name) {
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = name || '';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch (error) {
    return false;
  }
}

const MAX_CACHE = 3;
/** @type {Map<string, {promise: Promise<File>, file: File|null}>} */
const cache = new Map();

/** الكابشن النهائي: كابشن الحلقة وبعده ملاحظته لو كتب حاجة. */
export function captionFor(item, note) {
  const extra = (note || '').trim();
  return extra ? item.caption + '\n\n' + extra : item.caption;
}

function trimCache() {
  while (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
}

function fetchBlob(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  return fetch(url, { signal: controller.signal, credentials: 'same-origin' })
    .then((response) => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.blob();
    })
    .finally(() => clearTimeout(timer));
}

async function fetchWithRetry(url, tries = 2) {
  try {
    return await fetchBlob(url);
  } catch (error) {
    if (tries > 1) return fetchWithRetry(url, tries - 1);
    throw error;
  }
}

/** الملف لو كان جاهز في الكاش، من غير انتظار. */
export function cachedFile(item) {
  const entry = cache.get(item.id);
  return entry && entry.file ? entry.file : null;
}

/** بيجهز ملف الفيديو في الخلفية قبل ما يدوس مشاركة. */
export function preload(item) {
  if (isExternal(item.video)) return Promise.resolve(null);
  const existing = cache.get(item.id);
  if (existing) return existing.promise;
  trimCache();
  const entry = { file: null, promise: null };
  entry.promise = fetchWithRetry(item.video).then((blob) => {
    const file = new File([blob], item.file || 'video.mp4', { type: 'video/mp4' });
    entry.file = file;
    return file;
  });
  cache.set(item.id, entry);
  entry.promise.catch(() => cache.delete(item.id));
  return entry.promise;
}

function canShareFiles(file) {
  return Boolean(file) && typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}

async function openSheet(item, file, text) {
  try {
    await navigator.share({ files: [file], text, title: item.title });
    return { mode: 'shared' };
  } catch (error) {
    if (error && error.name === 'AbortError') return { mode: 'canceled' };
    saveBlob(file);
    return { mode: 'downloaded' };
  }
}

/**
 * @returns {Promise<{mode:'shared'|'canceled'|'downloaded'|'copied'|'failed', copied:boolean}>}
 */
export async function shareItem(item, note, hooks = {}) {
  const text = captionFor(item, note);
  const copied = await copy(text);
  if (isExternal(item.video)) {
    const saved = saveLink(item.video, item.file);
    return { mode: saved ? 'downloaded' : (copied ? 'copied' : 'failed'), copied };
  }
  const ready = cachedFile(item);

  if (canShareFiles(ready)) {
    const result = await openSheet(item, ready, text);
    return { ...result, copied };
  }

  if (hooks.onPrepare) hooks.onPrepare();
  const file = await preload(item).catch(() => null);
  if (canShareFiles(file)) {
    const result = await openSheet(item, file, text);
    return { ...result, copied };
  }
  if (file) saveBlob(file);
  return { mode: file ? 'downloaded' : (copied ? 'copied' : 'failed'), copied };
}
