// AMS - bulk staff import from Excel/CSV
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const URL_ = 'https://dvpfrxljzxqxlrivnsmq.supabase.co', KEY = 'sb_publishable_jFfySUHpXHr7q1Wl6S2ZFg_LX3Dzkip';
const sb = createClient(URL_, KEY);

const ROLE_AR = { nurse: 'ممرض', doctor: 'طبيب', driver: 'سائق' };
const ROLE_HINTS = [
  [['ممرض', 'تمريض', 'nurse', 'nursing'], 'nurse'],
  [['طبيب', 'أطباء', 'دكتور', 'doctor', 'physician', 'medical'], 'doctor'],
  [['سائق', 'سواق', 'driver'], 'driver'],
];
const FIELDS = [
  ['name', 'الاسم', ['اسم', 'الاسم', 'الموظف', 'name', 'full name', 'fullname']],
  ['role', 'الوظيفة', ['وظيفة', 'الوظيفة', 'الدور', 'التخصص', 'role', 'job', 'position', 'title']],
  ['username', 'الرقم الوظيفي', ['رقم وظيفي', 'الرقم الوظيفي', 'كود', 'employee', 'employee no', 'emp no', 'code', 'id']],
  ['phone', 'رقم الهاتف', ['هاتف', 'موبايل', 'جوال', 'تليفون', 'phone', 'mobile', 'tel', 'whatsapp']],
  ['national', 'الرقم القومي', ['قومي', 'الرقم القومي', 'national', 'nid', 'national id']],
  ['rig', 'البريمة', ['بريمة', 'البريمة', 'بريمات', 'البريمات', 'ريج', 'الريج', 'موقع', 'فرع', 'rig', 'site', 'location', 'branch']],
];

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const cell = (v) => { if (v === null || v === undefined) return ''; const s = String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const line = (a) => a.map(cell).join(',');
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',' || c === ';' || c === '\t') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
}

export async function readTable(file) {
  const nm = (file.name || '').toLowerCase();
  if (nm.endsWith('.csv') || nm.endsWith('.txt')) return parseCsv(await file.text());
  const XLSX = await import('https://esm.sh/xlsx@0.18.5');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: false });
  return aoa.filter((r) => r.some((c) => String(c).trim() !== ''));
}

function autoMap(headers) {
  const map = {};
  FIELDS.forEach(([k, , hints]) => {
    const idx = headers.findIndex((h) => hints.some((x) => norm(h) === norm(x)));
    map[k] = idx >= 0 ? idx : headers.findIndex((h) => hints.some((x) => norm(h).includes(norm(x))));
  });
  return map;
}

function roleOf(v) {
  const s = norm(v);
  if (!s) return '';
  for (const [words, r] of ROLE_HINTS) if (words.some((w) => s.includes(norm(w)))) return r;
  return '';
}

function normPhone(v) {
  let s = String(v ?? '').replace(/[^\d+]/g, '');
  if (s.startsWith('+20')) s = '0' + s.slice(3);
  else if (s.startsWith('0020')) s = '0' + s.slice(4);
  else if (s.startsWith('20') && s.length === 12) s = '0' + s.slice(2);
  return s;
}

const nameKey = (s) => norm(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();

function peopleIndex(staff, priv) {
  return (staff || []).map((p) => ({ name: nameKey(p.full_name), role: p.role, phone: norm((priv || {})[p.id] && (priv || {})[p.id].phone || '') }));
}

function validate(rows, headers, map, ctx) {
  const used = new Set((ctx.staff || []).map((p) => norm(p.username)));
  const people = peopleIndex(ctx.staff, ctx.priv);
  const seenPeople = new Set();
  const seen = new Set();
  const items = rows.map((r, i) => {
    const get = (k) => (map[k] >= 0 ? String(r[map[k]] ?? '').trim() : '');
    const it = { row: i + 1, name: get('name'), roleRaw: get('role'), role: roleOf(get('role')), username: get('username').trim(), phone: normPhone(get('phone')), national: String(get('national') || '').replace(/\D/g, ''), rig: get('rig'), errors: [] };
    if (!it.name || it.name.length < 3) it.errors.push('الاسم ناقص أو قصير');
    if (!it.role) it.errors.push('الوظيفة غير واضحة (ممرض / طبيب / سائق)');
    if (it.username) {
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,29}$/.test(it.username)) it.errors.push('الرقم الوظيفي لازم حروف إنجليزية أو أرقام فقط');
      else if (used.has(norm(it.username))) it.errors.push('الرقم الوظيفي مستخدم بالفعل');
      else if (seen.has(norm(it.username))) it.errors.push('الرقم الوظيفي مكرر في نفس الملف');
    }
    if (it.phone && !/^01\d{9}$/.test(it.phone)) it.errors.push('رقم الهاتف غير صحيح (11 رقم يبدأ ب 01)');
    if (it.national && it.national.length !== 14) it.errors.push('الرقم القومي لازم 14 رقم');
    if (it.username) seen.add(norm(it.username));
    it.ok = it.errors.length === 0;
    it.skip = false;
    if (it.ok) {
      const key = nameKey(it.name);
      const hit = people.find((p) => p.name === key && (it.phone ? p.phone === it.phone : p.role === it.role));
      const dupInFile = seenPeople.has(key + '|' + (it.phone || it.role));
      if (hit || dupInFile) { it.skip = true; it.ok = false; it.skipReason = 'موجود بالفعل - هيتخطى'; }
      else seenPeople.add(key + '|' + (it.phone || it.role));
    }
    return it;
  });
  return items;
}

