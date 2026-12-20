/** المنصات اللي بيتبعت عليها، وكل واحدة ليها حالة نشر لوحدها. */

import { ICONS, ar } from './ui.js?v=19';

export const CHANNEL = 'https://t.me/+zGN7PCNAkNo5YzRk';

/** رابط مشاركة على تليجرام: بيفتح تليجرام بالكابشن والقناة جاهزين. */
export function telegramShareUrl(caption) {
  return 'https://t.me/share/url?url=' + encodeURIComponent(CHANNEL) + '&text=' + encodeURIComponent(caption || '');
}

export const PLATFORMS = {
  tiktok: { key: 'tiktok', label: 'تيك توك', action: 'افتح تيك توك', url: 'https://www.tiktok.com/upload', icon: ICONS.tiktok },
  facebook: { key: 'facebook', label: 'فيسبوك', action: 'افتح فيسبوك', url: 'https://www.facebook.com/reels/create/', icon: ICONS.facebook },
  youtube: { key: 'youtube', label: 'يوتيوب', action: 'افتح يوتيوب', url: 'https://www.youtube.com/upload', icon: ICONS.youtube, isVideo: true },
  instagram: { key: 'instagram', label: 'إنستجرام', action: 'افتح إنستجرام', url: 'https://www.instagram.com/create/select/', icon: ICONS.instagram },
  whatsapp: {
    key: 'whatsapp',
    label: 'واتساب',
    action: 'افتح واتساب',
    url: 'https://wa.me/',
    icon: ICONS.whatsapp,
    note: 'الحالة في واتساب بتاخد ٩٠ ثانية في الغالب، والفيديو عندنا ٩١. لو اتقص، ابعته على واتساب عادي أو نزّله الأول. الشيت بيسلّم الفيديو، وانت بتختار «حالتي» من جوّه واتساب.'
  }
};

export const PLATFORM_KEYS = ['tiktok', 'facebook', 'youtube', 'instagram', 'whatsapp'];

/** الأربع منصات اللي لازم الحلقة تنزل عليهم كلهم عشان تتحسب «منشورة» وتنزل تحت. */
export const PUBLISH_KEYS = ['facebook', 'tiktok', 'youtube', 'instagram'];

/** سطر التقدم حسب المنصة المفتوحة. */
export function progressText(key, done, total) {
  const label = key === 'whatsapp' ? 'حالة واتساب' : PLATFORMS[key].label;
  if (total === 0) return 'مفيش حلقات جاهزة للنشر';
  if (done === 0) return 'لسه ما نزّلتش ولا حلقة على ' + label;
  if (done >= total) return 'كل الحلقات نزلت على ' + label;
  return 'نزّلت ' + ar(done) + ' من ' + ar(total) + ' على ' + label;
}

/** تسمية زر النسخ حسب المنصة: يوتيوب بياخد وصف، والباقي كابشن. */
export function copyLabel(key) {
  return key === 'youtube' ? 'نسخ الوصف' : 'نسخ الكابشن';
}
