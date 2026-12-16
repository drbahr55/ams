/**
 * تحميل بيانات الحلقات من data.json، وتجهيز الترقيم والتواريخ.
 * التاريخ بييجي من dateISO بس. مفيش أي حساب تواريخ من startISO أو من ترتيب الحلقة،
 * عشان يوم زي ١٦ ديسمبر مايتنسبش لحلقة غلط.
 */

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function arabicNum(value) {
  return String(value).replace(/[0-9]/g, (digit) => DIGITS[Number(digit)]);
}

function parseISO(iso) {
  const parts = String(iso || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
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
 * بيرتب الحلقات ويرقمها، والتاريخ بيتقرأ من dateISO اللي في البيانات زي ما هو.
 * الحلقة اللي من غير dateISO بتفضل من غير ميعاد بدل ما نخترع لها يوم.
 */
export function normalizeQueue(data) {
  let counter = 0;
  (data.series || []).forEach((series) => {
    (series.episodes || []).forEach((item) => {
      counter += 1;
      item.order = counter;
      item.label = 'حلقة ' + arabicNum(counter);
      const date = item.dateISO ? parseISO(item.dateISO) : null;
      if (date) {
        item.dateISO = toISO(date);
        item.slot = slotText(item.dateISO, item.slotHour);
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