const saveCsv = (text, name) => {
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
};

async function callFn(body) {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'خطأ');
  return j;
}

export async function openImport({ file, sites, staff, priv, modal, toast, onDone }) {
  if (!priv) { const { data: pv } = await sb.from('staff_private').select('*'); priv = {}; (pv || []).forEach((r) => { priv[r.profile_id] = r; }); }
  const rows = await readTable(file);
  if (!rows.length) throw new Error('الملف فاضي');
  const headerRow = rows[0].some((c) => FIELDS.some(([k, , hints]) => hints.some((h) => norm(c).includes(norm(h)))));
  const headers = headerRow ? rows[0].map((c) => String(c ?? '')) : rows[0].map((_, i) => 'عمود ' + (i + 1));
  const dataRows = headerRow ? rows.slice(1) : rows;
  let map = autoMap(headers);
  let items = validate(dataRows, headers, map, { staff, priv });

  const m = modal('<div id="impwrap"></div>');
  const wrap = m.querySelector('#impwrap');
  const sel = (k) => `<select data-map="${k}" style="font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px;min-height:40px;width:100%;max-width:100%;min-width:0"><option value="-1">— بدون —</option>${headers.map((h, i) => `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${esc(h || 'عمود ' + (i + 1))}</option>`).join('')}</select>`;

  const render = () => {
    const add = items.filter((x) => x.ok).length, skip = items.filter((x) => x.skip).length, bad = items.filter((x) => !x.ok && !x.skip).length;
    wrap.innerHTML = `<h3>استيراد الموظفين - ${esc(file.name)}</h3>
      <p class="muted">الملف فيه ${dataRows.length} صف. اختار أي عمود في ملفك يقابل كل خانة، وبعدها راجع القائمة.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px;min-width:0">${FIELDS.map(([k, t]) => `<label style="display:grid;gap:4px;font-size:12.5px;color:#43587a;min-width:0;overflow:hidden">${t}${sel(k)}</label>`).join('')}</div>
      <div class="ams-row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <span class="ams-badge ams-ready">هيتضاف ${add}</span>
        <span class="ams-badge ams-pending">هيتخطى ${skip}</span>
        <span class="ams-badge ${bad ? 'ams-notready' : 'ams-ready'}">فيه مشكلة ${bad}</span>
      </div>
      <div style="max-height:280px;max-width:100%;min-width:0;overflow:auto;border:1px solid #e3ebf7;border-radius:12px">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px">
          <thead><tr style="background:#f4f8ff;position:sticky;top:0"><th style="padding:8px;text-align:right">#</th><th style="padding:8px;text-align:right">الاسم</th><th style="padding:8px;text-align:right">الوظيفة</th><th style="padding:8px;text-align:right">الرقم الوظيفي</th><th style="padding:8px;text-align:right">الهاتف</th><th style="padding:8px;text-align:right">القومي</th><th style="padding:8px;text-align:right">البريمة</th><th style="padding:8px;text-align:right">الحالة</th></tr></thead>
          <tbody>${items.slice(0, 100).map((x) => `<tr style="border-top:1px solid #eef3fa"><td style="padding:7px">${x.row}</td><td style="padding:7px"><b>${esc(x.name)}</b></td><td style="padding:7px">${x.role ? ROLE_AR[x.role] : '<span style="color:#b91c1c">' + esc(x.roleRaw || '—') + '</span>'}</td><td style="padding:7px">${esc(x.username) || '<span class="muted">يتولد تلقائي</span>'}</td><td style="padding:7px">${esc(x.phone)}</td><td style="padding:7px">${esc(x.national)}</td><td style="padding:7px">${esc(x.rig) || '<span class="muted">بدون</span>'}</td><td style="padding:7px">${x.skip ? '⏭ <span style="color:#8a6d1f">' + esc(x.skipReason) + '</span>' : x.ok ? '✅ جاهز' : '<span style="color:#b91c1c">⚠ ' + esc(x.errors.join(' · ')) + '</span>'}</td></tr>`).join('')}</tbody>
        </table>
      </div>
      ${items.length > 100 ? `<p class="muted">بيعرض أول 100 صف بس من ${items.length}.</p>` : ''}
      <div class="ams-row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button class="ams-btn" id="impcreate" ${add ? '' : 'disabled'}>إنشاء ${add} حساب${skip ? ` (تخطي ${skip})` : ''}</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>
      <p class="muted">الصفوف اللي فيها مشكلة مش هتتنشئ. والصفوف اللي موجودة بالفعل هتتخطى من غير ما يتعملها حساب تاني.</p>`;
    wrap.querySelectorAll('[data-map]').forEach((s) => s.onchange = () => { map = { ...map, [s.dataset.map]: Number(s.value) }; items = validate(dataRows, headers, map, { staff, priv }); render(); });
    const btn = wrap.querySelector('#impcreate');
    if (btn) btn.onclick = () => create();
  };

  const create = async () => {
    const valid = items.filter((x) => x.ok);
    const skipped = items.filter((x) => x.skip);
    const btn = wrap.querySelector('#impcreate');
    btn.disabled = true;
    const rigMap = {};
    (sites || []).forEach((s) => { rigMap[norm(s.name)] = s.id; });
    const made = [], failed = [];
    for (let i = 0; i < valid.length; i++) {
      const it = valid[i];
      btn.textContent = `جاري الإنشاء... ${i + 1}/${valid.length}`;
      try {
        let siteId = null;
        if (it.rig) {
          const key = norm(it.rig);
          if (!rigMap[key]) {
            const { data, error } = await sb.from('sites').insert({ name: it.rig }).select('id,name').single();
            if (error) throw new Error('تعذر إنشاء البريمة ' + it.rig + ': ' + error.message);
            rigMap[key] = data.id;
          }
          siteId = rigMap[key];
        }
        const j = await callFn({ action: 'create', role: it.role, full_name: it.name, site_id: siteId, username: it.username || '', phone: it.phone || '', national_id: it.national || '' });
        made.push({ name: it.name, role: it.role, rig: it.rig || '', username: j.username, password: j.password });
      } catch (e) {
        failed.push({ name: it.name, error: e.message });
      }
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const credName = `ams-accounts-${stamp}.csv`;
    const credCsv = ['الاسم,الرقم الوظيفي,كلمة المرور,الوظيفة,البريمة', ...made.map((x) => line([x.name, x.username, x.password, ROLE_AR[x.role] || x.role, x.rig]))].join('\r\n');
    if (made.length) saveCsv(credCsv, credName);
    const failCsv = failed.length ? ['الاسم,السبب', ...failed.map((x) => line([x.name, x.error]))].join('\r\n') : '';
    if (failed.length) saveCsv(failCsv, `ams-accounts-errors-${stamp}.csv`);

    const res = modal(`<h3>نتيجة الاستيراد</h3>
      <p>تم إنشاء <b>${made.length}</b> حساب${skipped.length ? ` وتم تخطي <b>${skipped.length}</b> موجود بالفعل` : ''}${failed.length ? ` وفشل <b>${failed.length}</b>` : ''}.</p>
      <p class="muted">الملف اللي فيه الأرقام الوظيفية وكلمات المرور (${esc(credName)}) اتنزل على جهازك. لو ضاع، تقدر تنزّله تاني من هنا في نفس الجلسة.</p>
      <div class="ams-row" style="gap:8px;flex-wrap:wrap"><button class="ams-btn" id="dlcreds" ${made.length ? '' : 'disabled'}>تنزيل ملف الحسابات</button>${failed.length ? '<button class="ams-btn ghost" id="dlfail">تنزيل الصفوف اللي فشلت</button>' : ''}<button class="ams-btn ghost" data-close="1">تم</button></div>
      <p class="muted" style="margin-top:10px">كلمات المرور مش هتظهر على الشاشة، ومش هتتقدر تشوفها تاني بعد ما تقفل التطبيق.</p>`);
    res.querySelector('#dlcreds').onclick = () => saveCsv(credCsv, credName);
    if (failed.length) res.querySelector('#dlfail').onclick = () => saveCsv(failCsv, `ams-accounts-errors-${stamp}.csv`);
    m.remove();
    if (onDone) await onDone();
  };

  render();
  return true;
}
