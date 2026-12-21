/**
 * فحص سريع قبل كل نشر: node check.mjs
 * بيتأكد إن البيانات كاملة، وكل فيديو وبوستر موجودين، والمدة مكتوبة صح، والكابشنات سليمة.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.dirname(new URL(import.meta.url).pathname);
const problems = [];
const notes = [];

const isUrl = (value) => /^https?:\/\//i.test(String(value || ''));

/** بيتأكد إن لينك الفيديو الخارجي بيرد بنجاح (بدل ما نتأكد إن الملف موجود محليًا). */
async function remoteOk(url) {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (head.ok) return true;
    const get = await fetch(url, { method: 'GET', headers: { Range: 'bytes=0-0' } });
    return get.ok || get.status === 206;
  } catch (error) {
    return false;
  }
}


function fail(message) { problems.push(message); }
function ok(message) { notes.push(message); }

const raw = fs.readFileSync(path.join(root, 'data.json'), 'utf8');
let data;
try { data = JSON.parse(raw); } catch (error) { console.error('data.json مش JSON صالح:', error.message); process.exit(1); }

const groups = (data.groups || []).map((group) => group.id);
if (!groups.length) fail('مفيش مجموعات في data.json');
const series = data.series || [];
if (!series.length) fail('مفيش سلاسل في data.json');

const seen = new Set();
const episodes = [];
series.forEach((s) => (s.episodes || []).forEach((e) => episodes.push(e)));

for (const item of episodes) {
  const where = item.id || '(بدون معرّف)';
  ['id', 'title', 'seconds', 'video', 'file', 'caption', 'group'].forEach((key) => {
    if (!item[key]) fail(where + ': ناقص ' + key);
  });
  if (seen.has(item.id)) fail(where + ': معرّف مكرر');
  seen.add(item.id);
  if (item.group && !groups.includes(item.group)) fail(where + ': مجموعة مش موجودة (' + item.group + ')');
  if (typeof item.caption === 'string') {
    if (item.caption.includes('—')) fail(where + ': الكابشن فيه شرطة طويلة');
    const lastLine = item.caption.trim().split('\n').pop().trim();
    if (!lastLine.startsWith('#احمي_نفسك')) fail(where + ': آخر سطر مش سطر الهاشتاجات المعتاد');
  }
  if (item.title && item.title.includes('—')) fail(where + ': العنوان فيه شرطة طويلة');

  const posterPath = path.join(root, item.poster || ('assets/posters/' + (item.file || '').replace(/\.mp4$/i, '.jpg')));
  if (!item.video) { fail(where + ': ناقص video'); continue; }

  if (isUrl(item.video)) {
    if (!(await remoteOk(item.video))) { fail(where + ': لينك الفيديو مش بيرد (' + item.video + ')'); continue; }
    if (!fs.existsSync(posterPath)) fail(where + ': البوستر مش موجود (' + path.basename(posterPath) + ')');
    continue;
  }

  const videoPath = path.join(root, item.video);
  if (!fs.existsSync(videoPath)) { fail(where + ': الفيديو مش موجود (' + item.video + ')'); continue; }
  if (!fs.existsSync(posterPath)) fail(where + ': البوستر مش موجود (' + path.basename(posterPath) + ')');

  try {
    const seconds = Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', videoPath], { encoding: 'utf8' }).trim()));
    if (Number(item.seconds) !== seconds) fail(where + ': المدة في البيانات ' + item.seconds + ' ثانية والفيديو ' + seconds + ' ثانية');
  } catch (error) {
    fail(where + ': مقدرتش أقرأ مدة الفيديو');
  }
}

const mediaDir = path.join(root, 'media');
const mediaFiles = fs.existsSync(mediaDir) ? fs.readdirSync(mediaDir).filter((name) => name.endsWith('.mp4')) : [];
const usedFiles = new Set(episodes.map((item) => item.file));
mediaFiles.forEach((name) => { if (!usedFiles.has(name)) fail('فيديو مش مستخدم في البيانات: ' + name); });

const posterFiles = fs.readdirSync(path.join(root, 'assets/posters')).filter((name) => name.endsWith('.jpg'));
const usedPosters = new Set(episodes.map((item) => path.basename(item.poster || ((item.file || '').replace(/\.mp4$/i, '.jpg')))));
posterFiles.forEach((name) => { if (!usedPosters.has(name)) fail('بوستر مش مستخدم: ' + name); });

if (!problems.length) {
  ok('الحلقات: ' + episodes.length);
  ok('المجموعات: ' + groups.length);
  ok('ملفات الفيديو: ' + mediaFiles.length);
  ok('البوسترات: ' + posterFiles.length);
  ok('حجم data.json: ' + Math.round(Buffer.byteLength(raw) / 1024) + ' كيلو');
}

notes.forEach((line) => console.log('✓ ' + line));
if (problems.length) {
  console.error('\nمشاكل (' + problems.length + '):');
  problems.forEach((line) => console.error('✗ ' + line));
  process.exit(1);
}
console.log('\nكله تمام، جاهز للنشر.');
