/**
 * تحميل بيانات الحلقات من data.json، وتجهيز الترقيم والتواريخ.
 * الترتيب والتواريخ بتتحسب من مكان الحلقة في السلسلة، عشان لو زدنا أو شيلنا حلقة
 * كل اللي بعدها يزحلق لوحده من غير ما نعدّل حاجة بإيدينا.
 */

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FALLBACK_START = '2026-12-08';

export function arabicNum(value) {
  return String(value).replace(/[0-9]/g, (digit) => DIGITS[Number(digit)]);
}

function parseISO(iso) {
  const parts = String(iso || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
}

function addDays(date, days) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function toISO(date) {
  return date.toISOString().slice(0, 10);
}

/** نص الميعاد اللي بيظهر على الكارت: «الثلاثاء ٨ ديسمبر، ٩ بالليل» أو «النهاردة ١٠ بالليل». */
export function slotText(iso, hour) {
  const date = parseISO(iso);
  if (!date) return '';
  const slotHour = hour == null || hour === '' ? 21 : Number(hour);
  const hourLabel = arabicNum(slotHour > 12 ? slotHour - 12 : slotHour) + ' بالليل';
  const now = new Date();
  const sameDay = iso === toISO(now);
  if (sameDay) return 'النهاردة ' + hourLabel;
  return WEEKDAYS[date.getUTCDay()] + ' ' + arabicNum(date.getUTCDate()) + ' ' + MONTHS[date.getUTCMonth()] + '، ' + hourLabel;
}

/**
 * بيحسب لكل حلقة: dateISO و order و label و slot.
 * بداية السلسلة: startISO لو موجودة، وإلا اليوم اللي بعد آخر حلقة في السلسلة اللي قبلها.
 */
export function normalizeQueue(data) {
  let lastDate = null;
  let counter = 0;
  // الأيام اللي ليها dateISO صريح بتتحجز الأول، والحلقات المخططة بتعديها،
  // عشان مايبقاش في يوم فيه حلقتين.
  const taken = new Set();
  (data.series || []).forEach((s) => {
    (s.episodes || []).forEach((item) => {
      const ex = item.dateISO ? parseISO(item.dateISO) : null;
      if (ex) taken.add(toISO(ex));
    });
  });
  (data.series || []).forEach((series) => {
    const step = Number(series.stepDays) > 0 ? Math.round(Number(series.stepDays)) : 1;
    let base = parseISO(series.startISO);
    if (!base) base = lastDate ? addDays(lastDate, 1) : parseISO(FALLBACK_START);
    let cursor = base;

    // التاريخ بيتحسب على الحلقات اللي ليها فيديو فعلي بس، يوم ورا يوم من أول ليلة في السلسلة.
    // الحلقة اللي لسه من غير فيديو مابتحجزش ليلة، فما بتزحلقش اللي بعدها.
    // ولو الحلقة ليها dateISO صريح، الصريح بيكسب.
    (series.episodes || []).forEach((item) => {
      const video = typeof item.video === 'string' ? item.video.trim() : '';
      const hasVideo = video !== '' && video !== '#';
      const explicit = item.dateISO ? parseISO(item.dateISO) : null;
      let date = explicit;
      if (!date && hasVideo) {
        let cand = cursor || base;
        while (taken.has(toISO(cand))) cand = addDays(cand, step);
        date = cand;
        cursor = addDays(cand, step);
        taken.add(toISO(date));
      }
      counter += 1;
      item.order = counter;
      item.label = 'حلقة ' + arabicNum(counter);
      if (date) {
        item.dateISO = toISO(date);
        item.slot = slotText(item.dateISO, item.slotHour);
        if (!lastDate || date > lastDate) lastDate = date;
      } else {
        delete item.dateISO;
        item.slot = '';
      }
      if (Number(item.seconds) > 0) item.length = arabicNum(Math.round(Number(item.seconds))) + ' ثانية';
    });

    (series.extras || []).forEach((item) => {
      counter += 1;
      item.order = counter;
      item.label = 'حلقة ' + arabicNum(counter);
    });
  });
  return data;
}

export async function loadQueue() {
  const response = await fetch('data.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return normalizeQueue(await response.json());
}
