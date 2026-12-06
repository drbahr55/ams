// AMS - full backup export (CSV, one file, Excel friendly)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const URL_ = 'https://dvpfrxljzxqxlrivnsmq.supabase.co', KEY = 'sb_publishable_jFfySUHpXHr7q1Wl6S2ZFg_LX3Dzkip';
const sbx = createClient(URL_, KEY);

const ROLE = { gm: 'المدير العام', ceo: 'مدير عام الشركة', doctors: 'مدير الأطباء', nursing: 'مدير التمريض', maint: 'مدير الصيانة', movement: 'مدير الحركة', nurse: 'ممرض', doctor: 'طبيب', driver: 'سائق' };
const ST = { 'READY': 'جاهزة للتشغيل', 'WARNING': 'تحذير', 'PENDING': 'قيد الاستكمال', 'NOT READY': 'غير جاهزة', 'UNDER MAINTENANCE': 'تحت الصيانة' };
const KIND = { nursing: 'تمريض', medical: 'طبي', maintenance: 'صيانة', movement: 'حركة' };
const SEV = { minor: 'بسيط', major: 'جسيم' };
const FST = { open: 'مفتوح', in_progress: 'جاري الإصلاح', resolved: 'تم الإصلاح' };

const cell = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const line = (arr) => arr.map(cell).join(',');
const section = (title, headers, rows) => ['', '# ' + title, line(headers), ...rows.map(line)].join('\r\n');
const stamp = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
};

export async function buildBackup(me) {
  const q = async (t, ord) => {
    let r = sbx.from(t).select('*');
    if (ord) r = r.order(ord, { ascending: false });
    const { data, error } = await r;
    if (error) throw new Error(t + ': ' + error.message);
    return data || [];
  };
  const [sites, vehicles, profiles, priv, faults, insp, cases] = await Promise.all([
    q('sites'), q('vehicles'), q('profiles'), q('staff_private'), q('faults', 'created_at'), q('inspections', 'created_at'), q('cases', 'created_at'),
  ]);
  const siteName = (id) => (sites.find((s) => s.id === id) || {}).name || '';
  const vName = (id) => (vehicles.find((v) => v.id === id) || {}).name || '';
  const pName = (id) => {
    const p = profiles.find((x) => x.id === id) || {};
    return p.full_name || p.username || '';
  };
  const privOf = (id) => priv.find((p) => p.profile_id === id) || {};
  const made = new Date();
  const name = `ams-backup-${stamp()}.csv`;

  const head = [
    'AMS - Advance Medico | نسخة احتياطية كاملة',
    line(['تاريخ التصدير', made.toLocaleString('ar-EG')]),
    line(['تم التصدير بواسطة', (me.full_name || me.username) + ' (' + (ROLE[me.role] || me.role) + ')']),
    line(['عدد البريمات', sites.length]),
    line(['عدد السيارات', vehicles.length]),
    line(['عدد الموظفين', profiles.length]),
    line(['عدد الأعطال', faults.length]),
    line(['عدد الفحوصات', insp.length]),
    line(['عدد الحالات', cases.length]),
    line(['تحذير', 'الملف ده فيه بيانات مرضى (الرقم القومي ورقم الجوال). احفظه في مكان آمن ومتشاركوش مع حد.']),
  ].join('\r\n');

  const parts = [head];

  parts.push(section('البريمات', ['المعرف', 'الاسم'], sites.map((s) => [s.id, s.name])));

  parts.push(section('السيارات',
    ['المعرف', 'الاسم', 'رقم اللوحة', 'الموديل', 'البريمة', 'الحالة', 'الممرض', 'الطبيب', 'السائق', 'آخر تحديث'],
    vehicles.map((v) => [v.id, v.name, v.plate, v.model, siteName(v.site_id), ST[v.status] || v.status, pName(v.nurse_id), pName(v.doctor_id), pName(v.driver_id), v.updated_at])));

  parts.push(section('الموظفون',
    ['المعرف', 'الاسم', 'الرقم الوظيفي', 'الوظيفة', 'البريمة', 'رقم الهاتف', 'الرقم القومي'],
    profiles.map((p) => [p.id, p.full_name, p.username, ROLE[p.role] || p.role, siteName(p.site_id), privOf(p.id).phone, privOf(p.id).national_id])));

  parts.push(section('الأعطال',
    ['المعرف', 'السيارة', 'البريمة', 'الوصف', 'الخطورة', 'الحالة', 'بلغ', 'تاريخ التسجيل', 'ملاحظة الإصلاح', 'تاريخ الإصلاح'],
    faults.map((f) => { const v = vehicles.find((x) => x.id === f.vehicle_id) || {}; return [f.id, v.name, siteName(v.site_id), f.description, SEV[f.severity] || f.severity, FST[f.status] || f.status, ROLE[f.reporter_role] || f.reporter_role, f.created_at, f.resolution, f.resolved_at]; })));

  parts.push(section('الفحوصات',
    ['المعرف', 'السيارة', 'البريمة', 'نوع الفحص', 'النتيجة', 'عدد الملاحظات', 'ملاحظات', 'الملاحظات المكتوبة', 'تاريخ الفحص'],
    insp.map((i) => { const v = vehicles.find((x) => x.id === i.vehicle_id) || {}; return [i.id, v.name, siteName(v.site_id), KIND[i.kind] || i.kind, ST[i.result] || i.result, i.issues, Array.isArray(i.why) ? i.why.join(' | ') : (i.why || ''), i.notes, i.created_at]; })));

  parts.push(section('الحالات',
    ['المعرف', 'رقم الحالة', 'اسم الحالة', 'الرقم القومي', 'رقم الجوال', 'السن', 'النوع', 'الوصف', 'التشخيص', 'الأدوية المصروفة', 'التقرير النهائي', 'الحالة', 'البريمة', 'السيارة', 'أنشأها', 'تاريخ التسجيل', 'تاريخ الإغلاق'],
    cases.map((c) => [c.id, c.case_no, c.case_name, c.national_id, c.phone, c.age, c.sex === 'male' ? 'ذكر' : c.sex === 'female' ? 'أنثى' : (c.sex || ''), c.description, c.diagnosis, c.meds, c.final_report, c.status === 'closed' ? 'مغلقة' : 'مفتوحة', siteName(c.site_id), vName(c.vehicle_id), pName(c.created_by), c.created_at, c.closed_at])));

  return { csv: parts.join('\r\n'), name, counts: { sites: sites.length, vehicles: vehicles.length, profiles: profiles.length, faults: faults.length, insp: insp.length, cases: cases.length } };
}

export function saveCsv(text, name) {
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
