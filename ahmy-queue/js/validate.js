/** فحص بيانات الحلقات قبل الرسم، عشان أي حلقة ناقصة تبان في الكونسول بدل ما الصفحة تكسر. */

const REQUIRED = ['id', 'title', 'video', 'caption', 'file'];

/**
 * @returns {{ok: object[], broken: Array<{item: object, missing: string[]}>}}
 */
export function validateQueue(data) {
  const items = [];
  (data.series || []).forEach((series) => {
    items.push(...(series.episodes || []), ...(series.extras || []));
  });
  const ok = [];
  const broken = [];
  items.forEach((item) => {
    const missing = REQUIRED.filter((key) => !item[key]);
    if (missing.length) broken.push({ item, missing });
    else ok.push(item);
  });
  if (broken.length) {
    console.warn('[queue] حلقات ناقصة البيانات:', broken.map((b) => b.item.id + ' → ' + b.missing.join(', ')));
  }
  return { ok, broken };
}
