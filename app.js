import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildBackup, saveCsv } from './export-mod.js?v=2';
import { openImport } from './import-mod.js?v=2';
const URL_ = 'https://dvpfrxljzxqxlrivnsmq.supabase.co', KEY = 'sb_publishable_jFfySUHpXHr7q1Wl6S2ZFg_LX3Dzkip';
const sb = createClient(URL_, KEY);
const ST = { 'READY': ['جاهزة للتشغيل', 'ready'], 'WARNING': ['تحذير', 'warn'], 'PENDING': ['قيد الاستكمال', 'pend'], 'NOT READY': ['غير جاهزة', 'notready'], 'UNDER MAINTENANCE': ['تحت الصيانة', 'maint'] };
const ROLE = { gm: 'المدير العام', ceo: 'مدير عام الشركة', doctors: 'مدير الأطباء', nursing: 'مدير التمريض', maint: 'مدير الصيانة', movement: 'مدير الحركة', nurse: 'ممرض', doctor: 'طبيب', driver: 'سائق' };
const SEV = { minor: 'بسيط', major: 'جسيم' }, FST = { open: 'مفتوح', in_progress: 'جاري الإصلاح', resolved: 'تم الإصلاح' };
const STATES = ['سليم', 'ناقص', 'تالف', 'منتهي الصلاحية', 'يحتاج صيانة', 'غير متوفر'];
const it = (n, c = false) => ({ n, c });
const INSP7 = [
 { id: 'clean', t: 'نظافة سيارة الإسعاف داخليًا وخارجيًا', crit: 0 },
 { id: 'order', t: 'تنظيم السيارة', crit: 0 },
 { id: 'devices', t: 'فحص الأجهزة بالسيارة', crit: 1 },
 { id: 'jard', t: 'جرد الإسعاف وإرساله على الجروب، وفي حالة النواقص يتم التبليغ بها (طبقًا لـ Ambulance check list الخاص بشركة AMS)', crit: 1, jard: 1 },
 { id: 'sterile', t: 'تعقيم الآلات وتثبيتها في العيادة إن لزم الأمر', crit: 0 },
 { id: 'power', t: 'التأكد أن الكهرباء الخاصة بالسيارة تعمل', crit: 1 },
 { id: 'oxygen', t: 'التأكد أن أسطوانات الأكسجين ممتلئة', crit: 1 }];
const KIND = { nurse: ['handover', []], doctor: ['handover', []], maint: ['handover', []], movement: ['handover', []] };
const KIND_AR = { handover: 'تسليم وتسلّم', nursing: 'تمريض', medical: 'طبي', maintenance: 'صيانة', movement: 'حركة' };
const MANAGES = { nursing: ['nurse'], doctors: ['doctor'], movement: ['driver'], gm: ['nurse', 'doctor', 'driver'] };
const EDIT_V = ['gm', 'ceo', 'maint', 'movement'], FAULT_ROLES = ['gm', 'maint', 'movement', 'doctors', 'nursing', 'nurse', 'doctor', 'driver'];
const S = { page: 'dash', me: null, sites: [], vehicles: [], faults: [], insp: [], cat: [], vi: [], invSum: {}, jopen: 0, staff: [], priv: {}, cases: [], vid: null, ivid: null, f: { q: '', site: '', st: '' }, siteSel: '', caseQ: '', caseFilter: 'all', caseYear: null };
const normAr = (x) => String(x ?? '').toLowerCase().replace(/[\u064B-\u0652\u0640\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
const hitQ = (q, ...vals) => { const n = normAr(q); if (!n) return true; return vals.some((v) => normAr(v).includes(n)); };
const debounce = (fn, ms = 220) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const $ = (s) => document.querySelector(s), esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = (s) => `<span class="ams-badge ams-${ST[s]?.[1]}">${ST[s]?.[0] ?? s}</span>`;
const privOf = (id) => (S.priv || {})[id] || {};
const siteName = (id) => S.sites.find((s) => s.id === id)?.name ?? 'بدون موقع';
const fmt = (d) => new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }
function modal(html) { const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="box"><div class="ams-backbar"><button class="ams-back" data-close="1">→ رجوع</button></div>${html}</div>`; d.addEventListener('click', (e) => { if (e.target === d || e.target.dataset.close) d.remove(); }); document.body.appendChild(d); return d; }

async function loadAll() {
 const [s, v, f, i] = await Promise.all([sb.from('sites').select('*').order('name'), sb.from('vehicles').select('*').order('name'), sb.from('faults').select('*').order('created_at', { ascending: false }), sb.from('inspections').select('*').order('created_at', { ascending: false }).limit(500)]);
 S.sites = (s.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.vehicles = (v.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.faults = f.data || []; S.insp = i.data || [];
 { const sp = (a) => [(a || []).filter((x) => !x.archived_at), (a || []).filter((x) => x.archived_at)]; let q1 = sp(S.vehicles); S.vehicles = q1[0]; S.vehArch = q1[1]; q1 = sp(S.sites); S.sites = q1[0]; S.sitesArch = q1[1]; }
 { const c = await sb.from('catalog_items').select('*').order('ord'); S.cat = (c.data || []).filter((x) => !x.archived_at); S.catArch = (c.data || []).filter((x) => x.archived_at); const s2 = await sb.from('v_vehicle_inv').select('*'); S.invSum = {}; (s2.data || []).forEach((q) => { S.invSum[q.vehicle_id] = q; }); }
 if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(S.me.role)) { const c = await sb.from('cases').select('*').order('created_at', { ascending: false }).limit(1000); S.cases = c.data || []; const rd = await sb.from('case_reads').select('case_id'); S.reads = new Set((rd.data || []).map((r) => r.case_id)); } else { S.cases = []; S.reads = new Set(); }
 if (['gm', 'ceo'].includes(S.me.role)) { const p = await sb.from('profiles').select('*').order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 else if ((MANAGES[S.me.role] || []).length) { const p = await sb.from('profiles').select('*').in('role', MANAGES[S.me.role]).order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 if (['gm', 'ceo'].includes(S.me.role) || (MANAGES[S.me.role] || []).length) { const pv = await sb.from('staff_private').select('*'); S.priv = {}; (pv.data || []).forEach((r) => { S.priv[r.profile_id] = r; }); } else { S.priv = {}; }
}
async function boot() {
 if (!S.authHook) { S.authHook = 1; sb.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_OUT' && S.me) { S.me = null; S.page = 'dash'; S.vid = null; loginView('انتهت الجلسة. سجّل الدخول تاني عشان تكمل.'); } }); }
 const { data } = await sb.auth.getSession();
 if (!data.session) return loginView();
 const { data: p } = await sb.from('profiles').select('*').eq('id', data.session.user.id).single();
 if (!p) { await sb.auth.signOut(); return loginView('الحساب غير مرتبط بدور. تواصل مع المدير العام.'); }
 S.me = p; S.siteSel = p.site_id || ''; await loadAll(); render();
}
function loginView(err = '', keep = '') {
 $('#app').innerHTML = `<div class="ams-login"><div class="ams-lbox"><div class="ams-logo"><img src="logo.png" alt="Advance Medico"></div><h1>AMS</h1><p class="muted">نظام إدارة الإسعاف - Advance Medico</p>
 <form class="ams-form1" id="lf" autocomplete="off" novalidate><label>الرقم الوظيفي أو اسم المستخدم<input id="u" value="${esc(keep)}" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: 1001" required></label>
 <label>كلمة المرور<span class="pw-wrap"><input id="p" type="password" autocomplete="current-password" required><button type="button" class="pw-eye" id="eye" aria-label="إظهار كلمة المرور" title="إظهار كلمة المرور">👁</button></span></label>
 ${err ? `<div class="ams-err">${esc(err)}</div>` : ''}<button class="ams-btn" id="lb">دخول</button></form>
 <p class="muted ams-lnote">لو مش عندك رقم وظيفي أو نسيت كلمة المرور، كلّم مديرك.</p></div></div>`;
 const eye = $('#eye'), pw = $('#p');
 eye.onclick = () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; eye.textContent = show ? '🙈' : '👁'; eye.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); };
 $('#lf').onsubmit = async (e) => {
  e.preventDefault();
  const u = $('#u').value.trim().toLowerCase(), pass = pw.value;
  if (!u || !pass) return loginView('اكتب الرقم الوظيفي وكلمة المرور الأول.', u);
  const b = $('#lb'); b.disabled = true; b.textContent = 'جارٍ الدخول…';
  const { error } = await sb.auth.signInWithPassword({ email: u.includes('@') ? u : u + '@ams.local', password: pass });
  if (error) return loginView('الرقم الوظيفي أو كلمة المرور غير صحيحة. راجع الرقم وحاول تاني، ولو المشكلة مستمرة كلّم مديرك.', u);
  boot();
 };
}
function askLogout() {
 const m = modal(`<h3>تسجيل الخروج</h3><p class="muted">هتخرج من حسابك على الجهاز ده، ومحتاج تسجل الدخول تاني في المرة الجاية.</p><div class="ams-row" style="gap:8px;margin-top:6px"><button class="ams-btn red" id="okout">خروج</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#okout').onclick = async () => { m.remove(); S.me = null; S.page = 'dash'; S.vid = null; await sb.auth.signOut(); loginView('تم تسجيل الخروج. اتمسح الحساب من الجهاز ده.'); };
}
const NAV = () => { const r = S.me.role; const n = [['dash', '📊', 'الرئيسية'], ['vehicles', '🚑', 'السيارات']]; if (['gm', 'ceo'].includes(r)) n.push(['crew', '🧑‍🤝‍🧑', 'الطواقم']); n.push(['sites', '📍', 'البريمات']); if (KIND[r] || r === 'gm') n.push(['inspect', '✅', 'الفحص']); n.push(['faults', '🛠️', 'الأعطال']); n.push(['inv', '📦', 'العهدة']); if (r === 'gm') n.push(['cat', '📋', 'كتالوج الأصناف']); if (['gm', 'ceo'].includes(r)) n.push(['bk', '💾', 'النسخ الاحتياطية']); if (['gm', 'ceo'].includes(r)) n.push(['arch', '🗄️', 'الموقوفة']); if (MANAGES[r]) n.push(['staff', '👥', 'الفريق']); if (['gm', 'ceo'].includes(r)) n.push(['team', '👤', 'الموظفون']); if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(r)) n.push(['cases', '🩺', 'الحالات']); n.push(['guide', '📖', 'الدليل']); return n; };
const NAV_PRIORITY = ['dash', 'vehicles', 'inspect', 'inv', 'cases', 'faults', 'sites', 'crew', 'staff', 'team', 'guide'];
function navPrimary(nav) { const keys = NAV_PRIORITY.filter((k) => nav.some(([x]) => x === k)); const pick = keys.slice(0, 4); return nav.filter(([k]) => pick.includes(k)).sort((a, b) => pick.indexOf(a[0]) - pick.indexOf(b[0])); }
function moreSheet(items) {
 const m = modal(`<h3>المزيد</h3><div class="ams-more">${items.map(([k, i, t]) => `<button class="ams-morebtn ${S.page === k ? 'on' : ''}" data-go2="${k}"><span>${i}</span>${t}</button>`).join('')}</div>`);
 m.querySelectorAll('[data-go2]').forEach((b) => b.onclick = () => { S.page = b.dataset.go2; S.vid = null; m.remove(); render(); });
}
function render() {
 const nav = NAV(); const m = S.me; const prim = navPrimary(nav); const rest = nav.filter(([k]) => !prim.some(([p]) => p === k));
 $('#app').innerHTML = `<div class="ams-app"><aside class="ams-side"><div class="ams-logo"><img src="logo.png"></div><div class="ams-sys">AMS<small>نظام إدارة الإسعاف</small></div><nav>${nav.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}">${i} ${t}${k === 'dash' && unreadCases().length ? ` <span class="notif-dot">${unreadCases().length}</span>` : ''}</button>`).join('')}</nav>
 <div class="ams-user"><b>${esc(m.full_name || m.username)}</b><small>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</small><button id="out">خروج</button></div></aside>
 <main class="ams-main"><div class="ams-top"><img class="ams-toplogo" src="logo.png"><div><h1>AMS</h1><p>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</p></div><button class="ams-out" id="out2">خروج</button></div><div id="view"></div></main>
 <nav class="ams-tabs">${prim.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}"><span>${i}</span>${t}</button>`).join('')}${rest.length ? `<button data-more="1" class="${rest.some(([k]) => k === S.page) ? 'on' : ''}"><span>⋯</span>المزيد</button>` : ''}</nav></div>`;
 document.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { S.page = b.dataset.p; S.vid = null; render(); });
 document.querySelectorAll('[data-more]').forEach((b) => b.onclick = () => moreSheet(rest));
 $('#out').onclick = askLogout; $('#out2').onclick = askLogout;
 const v = $('#view'); ({ dash, vehicles: vehiclesV, crew: crewV, sites: sitesV, faults: faultsV, inv: invV, cat: catV, inspect: inspectV, staff: staffV, team: teamV, cases: casesV, guide: guideV, bk: bkV, arch: archV }[S.page])(v);
 if (!S.pushChecked) { S.pushChecked = 1; pushState().then((st) => { if (S.pushSt !== st) { S.pushSt = st; render(); } }).catch(() => {}); }
}
function dash(v) {
 if (['gm', 'ceo'].includes(S.me.role)) return execDash(v);
 const c = {}; Object.keys(ST).forEach((k) => c[k] = S.vehicles.filter((x) => x.status === k).length);
 const open = S.faults.filter((f) => f.status !== 'resolved'); const unas = S.vehicles.filter((x) => !x.site_id).length;
 v.innerHTML = `<h2 class="ams-h">لوحة التحكم</h2>${notifCard()}${pushCard()}<div class="ams-kpis"><div class="kpi k-navy"><b>${S.vehicles.length}</b><span>إجمالي السيارات</span></div><div class="kpi k-green"><b>${c['READY']}</b><span>جاهزة</span></div><div class="kpi k-orange"><b>${c['PENDING'] + c['WARNING']}</b><span>قيد الاستكمال / تحذير</span></div><div class="kpi k-red"><b>${c['NOT READY'] + c['UNDER MAINTENANCE']}</b><span>غير جاهزة / صيانة</span></div></div>
 <div class="ams-grid2"><div class="ams-card"><h3>حالة الأسطول</h3><ul class="ams-legend">${Object.entries(ST).map(([k, [t]]) => `<li>${badge(k)}<b>${c[k]}</b></li>`).join('')}</ul></div>
 <div class="ams-card"><h3>أعطال مفتوحة (${open.length})</h3>${open.slice(0, 6).map((f) => `<p>🛠️ <b>${esc(S.vehicles.find((x) => x.id === f.vehicle_id)?.name)}</b> - ${esc(f.description)} <span class="muted">(${SEV[f.severity]})</span></p>`).join('') || '<p class="muted">لا توجد أعطال مفتوحة</p>'}</div></div>
 <div class="ams-card"><h3>البريمات</h3>${S.sites.map((s) => `<p>📍 ${esc(s.name)}: ${S.vehicles.filter((x) => x.site_id === s.id).length} سيارة</p>`).join('') || '<p class="muted">لم تضف بريمات بعد</p>'}<p class="muted">سيارات بدون بريمة: ${unas}</p></div>`;
 bindNotif(v);
 bindPush(v);
}
function daysSince(d) { return Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 86400000)); }
function execDash(v) {
 const veh = S.vehicles, c = {}; Object.keys(ST).forEach((k) => c[k] = veh.filter((x) => x.status === k).length);
 const total = veh.length, ready = c['READY'] || 0, down = (c['NOT READY'] || 0) + (c['UNDER MAINTENANCE'] || 0), soft = (c['PENDING'] || 0) + (c['WARNING'] || 0);
 const pct = total ? Math.round((ready / total) * 100) : 0;
 const openF = S.faults.filter((f) => f.status !== 'resolved'), majors = openF.filter((f) => f.severity === 'major').length;
 const staff = S.staff || [], cnt = (r) => staff.filter((p) => p.role === r).length;
 const unassigned = veh.filter((x) => !x.site_id).length, noPlate = veh.filter((x) => !x.plate).length;
 const lastInsp = {}; S.insp.forEach((i) => { const t = new Date(i.created_at).getTime(); if (!lastInsp[i.vehicle_id] || t > lastInsp[i.vehicle_id]) lastInsp[i.vehicle_id] = t; });
 const stale = veh.filter((x) => x.site_id && (!lastInsp[x.id] || Date.now() - lastInsp[x.id] > 30 * 86400000)).length;
 const rows = S.sites.map((s) => { const vs = veh.filter((x) => x.site_id === s.id), ids = new Set(vs.map((x) => x.id));
  return { s, n: vs.length, r: vs.filter((x) => x.status === 'READY').length, d: vs.filter((x) => ['NOT READY', 'UNDER MAINTENANCE'].includes(x.status)).length, of: openF.filter((f) => ids.has(f.vehicle_id)).length,
   nurse: staff.filter((p) => p.site_id === s.id && p.role === 'nurse').length, doctor: staff.filter((p) => p.site_id === s.id && p.role === 'doctor').length, driver: staff.filter((p) => p.site_id === s.id && p.role === 'driver').length }; });
 const tot = rows.reduce((a, b) => ({ n: a.n + b.n, r: a.r + b.r, d: a.d + b.d, of: a.of + b.of, nurse: a.nurse + b.nurse, doctor: a.doctor + b.doctor, driver: a.driver + b.driver }), { n: 0, r: 0, d: 0, of: 0, nurse: 0, doctor: 0, driver: 0 });
 const today = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
 const bar = (a, b, cls) => `<div class="pbar ${cls || ''}"><i style="width:${b ? Math.max(2, Math.round(a / b * 100)) : 0}%"></i></div>`;
 const alerts = [];
 if (unassigned) alerts.push(['🚫', `<b>${unassigned}</b> سيارة غير موزعة على بريمة`]);
 if (noPlate) alerts.push(['🔖', `<b>${noPlate}</b> سيارة بدون لوحة مسجلة`]);
 if (stale) alerts.push(['📝', `<b>${stale}</b> سيارة على بريمة بدون فحص خلال 30 يوم`]);
 if (majors) alerts.push(['⛔', `<b>${majors}</b> عطل جسيم مفتوح`]);
 const emptyRigs = rows.filter((r) => !r.n).length; if (emptyRigs) alerts.push(['📍', `<b>${emptyRigs}</b> بريمة بدون سيارات`]);
 const noTeam = rows.filter((r) => !r.nurse && !r.doctor && !r.driver).length; if (noTeam) alerts.push(['👥', `<b>${noTeam}</b> بريمة بدون فريق مسجل`]);
 const noCrew = veh.filter((x) => !crewFull(x)).length; if (noCrew) alerts.push(['🧑‍🤝‍🧑', `<b>${noCrew}</b> سيارة بدون طاقم كامل (ممرض + طبيب + سائق)`]);
 const maxRole = Math.max(1, cnt('nurse'), cnt('doctor'), cnt('driver'));
 v.innerHTML = `
 <div class="exec-hero"><div><h2>لوحة ${ROLE[S.me.role]}</h2><p>${today}</p></div><div class="exec-score"><b>${pct}%</b><small>جاهزية الأسطول</small></div></div>
 ${notifCard()}${pushCard()}
 <div class="ams-card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:space-between">
  <div style="flex:1;min-width:240px"><b style="font-size:15px;color:#0b2c66">💾 نسخة احتياطية كاملة</b><p class="muted" style="margin:6px 0 0">ملف واحد فيه كل بيانات التطبيق: البريمات، السيارات، الموظفون مع الهاتف والرقم القومي، الأعطال، الفحوصات، والحالات مع بيانات المرضى. بينزل على جهازك انت.</p><p class="muted" style="margin:4px 0 0;color:#b45309">⚠️ الملف فيه بيانات مرضى، احفظه في مكان آمن ومتشاركوش.</p><p id="bklast" style="margin:8px 0 0;font-weight:700;color:#0b2c66">آخر نسخة احتياطية: بيتحسب...</p></div>
  <button class="ams-btn" id="bkexp">تنزيل النسخة الاحتياطية</button>
 </div>
 <div class="exec-kpis">
  <div class="kpi k-navy"><b>${total}</b><span>إجمالي السيارات</span></div>
  <div class="kpi k-green"><b>${ready}</b><span>جاهزة للتشغيل</span></div>
  <div class="kpi k-orange"><b>${soft}</b><span>تحتاج استكمال / تحذير</span></div>
  <div class="kpi k-red"><b>${down}</b><span>غير جاهزة / صيانة</span></div>
  <div class="kpi k-blue"><b>${openF.length}</b><span>أعطال مفتوحة</span></div>
  <div class="kpi k-grey"><b>${staff.length}</b><span>الموظفون المسجلون</span></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>حالة الأسطول</h3><div class="ams-donut-wrap"><div class="ams-donut" style="background:conic-gradient(#16a34a 0 ${pct}%,#e2e8f0 ${pct}% 100%)"><div><b>${pct}%</b><small>جاهزة</small></div></div><ul class="ams-legend">${Object.entries(ST).map(([k, t]) => `<li>${badge(k)}<b>${c[k] || 0}</b></li>`).join('')}</ul></div></div>
  <div class="ams-card"><h3>توزيع الأسطول على البريمات</h3>${rows.length ? rows.map((r) => `<div class="exec-bar-row"><span>${esc(r.s.name)}</span>${bar(r.n, total)}<b>${r.n}</b></div>`).join('') : '<p class="exec-empty">لم تضف بريمات بعد</p>'}${unassigned ? `<div class="exec-bar-row"><span>بدون بريمة</span>${bar(unassigned, total, 'warn')}<b>${unassigned}</b></div>` : ''}</div>
 </div>
 <div class="ams-card"><h3>البريمات</h3><div class="exec-tbl-wrap"><table class="exec-tbl"><thead><tr><th>البريمة</th><th>السيارات</th><th>جاهزة</th><th>غير جاهزة</th><th>أعطال</th><th>ممرضين</th><th>أطباء</th><th>سائقين</th><th>الجاهزية</th></tr></thead><tbody>
 ${rows.map((r) => `<tr><td><b>${esc(r.s.name)}</b></td><td>${r.n}</td><td>${r.r}</td><td>${r.d}</td><td>${r.of}</td><td>${r.nurse}</td><td>${r.doctor}</td><td>${r.driver}</td><td>${bar(r.r, r.n, r.n && r.r / r.n < 0.5 ? 'bad' : '')}</td></tr>`).join('')}
 </tbody><tfoot><tr><td>الإجمالي</td><td>${tot.n}</td><td>${tot.r}</td><td>${tot.d}</td><td>${tot.of}</td><td>${tot.nurse}</td><td>${tot.doctor}</td><td>${tot.driver}</td><td>${bar(tot.r, tot.n)}</td></tr></tfoot></table></div>${unassigned ? `<p class="exec-empty">+ ${unassigned} سيارة بدون بريمة</p>` : ''}</div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>أعطال مفتوحة (${openF.length})</h3><ul class="exec-list">${openF.slice(0, 7).map((f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<li><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span><b>${esc(x ? x.name : '')}</b><span class="muted">${esc(siteName(x ? x.site_id : null))}</span><small>${FST[f.status]} · منذ ${daysSince(f.created_at)} يوم</small></li>`; }).join('') || '<li class="muted">لا توجد أعطال مفتوحة</li>'}</ul></div>
  <div class="ams-card"><h3>أحدث الفحوصات</h3><ul class="exec-list">${S.insp.slice(0, 7).map((i) => { const x = S.vehicles.find((a) => a.id === i.vehicle_id); return `<li><b>${esc(x ? x.name : '')}</b><span class="muted">فحص ${KIND_AR[i.kind] || ''}</span>${badge(i.result)}<small>${fmt(i.created_at)}</small></li>`; }).join('') || '<li class="muted">لا توجد فحوصات مسجلة</li>'}</ul></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>التغطية البشرية</h3><div class="exec-role">
  ${[['nurse', 'ممرضين'], ['doctor', 'أطباء'], ['driver', 'سائقين']].map(([r, t]) => `<div class="row"><span>${t}</span>${bar(cnt(r), maxRole)}<b>${cnt(r)}</b></div>`).join('')}
  </div><p class="exec-mgr">الإدارة: ${['gm', 'ceo', 'nursing', 'doctors', 'movement', 'maint'].map((r) => `${ROLE[r]} ${cnt(r)}`).join(' · ')}</p><p class="muted">فريق بدون بريمة: ${staff.filter((p) => ['nurse', 'doctor', 'driver'].includes(p.role) && !p.site_id).length}</p></div>
  <div class="ams-card"><h3>تنبيهات تحتاج قرار</h3><ul class="exec-list">${alerts.map(([ic, tx]) => `<li><span class="ai">${ic}</span><span class="at">${tx}</span></li>`).join('') || '<li class="muted">كل حاجة مظبوطة</li>'}</ul></div>
 </div>`;
 bindNotif(v);
 bindPush(v);
 const bl = $('#bklast');
 if (bl) bkLast(bl);
 const bk = $('#bkexp');
 if (bk) bk.onclick = async () => { const label = bk.textContent; bk.disabled = true; bk.textContent = 'جاري تجهيز الملف...'; try { const r = await buildBackup(S.me); saveCsv(r.csv, r.name); toast('تم تنزيل ' + r.name); } catch (e) { toast('تعذر التصدير: ' + e.message); } finally { bk.disabled = false; bk.textContent = label; } };
}

function vehiclesV(v) {
 if (S.vid) return vehicleV(v);
 const f = S.f; if (!f.site && S.me.site_id && !f._set) { f.site = S.me.site_id; f._set = 1; }
 const list = S.vehicles.filter((x) => (!f.q || hitQ(f.q, x.name, x.plate)) && (!f.site || (f.site === 'none' ? !x.site_id : x.site_id === f.site)) && (!f.st || x.status === f.st));
 v.innerHTML = `<h2 class="ams-h">السيارات (${list.length})</h2><div class="ams-filters"><input id="q" placeholder="بحث بالاسم أو رقم اللوحة" value="${esc(f.q)}"><span id="vbusy" class="muted" style="font-size:12px"></span><select id="fs"><option value="">كل البريمات</option><option value="none" ${f.site === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f.site === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select id="fst"><option value="">كل الحالات</option>${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${f.st === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
 <div class="ams-cards">${list.map((x) => `<button class="ams-card ams-vcard" data-v="${x.id}"><div class="ams-row"><b>${esc(x.name)}</b>${badge(x.status)}</div><p class="muted">اللوحة: ${esc(x.plate || 'لم تسجل بعد')}</p><p class="muted">📍 ${esc(siteName(x.site_id))}</p><p class="muted">👥 ${esc(crewShort(x) || 'بدون طاقم')}</p></button>`).join('')}</div>`;
 const vgo = debounce((val, pos) => { f.q = val; vehiclesV(v); const q2 = $('#q'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } });
 $('#q').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#vbusy'); if (b) b.textContent = 'بيدور...'; vgo(val, pos); };
 $('#fs').onchange = (e) => { f.site = e.target.value; vehiclesV(v); }; $('#fst').onchange = (e) => { f.st = e.target.value; vehiclesV(v); };
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.vid = b.dataset.v; render(); });
}
const CREW_AR = { nurse: 'الممرض', doctor: 'الطبيب', driver: 'السائق' };
const CREW_KEYS = ['nurse', 'doctor', 'driver'];
const staffName = (id) => { const p = (S.staff || []).find((a) => a.id === id); return p ? (p.full_name || p.username) : ''; };
const crewFull = (x) => !!(x.nurse_id && x.doctor_id && x.driver_id);
const crewShort = (x) => CREW_KEYS.map((k) => staffName(x[k + '_id'])).filter(Boolean).join(' · ');
const crewOf = (p) => { const x = (S.vehicles || []).find((v) => v.nurse_id === p.id || v.doctor_id === p.id || v.driver_id === p.id); return x ? x.name : ''; };
function crewChips(x) {
 return CREW_KEYS.map((k) => { const n = staffName(x[k + '_id']); return `<span class="crew-chip ${n ? 'on' : ''}">${CREW_AR[k]}: ${n ? esc(n) : 'غير محدد'}</span>`; }).join('');
}
function crewSel(kind, cur, id, siteId) {
 const list = (S.staff || []).filter((p) => p.role === kind);
 const same = list.filter((p) => p.site_id && p.site_id === siteId), other = list.filter((p) => !(p.site_id && p.site_id === siteId));
 const opt = (p) => `<option value="${p.id}" ${cur === p.id ? 'selected' : ''}>${esc(p.full_name || p.username)} (${esc(p.username)})</option>`;
 return `<label>${CREW_AR[kind]}<select id="${id}"><option value="">بدون</option>${same.length ? `<optgroup label="على نفس البريمة">${same.map(opt).join('')}</optgroup>` : ''}${other.length ? `<optgroup label="باقي الفريق">${other.map(opt).join('')}</optgroup>` : ''}</select></label>`;
}
async function vehicleV(v) {
 const x = S.vehicles.find((a) => a.id === S.vid); const r = S.me.role; const canEdit = EDIT_V.includes(r); const crewEdit = ['gm', 'ceo'].includes(r); const mine = (S.me.site_id && S.me.site_id === x.site_id);
 const canFault = FAULT_ROLES.includes(r) && (['gm', 'maint', 'movement', 'doctors', 'nursing'].includes(r) || mine);
 const fl = S.faults.filter((f) => f.vehicle_id === x.id), il = S.insp.filter((i) => i.vehicle_id === x.id);
 const insIds = il.map((i) => i.id), phN = {};
 if (insIds.length) { const { data: phd } = await sb.from('record_photos').select('entity_id').eq('entity_type', 'inspection').in('entity_id', insIds); (phd || []).forEach((p) => { phN[p.entity_id] = (phN[p.entity_id] || 0) + 1; }); }
 const sm = S.invSum[x.id] || { total: 0, ok: 0, missing: '' };
 v.innerHTML = `<div class="ams-backbar"><button class="ams-back" id="bk">→ رجوع</button></div><div class="ams-card"><div class="ams-vhead"><h2>${esc(x.name)}</h2>${badge(x.status)}</div>
 ${canEdit ? `<div class="ams-form2" style="margin-top:12px"><label>رقم اللوحة<input id="pl" value="${esc(x.plate || '')}" placeholder="الرقم المكتوب على السيارة"></label><label>البريمة<select id="st"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${x.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label>الموديل<input id="md" value="${esc(x.model || '')}"></label>${['gm', 'ceo', 'maint'].includes(r) ? `<label>الحالة<select id="sx">${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}<button class="ams-btn" id="sv">حفظ</button></div>`
 : `<dl class="ams-facts"><div><dt>رقم اللوحة</dt><dd>${esc(x.plate || 'لم تسجل بعد')}</dd></div><div><dt>البريمة</dt><dd>${esc(siteName(x.site_id))}</dd></div><div><dt>الموديل</dt><dd>${esc(x.model || '-')}</dd></div></dl>`}
 <div class="ams-card"><div class="ams-row"><h3>طاقم السيارة</h3>${crewEdit ? '<span class="muted">اختار الاسم وبيتحفظ على طول</span>' : ''}</div>
  ${crewEdit ? `<div class="ams-form2" style="margin-top:8px">${crewSel('nurse', x.nurse_id, 'cn', x.site_id)}${crewSel('doctor', x.doctor_id, 'cd', x.site_id)}${crewSel('driver', x.driver_id, 'cv', x.site_id)}</div>` : `<div class="crew-chips">${crewChips(x)}</div>`}
  <div id="clogbox" style="margin-top:8px"><p class="muted">جاري تحميل سجل الطاقم...</p></div></div>
 ${canFault ? '<button class="ams-btn red" id="fa" style="margin-top:12px">⚠️ تسجيل عطل</button>' : ''}${['gm', 'ceo'].includes(S.me.role) ? '<button class="ams-btn ghost" data-arch="vehicle" data-id="' + x.id + '" style="margin-top:12px">🗄️ إيقاف السيارة</button>' : ''}</div>
 <div class="ams-card"><div class="ams-row"><h3>العهدة (${sm.ok} من ${sm.total})</h3><button class="ams-btn sm ghost" id="invgo">فتح العهدة</button></div><p class="muted">الأصناف الناقصة: ${esc(sm.missing ? String(sm.missing).split('، ').slice(0, 6).join('، ') : 'لا شيء')}</p>${Number(sm.expired) ? `<p class="ams-exp">⚠️ ${sm.expired} صنف منتهي الصلاحية</p>` : ''}${Number(sm.soon_exp) ? `<p class="ams-soon">⏳ ${sm.soon_exp} صنف قرب انتهاء الصلاحية</p>` : ''}</div>
 <div class="ams-card"><h3>الأعطال (${fl.length})</h3>${fl.map((f) => `<p>${f.status === 'resolved' ? '✅' : '🛠️'} ${esc(f.description)} <span class="muted">- ${SEV[f.severity]} - ${FST[f.status]} - ${fmt(f.created_at)}</span></p>`).join('') || '<p class="muted">لا أعطال</p>'}</div>
 <div class="ams-card"><h3>سجل الفحوصات (${il.length})</h3><ul class="ams-hist">${il.map((i) => `<li><div class="ams-row"><b>فحص ${KIND_AR[i.kind]}</b>${badge(i.result)}</div><p class="muted">${fmt(i.created_at)}${i.inspector ? ' · ' + esc(staffName(i.inspector) || '') : ''} ${i.notes ? '- ' + esc(i.notes) : ''}</p>${phN[i.id] ? `<button class="ams-btn sm ghost" data-pi="${i.id}">🖼️ الصور (${phN[i.id]})</button>` : ''}</li>`).join('') || '<li class="muted">لا فحوصات بعد</li>'}</ul></div>`;
 $('#bk').onclick = () => { S.vid = null; render(); };
 $('#invgo').onclick = () => { S.page = 'inv'; S.ivid = x.id; render(); };
 v.querySelectorAll('[data-pi]').forEach((b) => b.onclick = async () => {
  const m = modal(`<h3>صور الفحص</h3><div id="phg"><p class="muted">جاري التحميل...</p></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
  photoGalleryInto(m.querySelector('#phg'), 'inspection', b.dataset.pi);
 });
 if (crewEdit) {
  [['nurse', 'cn'], ['doctor', 'cd'], ['driver', 'cv']].forEach(([k, id]) => {
   const el = $('#' + id); if (!el) return;
   el.onchange = async () => {
    const val = el.value || null;
    const { error } = await sb.from('vehicles').update({ [k + '_id']: val, updated_at: new Date().toISOString() }).eq('id', x.id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    toast('تم تحديث الطاقم'); await loadAll(); render();
   };
  });
 }
 const clogBox = v.querySelector('#clogbox');
 if (clogBox) {
  const { data: lg } = await sb.from('vehicle_crew_log').select('*').eq('vehicle_id', x.id).order('created_at', { ascending: false }).limit(15);
  const lgRows = lg || [];
  clogBox.innerHTML = '<h4 style="margin:6px 0 4px">سجل الطاقم</h4>' + (lgRows.length ? `<ul class="ams-hist">${lgRows.map((r0) => `<li><b>${CREW_AR[r0.role] || r0.role}:</b> ${esc(staffName(r0.profile_id) || 'بدون')} <span class="muted">(بدل ${esc(staffName(r0.prev_profile_id) || 'بدون')}) · ${fmt(r0.created_at)}${r0.by_id ? ' · بواسطة ' + esc(staffName(r0.by_id) || '—') : ''}</span></li>`).join('')}</ul>` : '<p class="muted">مفيش تغييرات مسجلة بعد</p>');
 }
 if (canEdit) $('#sv').onclick = async () => {
  const upd = { plate: $('#pl').value.trim() || null, site_id: $('#st').value || null, model: $('#md').value.trim() || null, updated_at: new Date().toISOString() }; if ($('#sx')) upd.status = $('#sx').value;
  const { error } = await sb.from('vehicles').update(upd).eq('id', x.id); if (error) return toast(error.message.includes('duplicate') ? 'رقم اللوحة مسجل لسيارة أخرى' : 'تعذر الحفظ: ' + error.message);
  toast('تم الحفظ'); await loadAll(); render(); };
 if (canFault) $('#fa').onclick = () => faultModal(x);
}

const CAT_AR = ['جهاز', 'مستهلك', 'دواء', 'محلول'];
const today = () => new Date().toISOString().slice(0, 10);

// ===== صور الحالات والفحوصات =====
const PHOTO_BUCKET = 'record-photos';
const PHOTO_MAX = 5;
const PHOTO_DIM = 1600;
const PHOTO_TARGET = 450 * 1024;
async function compressPhoto(file) {
 try {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, PHOTO_DIM / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  let q = 0.8, blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q));
  while (blob && blob.size > PHOTO_TARGET && q > 0.45) { q = Math.round((q - 0.15) * 100) / 100; blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q)); }
  if (!blob) return { blob: file, width: 0, height: 0 };
  return { blob, width: w, height: h };
 } catch (e) { return { blob: file, width: 0, height: 0 }; }
}
function photoPicker() {
 return `<div class="ams-card"><h3>صور</h3><p class="muted">تقدر تصور من الكاميرا أو تختار من المعرض، لحد ${PHOTO_MAX} صور. الصور بتتصغر تلقائي قبل الرفع، ومحدش بيشوفها غير اللي ليه حق يشوف الحالة نفسها.</p><label class="ams-btn ghost" style="display:inline-block;cursor:pointer;margin-top:6px">📷 اختيار صور<input type="file" id="phin" accept="image/*" multiple style="display:none"></label><div class="ph-grid" id="phprev"></div></div>`;
}
function photoBind(root, store) {
 const inp = root.querySelector('#phin'), box = root.querySelector('#phprev');
 if (!inp || !box) return;
 const draw = () => {
  box.innerHTML = store.map((p, i) => `<div class="ph-item"><img src="${p.url}" alt=""><button type="button" data-phx="${i}" class="ph-x" aria-label="حذف الصورة">×</button><span>${Math.round((p.blob.size || 0) / 1024)} ك.ب</span></div>`).join('');
  box.querySelectorAll('[data-phx]').forEach((b) => b.onclick = () => { const k = Number(b.dataset.phx); URL.revokeObjectURL(store[k].url); store.splice(k, 1); draw(); });
 };
 inp.onchange = async (e) => {
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  for (const f of files) {
   if (store.length >= PHOTO_MAX) { toast(`أقصى عدد ${PHOTO_MAX} صور`); break; }
   if (!/^image\//.test(f.type || '')) continue;
   const c = await compressPhoto(f);
   store.push({ blob: c.blob, width: c.width, height: c.height, url: URL.createObjectURL(c.blob) });
  }
  e.target.value = ''; draw();
 };
 draw();
}
async function uploadPhotos(kind, id, store) {
 if (!store.length) return 0;
 let n = 0;
 for (let i = 0; i < store.length; i++) {
  const p = store[i];
  const path = `${kind}/${id}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await sb.storage.from(PHOTO_BUCKET).upload(path, p.blob, { contentType: 'image/jpeg' });
  if (error) { toast(`تعذر رفع صورة ${i + 1}: ${error.message}`); continue; }
  const { error: e2 } = await sb.from('record_photos').insert({ entity_type: kind, entity_id: id, storage_path: path, mime: 'image/jpeg', bytes: p.blob.size, width: p.width || null, height: p.height || null, uploaded_by: S.me.id });
  if (e2) { toast('تعذر حفظ بيانات صورة: ' + e2.message); continue; }
  n++;
 }
 store.forEach((p) => URL.revokeObjectURL(p.url));
 return n;
}
async function photoGalleryHTML(kind, id) {
 const { data, error } = await sb.from('record_photos').select('*').eq('entity_type', kind).eq('entity_id', id).order('created_at');
 if (error || !data || !data.length) return '';
 const { data: sg } = await sb.storage.from(PHOTO_BUCKET).createSignedUrls(data.map((p) => p.storage_path), 600);
 const m = {}; (sg || []).forEach((s) => { if (s.signedUrl) m[s.path] = s.signedUrl; });
 return `<div class="ams-card"><h3>الصور (${data.length})</h3><div class="ph-grid">${data.map((p) => { const u = m[p.storage_path]; return `<a class="ph-item" href="${u || '#'}" target="_blank" rel="noopener">${u ? `<img src="${u}" alt="" loading="lazy">` : '<span class="muted">تعذر فتح الصورة</span>'}<span>${esc(staffName(p.uploaded_by) || 'غير معروف')} · ${fmt(p.created_at)}</span></a>`; }).join('')}</div><p class="muted">الصور محفوظة بشكل خاص، والرابط بيفضل شغال ١٠ دقايق بس.</p></div>`;
}
async function photoGalleryInto(el, kind, id) { if (!el) return; const h = await photoGalleryHTML(kind, id); if (h) el.innerHTML = h; }

const fmtD = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
const dayDiff = (d) => Math.round((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
const expInfo = (d) => { if (!d) return null; const n = dayDiff(d); if (n < 0) return { cls: 'ams-exp', txt: 'منتهي من ' + Math.abs(n) + ' يوم' }; if (n <= 30) return { cls: 'ams-soon', txt: n === 0 ? 'ينتهي اليوم' : 'قرب الانتهاء (' + n + ' يوم)' }; return null; };
const isOk = (s) => s === 'موجود' || s === 'يعمل';
const onCrew = (x, id) => !!(id && (x.nurse_id === id || x.doctor_id === id || x.driver_id === id));
const myVehicles = () => {
  const r = S.me.role;
  if (['nurse', 'doctor'].includes(r)) return S.vehicles.filter((x) => onCrew(x, S.me.id));
  return S.vehicles;
};
const canEditInv = (x) => {
  const r = S.me.role;
  if (['gm', 'ceo'].includes(r)) return true;
  return ['nurse', 'doctor'].includes(r) && onCrew(x, S.me.id);
};
const catOf = (id) => S.cat.find((c) => c.id === id) || {};
const itemName = (r) => (r.is_custom ? (r.custom_name || 'صنف مضاف') : (catOf(r.catalog_id).name || 'صنف'));
const itemCat = (r) => (r.is_custom ? (r.cat || 'مستهلك') : (catOf(r.catalog_id).category || 'مستهلك'));
const itemOrd = (r) => (r.is_custom ? 900 : (catOf(r.catalog_id).ord ?? 800));
const stOpts = (r) => (itemCat(r) === 'جهاز' ? ['يعمل', 'لا يعمل'] : ['موجود', 'غير موجود']);
const stateBadge = (st) => `<span class="ams-badge ${isOk(st) ? 'ams-ready' : 'ams-notready'}">${esc(st)}</span>`;

async function loadVi(vid) {
  const { data, error } = await sb.from('vehicle_items').select('*').eq('vehicle_id', vid);
  if (error) { S.vi = []; toast('تعذر تحميل العهدة: ' + error.message); return []; }
  S.vi = (data || []).sort((a, b) => itemOrd(a) - itemOrd(b) || itemName(a).localeCompare(itemName(b), 'ar'));
  return S.vi;
}

function invRow(r, editable) {
  const e = expInfo(r.expiry);
  const nm = `${r.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${itemOrd(r) < 800 ? itemOrd(r) + '. ' : ''}${esc(itemName(r))}`;
  return `<button class="ams-item ${isOk(r.state) ? 'on' : 'off'}" ${editable ? `data-vi="${r.id}"` : 'disabled'}>
      <b>${nm}</b>
      <span>${stateBadge(r.state)}${r.qty != null ? ` <span class="ams-code">×${r.qty}${r.unit ? ' ' + esc(r.unit) : ''}</span>` : ''}</span>
      <span class="ams-dates">${r.expiry ? `<span class="${e ? e.cls : 'muted'}">صلاحية: ${esc(fmtD(r.expiry))}${e ? ' - ' + e.txt : ''}</span>` : '<span class="muted">بدون صلاحية مسجلة</span>'}${r.checked_on ? ` · <span class="muted">آخر جرد: ${esc(fmtD(r.checked_on))}</span>` : ''}</span>
    </button>`;
}

function invTable(rows, editable) {
  if (!rows.length) return '<p class="muted">لا أصناف بعد.</p>';
  const byCat = {};
  rows.forEach((r) => { const k = itemCat(r); (byCat[k] ||= []).push(r); });
  return ['جهاز', 'مستهلك', 'دواء', 'محلول', 'مضافة'].filter((k) => byCat[k]).map((k) => `<h4 style="margin:14px 0 6px">${k === 'مضافة' ? 'أصناف مضافة' : k} (${byCat[k].length})</h4>
    <div class="ams-items">${byCat[k].map((r) => invRow(r, editable)).join('')}</div>`).join('');
}

async function invV(v) {
  const vs = myVehicles();
  if (!S.ivid || !vs.some((a) => a.id === S.ivid)) S.ivid = vs[0]?.id || null;
  const x = vs.find((a) => a.id === S.ivid);
  const editable = !!x && canEditInv(x);
  v.innerHTML = `<h2 class="ams-h">العهدة - Ambulance Check List</h2>
    ${vs.length > 12 ? `<label class="ams-mv">السيارة<select id="ivsel">${vs.map((a) => `<option value="${a.id}" ${a.id === S.ivid ? 'selected' : ''}>${esc(a.name)}${a.site_id ? ' - ' + esc(siteName(a.site_id)) : ''}</option>`).join('')}</select></label>` : `<div class="ams-chips" style="margin-bottom:10px">${vs.map((a) => `<button class="ams-code" data-sel="${a.id}" style="${a.id === S.ivid ? 'background:#12326b;color:#fff' : ''}">${esc(a.name)}</button>`).join('') || '<span class="muted">لا سيارات</span>'}</div>`}
    ${x ? '<div class="ams-card" id="invcard"><p class="muted">جاري تحميل العهدة...</p></div>' : '<div class="ams-card muted">لا سيارات متاحة لحسابك</div>'}`;
  v.querySelectorAll('[data-sel]').forEach((b) => b.onclick = () => { S.ivid = b.dataset.sel; render(); });
  const ivsel = v.querySelector('#ivsel'); if (ivsel) ivsel.onchange = () => { S.ivid = ivsel.value; render(); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const card = v.querySelector('#invcard'); if (!card) return;
  const ok = rows.filter((r) => isOk(r.state)).length;
  const exp = rows.filter((r) => r.expiry && dayDiff(r.expiry) < 0).length;
  const soon = rows.filter((r) => r.expiry && dayDiff(r.expiry) >= 0 && dayDiff(r.expiry) <= 30).length;
  card.innerHTML = `<div class="ams-row"><h3>${esc(x.name)} <span class="muted">${esc(siteName(x.site_id))}</span></h3><span class="ams-code">${ok} من ${rows.length}</span></div>
    ${exp ? `<p class="ams-exp">⚠️ ${exp} صنف منتهي الصلاحية</p>` : ''}${soon ? `<p class="ams-soon">⏳ ${soon} صنف قرب انتهاء الصلاحية</p>` : ''}
    <p class="muted">اضغط على أي صنف لتسجيل حالته وكميته وتاريخ صلاحيته.</p>
    <div class="ams-filters" style="grid-template-columns:1fr"><input id="iq" placeholder="بحث باسم الصنف" value="${esc(S.invQ || '')}"><span id="ibusy" class="muted" style="font-size:12px"></span></div>
    ${editable ? '<div class="ams-row" style="gap:8px;margin:6px 0 10px"><button class="ams-btn sm" id="invadd">+ إضافة صنف للسيارة</button><button class="ams-btn sm ghost" id="invall">تحديد الكل موجود</button></div>' : ''}
    ${invTable(rows.filter((r) => !S.invQ || hitQ(S.invQ, itemName(r))), editable)}`;
  const igo = debounce((val, pos) => { S.invQ = val; invV(v); const n2 = document.querySelector('#iq'); if (n2) { n2.focus(); n2.setSelectionRange(pos, pos); } });
  card.querySelector('#iq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = card.querySelector('#ibusy'); if (b) b.textContent = 'بيدور...'; igo(val, pos); };
  if (!editable) return;
  card.querySelector('#invadd').onclick = () => addItemModal(x);
  card.querySelector('#invall').onclick = async () => {
    const bad = rows.filter((r) => !isOk(r.state));
    if (!bad.length) return toast('كل الأصناف مسجلة موجودة');
    const now = new Date().toISOString();
    const dev = bad.filter((r) => stOpts(r)[0] === 'يعمل').map((r) => r.id);
    const oth = bad.filter((r) => stOpts(r)[0] === 'موجود').map((r) => r.id);
    if (dev.length) { const { error } = await sb.from('vehicle_items').update({ state: 'يعمل', checked_on: today(), updated_at: now }).in('id', dev); if (error) return toast('تعذر الحفظ: ' + error.message); }
    if (oth.length) { const { error } = await sb.from('vehicle_items').update({ state: 'موجود', checked_on: today(), updated_at: now }).in('id', oth); if (error) return toast('تعذر الحفظ: ' + error.message); }
    toast('تم تحديد ' + bad.length + ' صنف كموجود'); await loadAll(); render();
  };
  card.querySelectorAll('[data-vi]').forEach((b) => b.onclick = () => itemModal(b.dataset.vi, x));
}

function itemModal(viId, veh) {
  const r0 = S.vi.find((a) => a.id === viId); if (!r0) return;
  const opts = stOpts(r0);
  const m = modal(`<h3>${esc(itemName(r0))} - ${esc(veh.name)}</h3>
    <label>الحالة<select id="is">${opts.map((o) => `<option ${r0.state === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    ${r0.is_custom ? `<label>اسم الصنف<input id="ix" value="${esc(r0.custom_name || '')}"></label><label>النوع<select id="icat">${CAT_AR.map((k) => `<option ${itemCat(r0) === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>` : ''}
    <div class="ams-form2"><label>الكمية<input id="iq" type="number" min="0" value="${r0.qty ?? ''}"></label><label>الوحدة<input id="iu" value="${esc(r0.unit || '')}" placeholder="عدد / علبة / أمبول"></label></div>
    <div class="ams-form2"><label>تاريخ الصلاحية<input id="ie" type="date" value="${r0.expiry || ''}"></label><label>تاريخ آخر جرد<input id="ick" type="date" value="${r0.checked_on || today()}"></label></div>
    <label>ملاحظات<input id="in" value="${esc(r0.notes || '')}"></label>
    <div class="ams-row" style="gap:8px;margin-top:8px"><button class="ams-btn" id="iok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>
    ${r0.is_custom ? '<button class="ams-btn red" id="idel" style="margin-top:8px">حذف الصنف المضاف</button>' : ''}`);
  m.querySelector('#iok').onclick = async () => {
    const upd = { state: m.querySelector('#is').value, qty: m.querySelector('#iq').value === '' ? null : Number(m.querySelector('#iq').value), unit: m.querySelector('#iu').value.trim() || null, expiry: m.querySelector('#ie').value || null, checked_on: m.querySelector('#ick').value || null, notes: m.querySelector('#in').value.trim() || null, updated_at: new Date().toISOString() };
    if (r0.is_custom) { upd.custom_name = m.querySelector('#ix').value.trim() || r0.custom_name; upd.cat = m.querySelector('#icat').value; }
    const { error } = await sb.from('vehicle_items').update(upd).eq('id', viId);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    m.remove(); toast('تم الحفظ'); await loadAll(); render();
  };
  if (r0.is_custom) m.querySelector('#idel').onclick = async () => {
    const b = m.querySelector('#idel');
    if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'متأكد؟ اضغط تاني للحذف'; return; }
    const { error } = await sb.from('vehicle_items').delete().eq('id', viId);
    if (error) return toast('تعذر الحذف: ' + error.message);
    m.remove(); toast('تم حذف الصنف'); await loadAll(); render();
  };
}

function addItemModal(veh) {
  const m = modal(`<h3>إضافة صنف - ${esc(veh.name)}</h3>
    <label>اسم الصنف<input id="an" placeholder="مثال: أمبول أتروبين"></label>
    <div class="ams-form2"><label>الكمية<input id="aq" type="number" min="0" value="1"></label><label>الوحدة<input id="au" placeholder="عدد / علبة / أمبول"></label></div>
    <label>النوع<select id="ac">${CAT_AR.map((k) => `<option ${k === 'مستهلك' ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label>تاريخ الصلاحية (اختياري)<input id="ae" type="date"></label>
    <p class="muted">الصنف المضاف يخص هذه السيارة لوحدها، ومش بيغيّر كتالوج الأصناف.</p>
    <div class="ams-row" style="gap:8px"><button class="ams-btn" id="aok">إضافة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
  m.querySelector('#aok').onclick = async () => {
    const name = m.querySelector('#an').value.trim(); if (!name) return toast('اكتب اسم الصنف');
    const cat = m.querySelector('#ac').value;
    const { error } = await sb.from('vehicle_items').insert({ vehicle_id: veh.id, catalog_id: null, is_custom: true, custom_name: name, cat, unit: m.querySelector('#au').value.trim() || null, qty: m.querySelector('#aq').value === '' ? null : Number(m.querySelector('#aq').value), expiry: m.querySelector('#ae').value || null, state: cat === 'جهاز' ? 'يعمل' : 'موجود', checked_on: today() });
    if (error) return toast('تعذر الإضافة: ' + error.message);
    m.remove(); toast('تمت الإضافة'); await loadAll(); render();
  };
}

function catV(v) {
  const r = S.me.role;
  if (r !== 'gm' && r !== 'ceo') return invV(v);
  v.innerHTML = `<h2 class="ams-h">كتالوج الأصناف (${S.cat.length})</h2>
    <p class="muted">الكمية القياسية لكل صنف. كل سيارة تبدأ بها وتقدر تختلف بعد كده.</p>
    <div class="ams-card"><div style="max-height:520px;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead><tr style="background:#f4f8ff;position:sticky;top:0"><th style="padding:6px">#</th><th style="padding:6px;text-align:right">الصنف</th><th style="padding:6px">النوع</th><th style="padding:6px">الكمية القياسية</th><th style="padding:6px">نشط</th><th style="padding:6px"></th></tr></thead>
      <tbody>${S.cat.map((c) => `<tr style="border-top:1px solid #eef3fa"><td style="padding:5px">${c.ord}</td>
        <td style="padding:5px"><input data-n="${c.id}" value="${esc(c.name)}" style="width:100%;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><select data-c="${c.id}" style="font:inherit;padding:4px">${CAT_AR.map((k) => `<option ${c.category === k ? 'selected' : ''}>${k}</option>`).join('')}</select></td>
        <td style="padding:5px"><input data-q="${c.id}" type="number" min="0" value="${c.std_qty}" style="width:70px;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><input data-a="${c.id}" type="checkbox" ${c.active ? 'checked' : ''}></td><td style="padding:5px"><button class="ams-btn sm ghost" data-arch="item" data-id="${c.id}">🗄️</button></td></tr>`).join('')}</tbody></table></div>
      <button class="ams-btn" id="csave" style="margin-top:10px">حفظ التعديلات</button></div>`;
  v.querySelector('#csave').onclick = async () => {
    const btn = v.querySelector('#csave'); btn.disabled = true;
    let n = 0;
    for (const c of S.cat) {
      const name = v.querySelector(`[data-n="${c.id}"]`).value.trim() || c.name;
      const category = v.querySelector(`[data-c="${c.id}"]`).value;
      const std_qty = Number(v.querySelector(`[data-q="${c.id}"]`).value || 0);
      const active = v.querySelector(`[data-a="${c.id}"]`).checked;
      if (name === c.name && category === c.category && std_qty === c.std_qty && active === c.active) continue;
      const { error } = await sb.from('catalog_items').update({ name, category, std_qty, active }).eq('id', c.id);
      if (error) { toast('تعذر حفظ ' + c.name + ': ' + error.message); btn.disabled = false; return; }
      n++;
    }
    toast(n ? 'تم حفظ ' + n + ' تعديل' : 'مفيش تعديلات');
    await loadAll(); render();
  };
}

function faultModal(x) {
 const m = modal(`<h3>تسجيل عطل - ${esc(x.name)}</h3><label>وصف العطل<textarea id="fd" rows="3" placeholder="مثال: الفرامل لا تعمل"></textarea></label><label>الخطورة<select id="fv"><option value="major">جسيم (السيارة غير جاهزة)</option><option value="minor">بسيط</option></select></label><button class="ams-btn red" id="fok">تسجيل العطل</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
 m.querySelector('#fok').onclick = async () => { const d = m.querySelector('#fd').value.trim(); if (!d) return toast('اكتب وصف العطل');
  const { error } = await sb.from('faults').insert({ vehicle_id: x.id, description: d, severity: m.querySelector('#fv').value }); if (error) return toast('تعذر التسجيل: ' + error.message);
  m.remove(); toast('تم تسجيل العطل'); await loadAll(); render(); };
}
function sitesV(v) {
 const canManage = ['gm', 'ceo'].includes(S.me.role);
 const vsOf = (id) => S.vehicles.filter((x) => x.site_id === id);
 v.innerHTML = `<h2 class="ams-h">البريمات (${S.sites.length})</h2>${canManage ? '<div class="ams-card"><h3>إضافة بريمة جديدة</h3><div class="ams-form2"><label>اسم البريمة<input id="ns" placeholder="مثال: بريمة 2"></label><button class="ams-btn" id="ad">إضافة بريمة</button></div><p class="muted">بعد إضافة البريمة تقدر تنقل لها السيارات من تبويب السيارات، وتضيف له الفريق من تبويب الموظفون.</p></div>' : ''}
 <div class="ams-cards">${S.sites.map((s) => { const vs = vsOf(s.id); const withCrew = vs.filter((x) => crewFull(x)).length; return `<div class="ams-card"><div class="ams-row"><b>📍 ${esc(s.name)}</b><span class="ams-code">${vs.length} سيارة</span></div><p class="muted">👥 طواقم كاملة: ${withCrew} من ${vs.length}</p><div class="ams-chips">${vs.map((x) => `<span class="ams-code" style="cursor:pointer" data-v="${x.id}">${esc(x.name)}</span>`).join('') || '<span class="muted">لا سيارات</span>'}</div>${canManage ? `<div class="ams-row" style="margin-top:10px"><button class="ams-btn sm ghost" data-rn="${s.id}">تعديل الاسم</button><button class="ams-btn sm ghost" data-arch="site" data-id="${s.id}">🗄️ إيقاف</button></div>` : ''}</div>`; }).join('') || '<div class="ams-card muted">لم تضف بريمات بعد</div>'}</div>`;
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.page = 'vehicles'; S.vid = b.dataset.v; render(); });
 if (canManage) {
  $('#ad').onclick = async () => { const n = $('#ns').value.trim(); if (!n) return toast('اكتب اسم البريمة'); const b = $('#ad'); b.disabled = true; const { error } = await sb.from('sites').insert({ name: n }); if (error) { b.disabled = false; return toast('تعذر الإضافة: ' + error.message); } toast('تمت إضافة البريمة'); await loadAll(); render(); };
  v.querySelectorAll('[data-rn]').forEach((b) => b.onclick = () => {
   const st = S.sites.find((x) => x.id === b.dataset.rn);
   const m = modal(`<h3>تعديل اسم البريمة</h3><label>الاسم<input id="rn2" value="${esc(st.name)}"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="rok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
   m.querySelector('#rok').onclick = async () => { const n = m.querySelector('#rn2').value.trim(); if (!n) return toast('اكتب الاسم'); const { error } = await sb.from('sites').update({ name: n }).eq('id', st.id); if (error) return toast('تعذر الحفظ: ' + error.message); m.remove(); toast('تم تعديل الاسم'); await loadAll(); render(); };
  });
 }
}

function faultsV(v) {
 const r = S.me.role, mgr = ['gm', 'maint'].includes(r); const open = S.faults.filter((f) => f.status !== 'resolved'), done = S.faults.filter((f) => f.status === 'resolved');
 const row = (f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<div class="ams-card"><div class="ams-row"><b>${esc(x?.name)} <span class="muted">${esc(siteName(x?.site_id))}</span></b><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span></div><p>${esc(f.description)}</p><p class="muted">${FST[f.status]} - ${fmt(f.created_at)} - بلغ: ${esc(staffName(f.reported_by) || ROLE[f.reporter_role] || '-')}</p>${mgr && f.status !== 'resolved' ? `<div class="ams-row"><button class="ams-btn sm ghost" data-ip="${f.id}">جاري الإصلاح</button><button class="ams-btn sm" data-rs="${f.id}">تم الإصلاح</button></div>` : ''}</div>`; };
 v.innerHTML = `<h2 class="ams-h">${mgr ? 'قائمة الصيانة' : 'الأعطال'} (${open.length} مفتوح)</h2>${open.map(row).join('') || '<div class="ams-card muted">لا توجد أعطال مفتوحة</div>'}${done.length ? `<h3>تم إصلاحها</h3>${done.slice(0, 20).map(row).join('')}` : ''}`;
 v.querySelectorAll('[data-ip]').forEach((b) => b.onclick = async () => { await sb.from('faults').update({ status: 'in_progress' }).eq('id', b.dataset.ip); const f = S.faults.find((a) => a.id === b.dataset.ip); await sb.from('vehicles').update({ status: 'UNDER MAINTENANCE' }).eq('id', f.vehicle_id); await loadAll(); render(); });
 v.querySelectorAll('[data-rs]').forEach((b) => b.onclick = () => { const f = S.faults.find((a) => a.id === b.dataset.rs); const x = S.vehicles.find((a) => a.id === f.vehicle_id);
  const m = modal(`<h3>إغلاق العطل - ${esc(x.name)}</h3><label>ملاحظة الإصلاح<textarea id="rn" rows="2"></textarea></label><label>حالة السيارة بعد الإصلاح<select id="rs"><option value="READY">جاهزة للتشغيل</option><option value="PENDING">قيد الاستكمال (تحتاج إعادة فحص)</option></select></label><button class="ams-btn" id="ok">تأكيد</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
  m.querySelector('#ok').onclick = async () => { await sb.from('faults').update({ status: 'resolved', resolution: m.querySelector('#rn').value, resolved_at: new Date().toISOString() }).eq('id', f.id);
   const still = S.faults.some((a) => a.vehicle_id === f.vehicle_id && a.id !== f.id && a.status !== 'resolved' && a.severity === 'major');
   await sb.from('vehicles').update({ status: still ? 'NOT READY' : m.querySelector('#rs').value, updated_at: new Date().toISOString() }).eq('id', f.vehicle_id); m.remove(); toast('تم إغلاق العطل'); await loadAll(); render(); }; });
}
function inspCalc(ans, shortages) {
  const why = []; let crit = 0, warn = 0;
  INSP7.forEach((i) => { if (i.jard) return; if (ans[i.id] === 'لا') { why.push(i.t); if (i.crit) crit++; else warn++; } });
  if (shortages > 0) { why.push('نواقص في الجرد: ' + shortages + ' صنف'); crit++; }
  return { status: crit ? 'PENDING' : warn ? 'WARNING' : 'READY', why };
}

async function inspectV(v) {
  const r = S.me.role;
  let vs = S.vehicles;
  if (['nurse', 'doctor'].includes(r)) vs = vs.filter((x) => onCrew(x, S.me.id));
  if (['nurse', 'doctor'].includes(r) && !vs.length) { v.innerHTML = '<h2 class="ams-h">الفحص</h2><div class="ams-card">مش متعين على سيارة لسه. لما المدير يحطك على سيارة هتلاقيها هنا.</div>'; return; }
  const ans = S.ans || (S.ans = {});
  const x = vs.find((a) => a.id === S.ivSel);
  v.innerHTML = `<h2 class="ams-h">فحص التسليم والتسلّم</h2>
    <label class="ams-mv">السيارة${['nurse', 'doctor'].includes(r) ? ' (سيارات بريمتك فقط)' : ''}<select id="iv"><option value="">اختر السيارة</option>${vs.map((a) => `<option value="${a.id}" ${S.ivSel === a.id ? 'selected' : ''}>${esc(a.name)} - ${esc(siteName(a.site_id))}</option>`).join('')}</select></label>
    <div id="ck">${x ? '<div class="ams-card muted">جاري تحميل العهدة...</div>' : '<div class="ams-card muted">اختر السيارة عشان تبدأ الفحص.</div>'}</div>`;
  $('#iv').onchange = (e) => { S.ivSel = e.target.value; S.ans = {}; S.jopen = 0; inspectV(v); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const ck = v.querySelector('#ck'); if (!ck) return;
  const shorts = () => S.vi.filter((q) => !isOk(q.state)).length;
  const jRow = (q) => {
    const o = stOpts(q);
    return `<div class="ams-jrow" data-jr="${q.id}"><span class="jn">${q.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${esc(itemName(q))}${q.qty != null ? ` <span class="ams-code">×${q.qty}</span>` : ''}</span>
      <span class="yn"><button data-js="${q.id}" data-v="${o[0]}" class="${isOk(q.state) ? 'ony' : ''}">${o[0]}</button><button data-js="${q.id}" data-v="${o[1]}" class="${isOk(q.state) ? '' : 'onn'}">${o[1]}</button></span>
      <input type="date" data-je="${q.id}" value="${q.expiry || ''}" aria-label="تاريخ الصلاحية"></div>`;
  };
  ck.innerHTML = `<div class="ams-card"><h3>بنود النموذج</h3>
      ${INSP7.map((i) => {
        if (i.jard) return `<div class="ams-item"><span>${esc(i.t)}<em>*</em></span><span class="yn" id="jans"></span></div>`;
        const a = ans[i.id] || 'نعم';
        return `<div class="ams-item"><span>${esc(i.t)}${i.crit ? '<em>*</em>' : ''}</span><span class="yn"><button data-y="${i.id}" class="${a === 'نعم' ? 'ony' : ''}">نعم</button><button data-n="${i.id}" class="${a === 'لا' ? 'onn' : ''}">لا</button></span></div>`;
      }).join('')}</div>
    <div class="ams-card"><div class="ams-row"><h3>الجرد <span id="jcnt"></span></h3><button class="ams-btn sm ghost" id="jtog">${S.jopen ? 'إغلاق الجرد' : 'فتح الجرد'}</button></div>
      <p class="muted" id="jshort"></p>
      ${S.jopen ? `<div class="ams-jlist">${S.vi.map(jRow).join('')}</div>` : ''}</div>
    <div class="ams-card ams-result" id="rs"></div>
    <label class="ams-mv" style="max-width:none">ملاحظات<textarea id="nt" rows="2"></textarea></label>
    ${photoPicker()}
    <button class="ams-btn big" id="sub">حفظ الفحص</button>`;
  const ph = []; photoBind(ck, ph);
  const counts = () => {
    const sh = shorts();
    ck.querySelector('#jcnt').textContent = `(${S.vi.length - sh} من ${S.vi.length})`;
    ck.querySelector('#jshort').textContent = sh ? 'النواقص: ' + S.vi.filter((q) => !isOk(q.state)).map((q) => itemName(q)).slice(0, 10).join('، ') : 'مفيش نواقص';
    ck.querySelector('#jans').innerHTML = stateBadge(sh ? 'غير موجود' : 'موجود');
    const c = inspCalc(ans, sh);
    ck.querySelector('#rs').innerHTML = `<h3>النتيجة المتوقعة: ${badge(c.status)}</h3>${c.why.length ? `<ul>${c.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="muted">كل البنود نعم</p>'}`;
  };
  counts();
  ck.querySelectorAll('[data-y]').forEach((b) => b.onclick = () => { ans[b.dataset.y] = 'نعم'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.y ? 'ony' : ''); counts(); });
  ck.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { ans[b.dataset.n] = 'لا'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.n ? 'onn' : ''); counts(); });
  ck.querySelector('#jtog').onclick = () => { S.jopen = S.jopen ? 0 : 1; inspectV(v); };
  ck.querySelectorAll('[data-js]').forEach((b) => b.onclick = async () => {
    const id = b.dataset.js, val = b.dataset.v;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ state: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    row.state = val; row.checked_on = today();
    const jr = ck.querySelector(`[data-jr="${id}"]`);
    jr.querySelectorAll('[data-js]').forEach((bb) => { bb.className = bb.dataset.v === val ? (isOk(val) ? 'ony' : 'onn') : ''; });
    counts();
  });
  ck.querySelectorAll('[data-je]').forEach((inp) => inp.onchange = async () => {
    const id = inp.dataset.je, val = inp.value || null;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ expiry: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر حفظ الصلاحية: ' + error.message);
    row.expiry = val; row.checked_on = today(); toast('تم حفظ تاريخ الصلاحية');
  });
  ck.querySelector('#sub').onclick = async () => {
    const sh = shorts(); const c = inspCalc(ans, sh);
    const btn = ck.querySelector('#sub'); btn.disabled = true;
    const itemsAns = {};
    INSP7.forEach((i) => { itemsAns[i.id] = i.jard ? (sh ? 'لا' : 'نعم') : (ans[i.id] || 'نعم'); });
    const snap = S.vi.map((q) => ({ name: itemName(q), state: q.state, qty: q.qty, expiry: q.expiry }));
    const notes = (ck.querySelector('#nt').value || '').trim();
    const { data: ins, error } = await sb.from('inspections').insert({ vehicle_id: x.id, kind: 'handover', inspector: S.me.id, items: itemsAns, result: c.status, notes: notes + (sh ? (notes ? ' | ' : '') + 'نواقص: ' + sh + ' صنف' : ''), jard: snap }).select().single();
    if (error) { btn.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
    if (ph.length) { btn.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('inspection', ins.id, ph); toast(n ? `تم حفظ الفحص ورفع ${n} صورة` : 'تم حفظ الفحص، لكن الصور لم ترفع'); } else toast('تم حفظ الفحص');
    S.ans = {}; S.ivSel = ''; S.jopen = 0; await loadAll(); S.page = 'vehicles'; render();
  };
}

const emptyCard = (t, sub, act) => `<div class="ams-card empty-card"><div class="eic">🔍</div><b>${t}</b><p class="muted">${sub}</p>${act || ''}</div>`;
function editStaff(p, after) {
 const pv = privOf(p.id); const canRole = ['gm', 'ceo'].includes(S.me.role);
 const m = modal(`<h3>تعديل بيانات ${esc(p.full_name || p.username)}</h3><div class="ams-form2">
  <label>الاسم<input id="ef" value="${esc(p.full_name || '')}"></label>
  <label>رقم الهاتف<input id="ep" value="${esc(pv.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></label>
  <label>الرقم القومي<input id="ei" value="${esc(pv.national_id || '')}" inputmode="numeric" placeholder="14 رقم"></label>
  ${canRole ? `<label>الوظيفة<select id="er">${['nurse', 'doctor', 'driver'].map((r) => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label>` : ''}
  <label>البريمة<select id="es"><option value="">بدون بريمة</option>${S.sites.map((x) => `<option value="${x.id}" ${p.site_id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
 </div><p class="muted">رقم الهاتف والرقم القومي بيشوفهم المدير العام ومدير عام الشركة ومدير قسم الموظف بس.</p>
 <div class="ams-row" style="margin-top:12px"><button class="ams-btn" id="eok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#eok').onclick = async () => {
  const name = m.querySelector('#ef').value.trim(); if (!name) return toast('اكتب الاسم');
  const b = m.querySelector('#eok'); b.disabled = true;
  const up = { full_name: name, site_id: m.querySelector('#es').value || null }; if (canRole) up.role = m.querySelector('#er').value;
  const { error } = await sb.from('profiles').update(up).eq('id', p.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  const { error: e2 } = await sb.from('staff_private').upsert({ profile_id: p.id, phone: m.querySelector('#ep').value.trim() || null, national_id: m.querySelector('#ei').value.trim() || null, updated_at: new Date().toISOString() });
  if (e2) { b.disabled = false; return toast('تعذر حفظ الهاتف والرقم القومي: ' + e2.message); }
  m.remove(); toast('تم الحفظ'); await loadAll(); after();
 };
}
const staffLine = (p) => `<p class="muted">📞 ${esc(privOf(p.id).phone || 'غير مسجل')} · 🆔 ${esc(privOf(p.id).national_id || 'غير مسجل')}</p>`;

function teamV(v) {
 const all = S.staff || [];
 const isMgr = (p) => ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(p.role);
 const cur = S.teamTab || 'all', q = S.teamQ || '';
 const cnt = (r) => all.filter((p) => p.role === r).length;
 const canEdit = ['gm', 'ceo'].includes(S.me.role);
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = all.filter((p) => {
  if (cur === 'mgr') { if (!isMgr(p)) return false; } else if (cur !== 'all' && p.role !== cur) return false;
  return !q || hitQ(q, ...hay(p));
 }).sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || ''), 'ar'));
 const tabs = [['all', 'الكل'], ['doctor', 'الأطباء'], ['nurse', 'التمريض'], ['driver', 'السائقين'], ['mgr', 'الإدارة']];
 v.innerHTML = `<h2 class="ams-h">الموظفون (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">👨‍⚕️ الأطباء <b>${cnt('doctor')}</b></div>
  <div class="team-chip">💉 التمريض <b>${cnt('nurse')}</b></div>
  <div class="team-chip">🚑 السائقون <b>${cnt('driver')}</b></div>
  <div class="team-chip">🗂️ الإدارة <b>${all.filter(isMgr).length}</b></div>
 </div>
 <div class="team-tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${cur === k ? 'on' : ''}">${t}</button>`).join('')}</div>
 <div class="ams-filters" style="grid-template-columns:1fr"><input id="tq" placeholder="بحث بالاسم أو الرقم الوظيفي أو الهاتف أو الرقم القومي" value="${esc(S.teamQ || '')}"><span id="tbusy" class="muted" style="font-size:12px"></span></div>
 ${canEdit ? `<div class="ams-card"><h3>إضافة مستخدم جديد</h3><div class="ams-form2">
   <label>الوظيفة<select id="nr"><option value="doctor">طبيب</option><option value="nurse">ممرض</option><option value="driver">سائق</option></select></label>
   <label>الاسم<input id="nn" placeholder="اسم الموظف"></label>
   <label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label>
   <label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label>
   <label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label>
   <label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
   <button class="ams-btn" id="na">إنشاء الحساب</button></div>
   <p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور يظهران مرة واحدة بعد الإنشاء، سلمهما للموظف.</p></div>
   <div class="ams-card"><h3>استيراد الموظفين من ملف</h3><p class="muted">ارفع ملف Excel أو CSV فيه الأسماء والوظائف (وكمان الهاتف والرقم القومي والبريمة لو موجودين). هتشوف مراجعة لكل صف قبل إنشاء أي حساب، والصفوف اللي فيها مشكلة مش هتتنشئ. والبريمة اللي مش موجودة بتتعمل تلقائي.</p><div class="ams-form2"><label>الملف<input type="file" id="impfile" accept=".xlsx,.xls,.csv"></label><button class="ams-btn" id="impgo">مراجعة الملف</button></div><p class="muted">بعد الإنشاء هينزل ملف فيه الرقم الوظيفي وكلمة المرور لكل واحد، وكلمات المرور مش هتظهر على الشاشة.</p></div>` : ''}
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name || p.username)}</b><span class="ams-badge ams-pend">${ROLE[p.role] || p.role}</span></div>
   <p class="muted">الرقم الوظيفي (للدخول): <span class="ams-code">${esc(p.username || '')}</span></p>
   ${staffLine(p)}
   <p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}${crewOf(p) ? ' · 🚑 ' + esc(crewOf(p)) : ''}</p>
   ${canEdit && !isMgr(p) ? `<div class="ams-row" style="margin-top:6px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:170px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select data-pr="${p.id}" style="max-width:130px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="nurse" ${p.role === 'nurse' ? 'selected' : ''}>ممرض</option><option value="doctor" ${p.role === 'doctor' ? 'selected' : ''}>طبيب</option><option value="driver" ${p.role === 'driver' ? 'selected' : ''}>سائق</option></select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">كلمة مرور جديدة</button><button class="ams-btn sm ghost" data-arch="staff" data-id="${p.id}">🗄️ إيقاف</button></div>` : ''}
 </div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم وظيفي أو رقم هاتف.', '<button class="ams-btn sm ghost" id="tclear">مسح البحث</button>') : emptyCard('مفيش حد في القسم ده', 'اختار قسم تاني من فوق، أو ضيف موظف جديد من الخانة اللي فوق.'))}</div>`;
 v.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.teamTab = b.dataset.t; teamV(v); });
 const tgo = debounce((val, pos) => { S.teamQ = val; teamV(v); const n = $('#tq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#tq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#tbusy'); if (b) b.textContent = 'بيدور...'; tgo(val, pos); };
 if ($('#tclear')) $('#tclear').onclick = () => { S.teamQ = ''; teamV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم تحديث البريمة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-pr]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ role: s.value }).eq('id', s.dataset.pr); if (error) return toast('تعذر تغيير الوظيفة: ' + error.message); toast('تم تغيير الوظيفة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(all.find((x) => x.id === b.dataset.ed), () => teamV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم إنشاء الحساب</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمهما للموظف الآن.</p><button class="ams-btn" data-close="1">تم</button>`);
 if ($('#impgo')) $('#impgo').onclick = async () => { const f = $('#impfile').files[0]; if (!f) return toast('اختار ملف الأول'); $('#impgo').disabled = true; try { await openImport({ file: f, sites: S.sites, staff: S.staff, modal, toast, onDone: async () => { await loadAll(); teamV(v); } }); } catch (e) { toast('تعذر قراءة الملف: ' + e.message); } finally { const b = $('#impgo'); if (b) b.disabled = false; } };
 if ($('#na')) $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { show(await call({ action: 'create', role: $('#nr').value, full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() })); await loadAll(); teamV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

function staffV(v) {
 const roles = MANAGES[S.me.role]; const f = S.siteSel; const mine = S.staff.filter((p) => roles.includes(p.role));
 const q = (S.staffQ || '').toLowerCase();
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = mine.filter((p) => (!f || p.site_id === f) && (!q || hitQ(q, ...hay(p))));
 v.innerHTML = `<h2 class="ams-h">الفريق (${mine.length})</h2><div class="ams-card"><h3>إضافة فرد جديد</h3><div class="ams-form2">${roles.length > 1 ? `<label>الوظيفة<select id="nr">${roles.map((r) => `<option value="${r}">${ROLE[r]}</option>`).join('')}</select></label>` : ''}<label>الاسم<input id="nn" placeholder="اسم الفرد"></label><label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label><label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label><label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label><label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><button class="ams-btn" id="na">إنشاء حساب</button></div><p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور تظهران مرة واحدة بعد الإنشاء، سلمهما للفرد.</p></div>
 <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="fl"><option value="">كل البريمات</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><input id="sq" placeholder="بحث بالاسم أو الهاتف أو الرقم القومي" value="${esc(S.staffQ || '')}"></div>
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name)} <span class="ams-code">${esc(p.username)}</span></b><span class="muted">${ROLE[p.role]}</span></div>${staffLine(p)}<p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}</p><div class="ams-row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:200px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">إعادة تعيين كلمة المرور</button></div></div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم هاتف أو رقم قومي.', '<button class="ams-btn sm ghost" id="sclear">مسح البحث</button>') : emptyCard('مفيش أفراد لسه', 'ضيف أول فرد من الخانة اللي فوق، واختار له بريمة.'))}</div>`;
 $('#fl').onchange = (e) => { S.siteSel = e.target.value; staffV(v); };
 const sgo = debounce((val, pos) => { S.staffQ = val; staffV(v); const n = $('#sq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#sq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#sbusy'); if (b) b.textContent = 'بيدور...'; sgo(val, pos); };
 if ($('#sclear')) $('#sclear').onclick = () => { S.staffQ = ''; staffV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم نقل الفرد'); await loadAll(); staffV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(mine.find((x) => x.id === b.dataset.ed), () => staffV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم بنجاح</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمها للفرد الآن. لن تظهر مرة أخرى.</p><button class="ams-btn" data-close="1">تم</button>`);
 $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { const j = await call({ action: 'create', role: $('#nr') ? $('#nr').value : roles[0], full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() }); show(j); await loadAll(); staffV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

const vName = (id) => (S.vehicles.find((x) => x.id === id) || {}).name || '';
const TA = 'width:100%;font:inherit;padding:10px;border:1px solid #c8d5ea;border-radius:10px;margin-top:6px;box-sizing:border-box';
const caseField = (k, x) => `<p class="muted" style="margin:4px 0"><b>${k}:</b> ${esc(x)}</p>`;
function caseDetailHTML(c) {
 const f = [caseField('اسم الحالة', c.case_name)];
 if (c.national_id) f.push(caseField('الرقم القومي', c.national_id));
 if (c.phone) f.push(caseField('رقم الجوال', c.phone));
 if (c.age) f.push(caseField('السن', c.age));
 if (c.sex) f.push(caseField('النوع', c.sex === 'male' ? 'ذكر' : c.sex === 'female' ? 'أنثى' : c.sex));
 if (c.description) f.push(caseField('وصف الحالة', c.description));
 if (c.diagnosis) f.push(caseField('التشخيص', c.diagnosis));
 if (c.meds) f.push(caseField('الأدوية المصروفة', c.meds));
 if (c.final_report) f.push(caseField('التقرير النهائي', c.final_report));
 f.push(caseField('التاريخ', new Date(c.created_at).toLocaleString('ar-EG')));
 f.push(caseField('البريمة', siteName(c.site_id)));
 if (c.vehicle_id) f.push(caseField('السيارة', vName(c.vehicle_id)));
 return f.join('');
}
const unreadCases = () => (S.cases || []).filter((c) => !(S.reads || new Set()).has(c.id));
async function markCaseRead(id) {
 if (!id) return;
 S.reads = S.reads || new Set();
 if (S.reads.has(id)) return;
 S.reads.add(id);
 const { error } = await sb.from('case_reads').insert({ profile_id: S.me.id, case_id: id });
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعار: ' + error.message);
}
async function markAllCasesRead() {
 const list = unreadCases();
 if (!list.length) return;
 S.reads = S.reads || new Set();
 list.forEach((c) => S.reads.add(c.id));
 const { error } = await sb.from('case_reads').insert(list.map((c) => ({ profile_id: S.me.id, case_id: c.id })));
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعارات: ' + error.message);
}

const VAPID_PUB = 'BGFtSUtI_oFKU7Rq70XnUxupf9ZHQRgaEQpsvSFSjrTxdAG6jm-48M0hcwTwhgwLCMgv6obeoPptMxMUxim0074';
const pushSupported = () => ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const b64ToU8 = (s) => { const pad = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
async function pushReg() { try { return await navigator.serviceWorker.ready; } catch (e) { return null; } }
async function pushState() {
 if (!pushSupported()) return 'unsupported';
 if (Notification.permission === 'denied') return 'denied';
 const reg = await pushReg(); if (!reg) return 'unsupported';
 const sub = await reg.pushManager.getSubscription();
 return (Notification.permission === 'granted' && sub) ? 'on' : 'off';
}
async function enablePush() {
 if (!pushSupported()) return toast('المتصفح ده مش بيدعم الإشعارات');
 const perm = await Notification.requestPermission();
 if (perm !== 'granted') return toast('لازم تسمح بالإشعارات من إعدادات المتصفح');
 const reg = await pushReg(); if (!reg) return toast('الإشعارات مش متاحة دلوقتي');
 let sub = await reg.pushManager.getSubscription();
 if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUB) });
 const j = sub.toJSON();
 const { error } = await sb.from('push_subscriptions').upsert({ profile_id: S.me.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: (navigator.userAgent || '').slice(0, 200) }, { onConflict: 'endpoint' });
 if (error) return toast('تعذر تفعيل الإشعارات: ' + error.message);
 S.pushSt = 'on'; toast('تم تفعيل الإشعارات على الجهاز ده'); render();
}
async function disablePush() {
 const reg = await pushReg(); if (!reg) return;
 const sub = await reg.pushManager.getSubscription();
 if (sub) { const ep = sub.endpoint; await sb.from('push_subscriptions').delete().eq('endpoint', ep); await sub.unsubscribe(); }
 S.pushSt = 'off'; toast('تم إيقاف الإشعارات على الجهاز ده'); render();
}
function pushCard() {
 const st = S.pushSt || 'off';
 if (st === 'on') return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات مفعّلة</h3><button class="ams-btn sm ghost" id="pushoff">إيقاف</button></div><p class="muted">هيوصلك إشعار على الجهاز ده أول ما تتحفظ حالة جديدة.</p></div>`;
 if (st === 'unsupported') return `<div class="ams-card push-card"><h3>🔔 الإشعارات</h3><p class="muted">المتصفح ده مش بيدعم الإشعارات. افتح التطبيق من كروم أو سفاري على الموبايل.</p></div>`;
 if (st === 'denied') return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات</h3><button class="ams-btn sm" id="pushon">تفعيل الإشعارات</button></div><p class="muted">لو الإشعارات مش بتوصل: افتح إعدادات الموقع في المتصفح واسمح بالإشعارات، وبعدها اضغط «تفعيل الإشعارات».</p></div>`;
 if (isIOS() && !isStandalone()) return `<div class="ams-card push-card"><h3>🔔 الإشعارات على الآيفون</h3><p class="muted">لازم تضيف التطبيق للشاشة الرئيسية الأول: من سفاري اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من الأيقونة الجديدة واضغط «تفعيل الإشعارات».</p></div>`;
 return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات</h3><button class="ams-btn sm" id="pushon">تفعيل الإشعارات</button></div><p class="muted">فعّل الإشعارات عشان يوصلك تنبيه بصوت على الموبايل أول ما تتحفظ حالة جديدة، حتى لو التطبيق مقفول. الإشعار مافيهوش بيانات مريض.</p></div>`;
}
function bindPush(v) {
 const on = v.querySelector('#pushon'); if (on) on.onclick = () => { on.disabled = true; enablePush().finally(() => { on.disabled = false; }); };
 const off = v.querySelector('#pushoff'); if (off) off.onclick = () => { off.disabled = true; disablePush().finally(() => { off.disabled = false; }); };
}
async function notifyCase(id) { try { await sb.functions.invoke('send-push', { body: { case_id: id } }); } catch (e) { } }
function notifCard() {
 const list = unreadCases();
 if (!list.length) return '';
 const rows = list.slice(0, 8).map((c) => `<div class="notif-row"><div class="notif-main"><b>حالة جديدة #${esc(c.case_no)}</b><span class="muted">📍 ${esc(siteName(c.site_id || (S.vehicles.find((v) => v.id === c.vehicle_id) || {}).site_id))}${c.vehicle_id ? ' · 🚑 ' + esc(vName(c.vehicle_id)) : ''}</span><small class="muted">${fmt(c.created_at)}${c.created_by ? ' · سجّلها ' + esc(staffName(c.created_by) || 'موظف') : ''}</small></div><button class="ams-btn sm" data-nc="${c.id}">عرض</button></div>`).join('');
 return `<div class="ams-card notif-card"><div class="ams-row"><h3>🔔 إشعارات <span class="notif-badge">${list.length}</span></h3><button class="ams-btn sm ghost" id="nreadall">تحديد الكل كمقروء</button></div><p class="muted">فيه ${list.length} حالة جديدة محتاجة مراجعتك. الإشعار مافيهوش بيانات مريض، افتح الحالة عشان تشوف التفاصيل.</p>${rows}${list.length > 8 ? `<p class="muted">وفيه ${list.length - 8} كمان في تبويب الحالات</p>` : ''}</div>`;
}
function bindNotif(v) {
 v.querySelectorAll('[data-nc]').forEach((b) => b.onclick = async () => { const c = (S.cases || []).find((x) => x.id === b.dataset.nc); if (!c) return; await markCaseRead(c.id); openCase(c); render(); });
 const all = v.querySelector('#nreadall');
 if (all) all.onclick = async () => { await markAllCasesRead(); toast('تم تحديد الإشعارات كمقروءة'); render(); };
}
function openCase(c) {
 markCaseRead(c.id);
 const canClose = c.status === 'open' && (['gm', 'ceo'].includes(S.me.role) || c.created_by === S.me.id);
 const m = modal(`<h3>حالة #${c.case_no}</h3><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span>${caseDetailHTML(c)}${canClose ? `<label>التقرير النهائي<textarea id="fr" rows="4" style="${TA}"></textarea></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="closec">إغلاق الحالة</button></div>` : ''}<div id="phg"></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
 photoGalleryInto(m.querySelector('#phg'), 'case', c.id);
 if (canClose) m.querySelector('#closec').onclick = async () => {
  const fr = m.querySelector('#fr').value.trim();
  if (!fr) return toast('اكتب التقرير النهائي');
  const b = m.querySelector('#closec'); b.disabled = true;
  const { error } = await sb.from('cases').update({ status: 'closed', final_report: fr, closed_at: new Date().toISOString() }).eq('id', c.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  m.remove(); toast('تم إغلاق الحالة'); await loadAll(); render();
 };
}
function newCase() {
 const mySite = S.me.site_id || '';
 const canPick = ['gm', 'ceo'].includes(S.me.role);
 const vehOf = (siteId) => S.vehicles.filter((x) => !siteId || x.site_id === siteId);
 const vopts = (siteId) => vehOf(siteId).map((x) => `<option value="${x.id}">${esc(x.name)}${x.plate ? ' - ' + esc(x.plate) : ''}</option>`).join('');
 const m = modal(`<h3>حالة جديدة</h3><div class="ams-form2">
  <label>اسم الحالة<input id="cn"></label>
  <label>الرقم القومي<input id="cid" inputmode="numeric"></label>
  <label>رقم الجوال<input id="cph" inputmode="tel"></label>
  <label>السن<input id="ca" type="number" min="0" max="130"></label>
  <label>النوع<select id="cs"><option value="">غير محدد</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
  ${canPick ? `<label>البريمة<select id="csite"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${mySite === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
  <label>السيارة<select id="cv"><option value="">بدون</option>${vopts(mySite)}</select></label>
 </div>
 <label>وصف الحالة<textarea id="cd" rows="3" style="${TA}"></textarea></label>
 <label>التشخيص أثناء النقل<textarea id="cdx" rows="2" style="${TA}"></textarea></label>
 <label>الأدوية المصروفة<textarea id="cm" rows="2" style="${TA}"></textarea></label>
 <p class="muted">الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة ومديري البريمة والمدير العام، ومش بيظهروا في التقارير.</p>
 ${photoPicker()}
 <div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="csave">حفظ الحالة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 if (canPick && m.querySelector('#csite')) m.querySelector('#csite').onchange = (e) => { const cv = m.querySelector('#cv'); cv.innerHTML = '<option value="">بدون</option>' + vopts(e.target.value); };
 const ph = []; photoBind(m, ph);
 m.querySelector('#csave').onclick = async () => {
  const name = m.querySelector('#cn').value.trim();
  if (!name) return toast('اكتب اسم الحالة');
  const age = m.querySelector('#ca').value, b = m.querySelector('#csave'); b.disabled = true;
  const site = canPick ? (m.querySelector('#csite') ? m.querySelector('#csite').value : mySite) : mySite;
  const row = { case_name: name, national_id: m.querySelector('#cid').value.trim() || null, phone: m.querySelector('#cph').value.trim() || null, age: age ? Number(age) : null, sex: m.querySelector('#cs').value || null, vehicle_id: m.querySelector('#cv').value || null, description: m.querySelector('#cd').value.trim() || null, diagnosis: m.querySelector('#cdx').value.trim() || null, meds: m.querySelector('#cm').value.trim() || null, site_id: site || null, created_by: S.me.id };
  const { data: ins, error } = await sb.from('cases').insert(row).select().single();
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  notifyCase(ins.id);
  if (ph.length) { b.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('case', ins.id, ph); toast(n ? `تم تسجيل الحالة ورفع ${n} صورة` : 'تم تسجيل الحالة، لكن الصور لم ترفع'); } else toast('تم تسجيل الحالة');
  m.remove(); await loadAll(); render();
 };
}

function casesV(v) {
 const q = S.caseQ || '', fl = S.caseFilter || 'all', all = S.cases || [];
 const list = all.filter((c) => (fl === 'all' || c.status === fl) && (!q || hitQ(q, c.case_name, c.national_id, c.phone, c.case_no)));
 const canAdd = ['nurse', 'doctor', 'gm', 'ceo'].includes(S.me.role);
 const open = all.filter((c) => c.status === 'open').length;
 const now = new Date(), ym = now.toISOString().slice(0, 7), ys = String(now.getFullYear());
 const monthN = all.filter((c) => String(c.created_at || '').slice(0, 7) === ym).length;
 const yearN = all.filter((c) => String(c.created_at || '').slice(0, 4) === ys).length;
 const years = Array.from(new Set(all.map((c) => String(c.created_at || '').slice(0, 4)).filter((x) => x.length === 4)));
 if (!years.includes(ys)) years.push(ys);
 const yr = String(S.caseYear || ys);
 const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const rows = months.map((mn, i) => {
  const mm = String(i + 1).padStart(2, '0'), inM = all.filter((c) => String(c.created_at || '').slice(0, 7) === yr + '-' + mm);
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${mn}</span><span><b>${inM.length}</b> حالة · ${inM.filter((c) => c.status === 'closed').length} مغلقة</span></div>`;
 }).join('');
 const yearTotal = all.filter((c) => String(c.created_at || '').slice(0, 4) === yr).length;
 v.innerHTML = `<h2 class="ams-h">الحالات (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">🩺 الإجمالي <b>${all.length}</b></div>
  <div class="team-chip">🔓 مفتوحة <b>${open}</b></div>
  <div class="team-chip">✅ مغلقة <b>${all.length - open}</b></div>
  <div class="team-chip">📅 هذا الشهر <b>${monthN}</b></div>
 </div>
 <div class="ams-filters" style="grid-template-columns:2fr 1fr auto"><input id="cq" placeholder="بحث بالاسم أو رقم الحالة أو الرقم القومي" value="${esc(S.caseQ || '')}"><span id="cbusy" class="muted" style="font-size:12px"></span><select id="cf"><option value="all" ${fl === 'all' ? 'selected' : ''}>كل الحالات</option><option value="open" ${fl === 'open' ? 'selected' : ''}>مفتوحة</option><option value="closed" ${fl === 'closed' ? 'selected' : ''}>مغلقة</option></select>${canAdd ? '<button class="ams-btn" id="cnew">+ حالة جديدة</button>' : '<span></span>'}</div>
 ${list.length ? list.map((c) => `<div class="ams-card"><div class="ams-row"><b>#${c.case_no} · ${esc(c.case_name)}</b><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span></div><p class="muted">${fmt(c.created_at)} · ${esc(siteName(c.site_id))}${c.vehicle_id ? ' · ' + esc(vName(c.vehicle_id)) : ''}${c.created_by ? ' · بواسطة ' + esc(staffName(c.created_by) || '—') : ''}</p><div class="ams-row" style="margin-top:8px"><button class="ams-btn sm" data-oc="${c.id}">عرض الحالة</button></div></div>`).join('') : '<div class="ams-card muted">لا توجد حالات مطابقة</div>'}
 ${repCard(yr, years, ys)}`;
 const cgo = debounce((val, pos) => { S.caseQ = val; casesV(v); const n = $('#cq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 if ($('#cq')) $('#cq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#cbusy'); if (b) b.textContent = 'بيدور...'; cgo(val, pos); };
 if ($('#cf')) $('#cf').onchange = (e) => { S.caseFilter = e.target.value; casesV(v); };
 if ($('#cy')) $('#cy').onchange = (e) => { S.caseYear = e.target.value; S.repMonth = 'all'; casesV(v); };
 if ($('#cm')) $('#cm').onchange = (e) => { S.repMonth = e.target.value; casesV(v); };
 if ($('#cnew')) $('#cnew').onclick = () => newCase();
 v.querySelectorAll('[data-oc]').forEach((b) => b.onclick = () => { const c = all.find((x) => x.id === b.dataset.oc); if (c) openCase(c); });
}

function repCard(yr, years, ys) {
 const mgr = ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(S.me.role);
 const all = S.cases || [], flt = S.faults || [], ins = S.insp || [], veh = S.vehicles || [], sites = S.sites || [];
 const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const sel = S.repMonth || 'all';
 const siteOf = (vid) => { const v = veh.find((x) => x.id === vid); return v ? v.site_id : null; };
 const cSite = (c) => c.site_id || siteOf(c.vehicle_id);
 const inP = (iso, p) => !!iso && String(iso).slice(0, p.length) === p;
 const cnt = (arr, get, p) => arr.filter((x) => inP(get(x), p)).length;
 const mrow = MON.map((mn, i) => {
  const p = yr + '-' + String(i + 1).padStart(2, '0'), on = sel === p;
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0;${on ? 'background:#eef4ff;border-radius:8px' : ''}"><span><b>${mn}</b></span><span style="font-size:12px">حالات <b>${cnt(all, (c) => c.created_at, p)}</b> · مغلقة <b>${cnt(all, (c) => c.closed_at, p)}</b>${mgr ? ` · أعطال <b>${cnt(flt, (f) => f.created_at, p)}</b> · إصلاح <b>${cnt(flt, (f) => f.resolved_at, p)}</b> · فحوصات <b>${cnt(ins, (i) => i.created_at, p)}</b>` : ''}</span></div>`;
 }).join('');
 const per = sel === 'all' ? yr : sel;
 const rowsSite = sites.map((s) => {
  const cs = all.filter((c) => cSite(c) === s.id && inP(c.created_at, per));
  const fs = flt.filter((f) => siteOf(f.vehicle_id) === s.id && inP(f.created_at, per));
  const is = ins.filter((i) => siteOf(i.vehicle_id) === s.id && inP(i.created_at, per));
  const vs = veh.filter((v) => v.site_id === s.id);
  return { n: s.name, cs: cs.length, cc: cs.filter((c) => c.status === 'closed').length, fs: fs.length, fr: fs.filter((f) => f.status === 'resolved').length, is: is.length, vr: vs.filter((v) => v.status === 'READY').length, vt: vs.length };
 });
 const tot = rowsSite.reduce((a, r) => ({ cs: a.cs + r.cs, cc: a.cc + r.cc, fs: a.fs + r.fs, fr: a.fr + r.fr, is: a.is + r.is, vr: a.vr + r.vr, vt: a.vt + r.vt }), { cs: 0, cc: 0, fs: 0, fr: 0, is: 0, vr: 0, vt: 0 });
 const line = (t, r, bold) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${bold ? '<b>' + t + '</b>' : t}</span><span style="font-size:12px">حالات <b>${r.cs}</b> (${r.cc} مغلقة) · أعطال <b>${r.fs}</b> (${r.fr} تم إصلاحها) · فحوصات <b>${r.is}</b> · جاهزية <b>${r.vt ? Math.round(r.vr / r.vt * 100) : 0}%</b></span></div>`;
 const perName = sel === 'all' ? 'سنة ' + yr : MON[Number(sel.slice(5, 7)) - 1] + ' ' + yr;
 return `<div class="ams-card"><h3>التقرير الشهري والسنوي</h3>
  <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="cy">${years.sort().reverse().map((y) => `<option value="${y}" ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select><select id="cm"><option value="all" ${sel === 'all' ? 'selected' : ''}>كل سنة ${yr}</option>${MON.map((mn, i) => { const p = yr + '-' + String(i + 1).padStart(2, '0'); return `<option value="${p}" ${sel === p ? 'selected' : ''}>${mn} ${yr}</option>`; }).join('')}</select></div>
  <div style="margin-top:10px">${mrow}</div>
  ${mgr ? `<h3 style="margin-top:14px">تفصيل ${perName} حسب البريمة</h3>${rowsSite.map((r) => line(esc(r.n), r)).join('')}${line('الإجمالي', tot, true)}
   <p class="muted" style="margin-top:8px">من غير أي بيانات مرضى: أسماء وأرقام المرضى مش بتظهر في التقرير خالص.</p>
   <p class="muted" style="margin-top:4px">الجاهزية محسوبة على حالة السيارات دلوقتي، مش على آخر يوم في الفترة.</p>` : ''}
  <p class="muted" style="margin-top:8px">إجمالي ${yr}: <b>${cnt(all, (c) => c.created_at, yr)}</b> حالة · إجمالي ${ys}: <b>${cnt(all, (c) => c.created_at, ys)}</b> حالة</p></div>`;
}

function crewV(v) {
 const veh = S.vehicles, f = S.crewRig || '';
 const list = veh.filter((x) => !f || (f === 'none' ? !x.site_id : x.site_id === f));
 const miss = veh.filter((x) => !crewFull(x)).length;
 const rigSum = [...S.sites.map((s2) => ({ id: s2.id, name: s2.name })), { id: '', name: 'بدون بريمة' }].map((rg) => {
  const vs2 = veh.filter((x) => (rg.id ? x.site_id === rg.id : !x.site_id));
  if (!vs2.length) return '';
  const names = (k) => [...new Set(vs2.map((x) => staffName(x[k + '_id'])).filter(Boolean))].join('، ') || '—';
  return '<div style="border-top:1px solid #eef3fa;padding:6px 0"><b>' + esc(rg.name) + '</b> <span class="muted">(' + vs2.length + ' سيارة)</span><p class="muted">💉 ' + esc(names('nurse')) + '<br>👨‍⚕️ ' + esc(names('doctor')) + '<br>🚑 ' + esc(names('driver')) + '</p></div>';
 }).join('');
 const state = (x) => crewFull(x) ? '✅ الطاقم كامل' : '⚠️ ناقص: ' + CREW_KEYS.filter((k) => !x[k + '_id']).map((k) => CREW_AR[k]).join(' · ');
 v.innerHTML = `<h2 class="ams-h">طواقم السيارات (${veh.length})</h2>
 <div class="ams-filters" style="grid-template-columns:1fr"><select id="cr"><option value="">كل البريمات</option><option value="none" ${f === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
 <div class="ams-card"><h3>كيف تحدد الطاقم</h3><p class="muted">لكل سيارة اختار الممرض والطبيب والسائق من القوائم. الحفظ بيحصل لوحده أول ما تختار، مفيش زرار حفظ. الأسماء اللي على نفس بريمة السيارة بتظهر الأول.</p><p class="${miss ? 'crew-warn' : 'crew-ok'}">${miss ? `⚠️ ${miss} سيارة طاقمها لسه ناقص` : '✅ كل السيارات طاقمها مكتمل'}</p></div>
 <div class="ams-card"><h3>الطاقم على كل بريمة</h3>${rigSum || '<p class="muted">لا بيانات</p>'}</div>
 <div class="crew-list">${list.map((x) => `<div class="ams-card crew-card"><div class="ams-row"><b>${esc(x.name)}</b><span class="muted">${esc(siteName(x.site_id))}</span></div><div class="ams-form2" style="margin-top:10px">${crewSel('nurse', x.nurse_id, 'n_' + x.id, x.site_id)}${crewSel('doctor', x.doctor_id, 'd_' + x.id, x.site_id)}${crewSel('driver', x.driver_id, 'r_' + x.id, x.site_id)}</div><p class="crew-state" data-st="${x.id}">${state(x)}</p></div>`).join('') || '<div class="ams-card muted">لا سيارات في هذا البريمة</div>'}</div>`;
 $('#cr').onchange = (e) => { S.crewRig = e.target.value; crewV(v); };
 const save = async (x, patch) => {
  const { error } = await sb.from('vehicles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', x.id);
  if (error) return toast('تعذر الحفظ: ' + error.message);
  Object.assign(x, patch);
  const st = v.querySelector(`[data-st="${x.id}"]`); if (st) st.textContent = state(x);
  toast('تم الحفظ');
 };
 list.forEach((x) => { [['nurse', 'n_'], ['doctor', 'd_'], ['driver', 'r_']].forEach(([k, pre]) => { const el = v.querySelector('#' + pre + x.id); if (el) el.onchange = () => save(x, { [k + '_id']: el.value || null }); }); });
}

function guideV(v) {
 const r = S.me.role, mgr = ['gm', 'ceo'].includes(r);
 const card = (ic, t, who, steps, go, label) => `<div class="ams-card guide-card"><div class="ghead"><span class="gic">${ic}</span><div><b>${t}</b><small>${who}</small></div></div><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol>${go ? `<button class="ams-btn sm ghost" data-go="${go}">${label || 'افتح الشاشة'}</button>` : ''}</div>`;
 const c = [];
 c.push(card('🚑', 'تسجيل رقم لوحة السيارة', 'المدير العام ومدير عام الشركة ومدير الصيانة والحركة', ['افتح تبويب «السيارات»', 'اضغط على السيارة المطلوبة', 'اكتب رقم اللوحة في خانة «رقم اللوحة»، واختار البريمة، واكتب الموديل لو حبيت', 'اضغط «حفظ»'], 'vehicles', 'افتح السيارات'));
 if (mgr) c.push(card('🧑‍🤝‍🧑', 'تحديد طاقم السيارة', 'المدير العام ومدير عام الشركة', ['افتح تبويب «الطواقم»', 'اختار البريمة من فوق لو عايز تقلل القائمة', 'لكل سيارة اختار الممرض والطبيب والسائق من الثلاث قوائم', 'الحفظ تلقائي، والسطر تحت بيقول لك الطاقم كامل ولا ناقص'], 'crew', 'افتح الطواقم'));
 c.push(card('👤', 'إضافة موظف (طبيب / ممرض / سائق)', mgr ? 'المدير العام ومدير عام الشركة، وكل مدير يضيف فريقه' : 'مدير التمريض والأطباء والحركة', ['افتح تبويب «الموظفون» (أو «الفريق» لو انت مدير قسم)', 'من «إضافة مستخدم جديد» اختار الوظيفة واكتب الاسم', 'اكتب الرقم الوظيفي (أرقام إنجليزية، وهو اللي الموظف بيدخل بيه)', 'اختار البريمة بتاعه واضغط «إنشاء الحساب»', 'كلمة المرور تظهر مرة واحدة بس، سلّمها للموظف على طول'], mgr ? 'team' : 'staff', mgr ? 'افتح الموظفون' : 'افتح الفريق'));
 if (mgr) c.push(card('📍', 'إضافة بريمة (موقع)', 'المدير العام ومدير عام الشركة', ['افتح تبويب «البريمات»', 'اكتب اسم البريمة واضغط «إضافة بريمة»', 'لتغيير اسم بريمة موجود اضغط «تعديل الاسم»'], 'sites', 'افتح البريمات'));
 if (['nurse', 'doctor', 'gm', 'ceo'].includes(r)) c.push(card('🩺', 'تسجيل حالة مريض', 'الممرض والطبيب والمدير العام ومدير عام الشركة', ['افتح تبويب «الحالات»', 'اضغط «+ حالة جديدة»', 'اكتب اسم الحالة والرقم القومي ورقم الجوال والسن', 'اختار السيارة (والبريمة لو انت مدير عام)', 'اكتب وصف الحالة والتشخيص والأدوية', 'اضغط «حفظ الحالة»'], 'cases', 'افتح الحالات'));
 c.push(card('🔒', 'مين يشوف بيانات الحالة', 'معلومة للكل', ['الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة، ومديري التمريض والأطباء بتاعين نفس البريمة، والمدير العام ومدير عام الشركة', 'مش بيظهروا خالص في التقرير الشهري أو السنوي', 'إغلاق الحالة بيكتب التقرير النهائي ومحدش غير اللي أنشأها أو المدير العام يقدر يغلقها'], null, null));
 c.push(card('🛠️', 'تسجيل عطل', 'كل الفريق', ['افتح تبويب «السيارات» واختار السيارة', 'اضغط «⚠️ تسجيل عطل»', 'اكتب وصف العطل واختار الخطورة', 'مدير الصيانة بيشوف الأعطال من تبويب «الأعطال» ويقفلها بعد الإصلاح'], 'vehicles', 'افتح السيارات'));
 if (KIND[r] || r === 'gm') c.push(card('✅', 'عمل فحص للسيارة', 'الممرض والطبيب ومدير الصيانة والحركة', ['افتح تبويب «الفحص»', 'اختار السيارة ونوع الفحص', 'جاوب على البنود واضغط حفظ', 'النظام بيحسب حالة السيارة لوحده من نتيجة الفحص'], 'inspect', 'افتح الفحص'));
 c.push(card('📱', 'على الموبايل', 'الكل', ['نزّل التطبيق من قائمة المتصفح «إضافة إلى الشاشة الرئيسية»', 'شريط التنقل تحت، ولو الشاشة صغيرة اسحب الشريط بالعرض تشوف باقي الصفحات', 'نفس الحساب ونفس البيانات على الكمبيوتر والموبايل'], null, null));
 v.innerHTML = `<h2 class="ams-h">دليل الاستخدام</h2><div class="ams-card"><h3>ابدأ من هنا</h3><p class="muted">كل خطوة في التطبيق مشروحة تحت بالترتيب. اضغط الزرار اللي تحت أي خطوة يوديك على الشاشة نفسها.</p></div><div class="guide-grid">${c.join('')}</div>`;
 v.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { S.page = b.dataset.go; S.vid = null; render(); });
}

async function bkApi(body) {
 const { data } = await sb.auth.getSession();
 const tok = (data && data.session && data.session.access_token) || KEY;
 const r = await fetch(URL_ + '/functions/v1/backup', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + tok }, body: JSON.stringify(body || {}) });
 return await r.json();
}
function bkAgo(day) {
 const n = Math.floor((Date.now() - new Date(day + 'T00:00:00Z').getTime()) / 86400000);
 return n <= 0 ? 'النهاردة' : n === 1 ? 'منذ يوم' : 'منذ ' + n + ' يوم';
}
async function bkLast(el) {
 try {
  const d = await bkApi({ action: 'list' });
  const f = (d.files || [])[0];
  el.textContent = f ? 'آخر نسخة احتياطية: ' + bkAgo(f.day) + ' (' + f.day + ')' : 'آخر نسخة احتياطية: مفيش نسخة محفوظة لسه';
 } catch (e) { el.textContent = 'آخر نسخة احتياطية: تعذر قراءة السجل'; }
}
function bkTime(p) {
 const ms = Number(String(p).split('-').pop().replace('.json', ''));
 if (!ms) return '';
 return new Date(ms).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}
async function bkRender() {
 const box = $('#bklist'); if (!box) return;
 try {
  const d = await bkApi({ action: 'list' });
  if (d.error) throw new Error(d.error);
  const f = d.files || [];
  if (!f.length) { box.innerHTML = '<p class="muted">مفيش نسخ محفوظة لسه.</p>'; return; }
  box.innerHTML = f.map((x, i) => `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid #eef2f7"><div><b>${esc(x.day)}</b> <span class="muted" style="font-size:12px">${bkTime(x.path)}</span><div class="muted" style="font-size:12px">${x.size ? Math.round(x.size / 1024) + ' كيلوبايت' : ''}</div></div><button class="ams-btn" data-sign="${i}" style="padding:6px 10px">رابط تحميل</button></div>`).join('');
  box.querySelectorAll('[data-sign]').forEach((b) => b.onclick = async () => {
   const t0 = b.textContent; b.disabled = true; b.textContent = 'بيجهز...';
   try {
    const s = await bkApi({ action: 'sign', path: f[Number(b.dataset.sign)].path });
    if (s.error) throw new Error(s.error);
    const a = document.createElement('a'); a.className = 'ams-btn'; a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'تحميل (١٠ دقايق)';
    b.replaceWith(a);
   } catch (e) { b.disabled = false; b.textContent = t0; toast('تعذر الرابط: ' + e.message); }
  });
 } catch (e) { box.innerHTML = '<p class="muted">تعذر تحميل القائمة: ' + esc(e.message) + '</p>'; }
}
function bkV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">النسخ الاحتياطية</h2>
 <div class="ams-card"><h3>نسخة أسبوعية تلقائية</h3><p class="muted">النظام بيعمل نسخة كاملة كل يوم سبت الساعة ٢:١٥ صباحًا، ويحفظ آخر ٨ أسابيع، والأقدم بيتشال لوحده.</p><p class="muted" style="color:#b45309">⚠️ الملف فيه بيانات مرضى. رابط التحميل بيقفل بعد ١٠ دقايق، ومتشاركوش مع حد.</p><button class="ams-btn" id="bknew">اعمل نسخة دلوقتي</button> <span id="bkmsg" class="muted" style="font-size:13px"></span></div>
 <div class="ams-card"><h3>النسخ المحفوظة</h3><div id="bklist"><p class="muted">بيتحمّل...</p></div></div>`;
 const msg = $('#bkmsg');
 $('#bknew').onclick = async (e) => {
  const b = e.target; b.disabled = true; msg.textContent = 'بينفذ النسخة...';
  try { const d = await bkApi({ action: 'dump' }); if (d.error) throw new Error(d.error); msg.textContent = 'تمت (' + (d.rows || 0) + ' سجل)'; await bkRender(); }
  catch (er) { msg.textContent = 'تعذر: ' + er.message; }
  finally { b.disabled = false; }
 };
 bkRender();
}

const ARCH_KIND = { vehicle: 'vehicles', staff: 'profiles', item: 'catalog_items', site: 'sites' };
const ARCH_NAME = { vehicle: 'السيارة', staff: 'الموظف', item: 'الصنف', site: 'البريمة' };
const ARCH_LINKS = {
 vehicle: [['cases', 'vehicle_id'], ['faults', 'vehicle_id'], ['inspections', 'vehicle_id'], ['vehicle_items', 'vehicle_id'], ['vehicle_crew_log', 'vehicle_id']],
 staff: [['cases', 'created_by'], ['faults', 'reported_by'], ['inspections', 'inspector'], ['vehicle_crew_log', 'profile_id']],
 item: [['vehicle_items', 'catalog_id']],
 site: [['vehicles', 'site_id'], ['profiles', 'site_id'], ['cases', 'site_id']]
};
async function logAct(action, detail) {
 try { await sb.from('activity_log').insert({ actor: S.me.id, action, detail }); } catch (e) {}
}
async function archRec(kind, id) {
 if (!['gm', 'ceo'].includes(S.me.role)) return toast('الإيقاف للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const m = modal(`<h3>إيقاف ${ARCH_NAME[kind]}</h3><p class="muted">الحاجة الموقوفة بتختفي من كل القوايم والاختيارات، وبتفضل في قاعدة البيانات. تقدر ترجّعها من شاشة «الموقوفة».</p><label>السبب (مطلوب)<input id="arq" placeholder="مثال: تسجيل مكرر بالغلط"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn red" id="arok">إيقاف</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#arok').onclick = async () => {
  const r = m.querySelector('#arq').value.trim();
  if (!r) return toast('اكتب سبب الإيقاف');
  const { error } = await sb.from(t).update({ archived_at: new Date().toISOString(), archived_by: S.me.id, archive_reason: r }).eq('id', id);
  if (error) return toast('تعذر الإيقاف: ' + error.message);
  await logAct('archive_' + kind, ARCH_NAME[kind] + ' ' + id + ' — ' + r);
  m.remove(); toast('تم الإيقاف'); await loadAll(); render();
 };
}
async function restRec(kind, id) {
 const t = ARCH_KIND[kind]; if (!t) return;
 const { error } = await sb.from(t).update({ archived_at: null, archived_by: null, archive_reason: null }).eq('id', id);
 if (error) return toast('تعذر الاسترجاع: ' + error.message);
 await logAct('restore_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الاسترجاع'); await loadAll(); render();
}
async function delRec(kind, id) {
 if (S.me.role !== 'gm') return toast('الحذف النهائي للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const busy = [];
 for (const [tbl, col] of (ARCH_LINKS[kind] || [])) {
  const { count } = await sb.from(tbl).select('id', { count: 'exact', head: true }).eq(col, id);
  if (count) busy.push(tbl);
 }
 if (busy.length) return toast('مينفعش يتحذف نهائي: في بيانات مربوطة بيه (' + busy.join(', ') + '). استخدم الإيقاف.');
 if (!confirm('حذف نهائي؟ مفيش رجوع بعد كده.')) return;
 const { error } = await sb.from(t).delete().eq('id', id);
 if (error) return toast('تعذر الحذف: ' + error.message);
 await logAct('delete_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الحذف'); await loadAll(); render();
}
async function archV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">الموقوفة</h2><p class="muted">كل حاجة موقوفة مع سبب الإيقاف ومين وقفه. الاسترجاع بيرجّعها زي ما كانت. الحذف النهائي للمدير العام وبس، ولو في أي بيانات مربوطة بالحاجة النظام بيرفض.</p><div id="archbox"><p class="muted">بيتحمّل...</p></div>`;
 const box = v.querySelector('#archbox');
 const defs = [['vehicles', 'vehicle', 'السيارات', 'name'], ['profiles', 'staff', 'الموظفون', 'full_name'], ['catalog_items', 'item', 'الأصناف', 'name'], ['sites', 'site', 'البريمات', 'name']];
 let html = '';
 for (const [tbl, kind, label, col] of defs) {
  const { data } = await sb.from(tbl).select('*').not('archived_at', 'is', null).order('archived_at', { ascending: false });
  const rows = data || [];
  html += `<div class="ams-card"><h3>${label} (${rows.length})</h3>${rows.length ? rows.map((r) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:8px 0;align-items:center"><div><b>${esc(r[col] || '')}</b><div class="muted" style="font-size:12px">${esc(r.archive_reason || 'بدون سبب')} · ${fmt(r.archived_at)}</div></div><div class="ams-row" style="gap:6px"><button class="ams-btn sm" data-rest="${kind}" data-id="${r.id}">استرجاع</button><button class="ams-btn sm ghost" data-del="${kind}" data-id="${r.id}">حذف نهائي</button></div></div>`).join('') : '<p class="muted">مفيش حاجة موقوفة</p>'}</div>`;
 }
 box.innerHTML = html;
 box.querySelectorAll('[data-rest]').forEach((b) => b.onclick = () => restRec(b.dataset.rest, b.dataset.id));
 box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => delRec(b.dataset.del, b.dataset.id));
}
document.addEventListener('click', (e) => {
 const b = e.target.closest ? e.target.closest('[data-arch]') : null;
 if (!b) return;
 e.preventDefault();
 archRec(b.dataset.arch, b.dataset.id);
});


if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
boot();
 S.sites = (s.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.vehicles = (v.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.faults = f.data || []; S.insp = i.data || [];
 { const sp = (a) => [(a || []).filter((x) => !x.archived_at), (a || []).filter((x) => x.archived_at)]; let q1 = sp(S.vehicles); S.vehicles = q1[0]; S.vehArch = q1[1]; q1 = sp(S.sites); S.sites = q1[0]; S.sitesArch = q1[1]; }
 { const c = await sb.from('catalog_items').select('*').order('ord'); S.cat = (c.data || []).filter((x) => !x.archived_at); S.catArch = (c.data || []).filter((x) => x.archived_at); const s2 = await sb.from('v_vehicle_inv').select('*'); S.invSum = {}; (s2.data || []).forEach((q) => { S.invSum[q.vehicle_id] = q; }); }
 if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(S.me.role)) { const c = await sb.from('cases').select('*').order('created_at', { ascending: false }).limit(1000); S.cases = c.data || []; const rd = await sb.from('case_reads').select('case_id'); S.reads = new Set((rd.data || []).map((r) => r.case_id)); } else { S.cases = []; S.reads = new Set(); }
 if (['gm', 'ceo'].includes(S.me.role)) { const p = await sb.from('profiles').select('*').order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 else if ((MANAGES[S.me.role] || []).length) { const p = await sb.from('profiles').select('*').in('role', MANAGES[S.me.role]).order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 if (['gm', 'ceo'].includes(S.me.role) || (MANAGES[S.me.role] || []).length) { const pv = await sb.from('staff_private').select('*'); S.priv = {}; (pv.data || []).forEach((r) => { S.priv[r.profile_id] = r; }); } else { S.priv = {}; }
}
async function boot() {
 if (!S.authHook) { S.authHook = 1; sb.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_OUT' && S.me) { S.me = null; S.page = 'dash'; S.vid = null; loginView('انتهت الجلسة. سجّل الدخول تاني عشان تكمل.'); } }); }
 const { data } = await sb.auth.getSession();
 if (!data.session) return loginView();
 const { data: p } = await sb.from('profiles').select('*').eq('id', data.session.user.id).single();
 if (!p) { await sb.auth.signOut(); return loginView('الحساب غير مرتبط بدور. تواصل مع المدير العام.'); }
 S.me = p; S.siteSel = p.site_id || ''; await loadAll(); render();
}
function loginView(err = '', keep = '') {
 $('#app').innerHTML = `<div class="ams-login"><div class="ams-lbox"><div class="ams-logo"><img src="logo.png" alt="Advance Medico"></div><h1>AMS</h1><p class="muted">نظام إدارة الإسعاف - Advance Medico</p>
 <form class="ams-form1" id="lf" autocomplete="off" novalidate><label>الرقم الوظيفي أو اسم المستخدم<input id="u" value="${esc(keep)}" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: 1001" required></label>
 <label>كلمة المرور<span class="pw-wrap"><input id="p" type="password" autocomplete="current-password" required><button type="button" class="pw-eye" id="eye" aria-label="إظهار كلمة المرور" title="إظهار كلمة المرور">👁</button></span></label>
 ${err ? `<div class="ams-err">${esc(err)}</div>` : ''}<button class="ams-btn" id="lb">دخول</button></form>
 <p class="muted ams-lnote">لو مش عندك رقم وظيفي أو نسيت كلمة المرور، كلّم مديرك.</p></div></div>`;
 const eye = $('#eye'), pw = $('#p');
 eye.onclick = () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; eye.textContent = show ? '🙈' : '👁'; eye.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); };
 $('#lf').onsubmit = async (e) => {
  e.preventDefault();
  const u = $('#u').value.trim().toLowerCase(), pass = pw.value;
  if (!u || !pass) return loginView('اكتب الرقم الوظيفي وكلمة المرور الأول.', u);
  const b = $('#lb'); b.disabled = true; b.textContent = 'جارٍ الدخول…';
  const { error } = await sb.auth.signInWithPassword({ email: u.includes('@') ? u : u + '@ams.local', password: pass });
  if (error) return loginView('الرقم الوظيفي أو كلمة المرور غير صحيحة. راجع الرقم وحاول تاني، ولو المشكلة مستمرة كلّم مديرك.', u);
  boot();
 };
}
function askLogout() {
 const m = modal(`<h3>تسجيل الخروج</h3><p class="muted">هتخرج من حسابك على الجهاز ده، ومحتاج تسجل الدخول تاني في المرة الجاية.</p><div class="ams-row" style="gap:8px;margin-top:6px"><button class="ams-btn red" id="okout">خروج</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#okout').onclick = async () => { m.remove(); S.me = null; S.page = 'dash'; S.vid = null; await sb.auth.signOut(); loginView('تم تسجيل الخروج. اتمسح الحساب من الجهاز ده.'); };
}
const NAV = () => { const r = S.me.role; const n = [['dash', '📊', 'الرئيسية'], ['vehicles', '🚑', 'السيارات']]; if (['gm', 'ceo'].includes(r)) n.push(['crew', '🧑‍🤝‍🧑', 'الطواقم']); n.push(['sites', '📍', 'البريمات']); if (KIND[r] || r === 'gm') n.push(['inspect', '✅', 'الفحص']); n.push(['faults', '🛠️', 'الأعطال']); n.push(['inv', '📦', 'العهدة']); if (r === 'gm') n.push(['cat', '📋', 'كتالوج الأصناف']); if (['gm', 'ceo'].includes(r)) n.push(['bk', '💾', 'النسخ الاحتياطية']); if (['gm', 'ceo'].includes(r)) n.push(['arch', '🗄️', 'الموقوفة']); if (MANAGES[r]) n.push(['staff', '👥', 'الفريق']); if (['gm', 'ceo'].includes(r)) n.push(['team', '👤', 'الموظفون']); if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(r)) n.push(['cases', '🩺', 'الحالات']); n.push(['guide', '📖', 'الدليل']); return n; };
const NAV_PRIORITY = ['dash', 'vehicles', 'inspect', 'inv', 'cases', 'faults', 'sites', 'crew', 'staff', 'team', 'guide'];
function navPrimary(nav) { const keys = NAV_PRIORITY.filter((k) => nav.some(([x]) => x === k)); const pick = keys.slice(0, 4); return nav.filter(([k]) => pick.includes(k)).sort((a, b) => pick.indexOf(a[0]) - pick.indexOf(b[0])); }
function moreSheet(items) {
 const m = modal(`<h3>المزيد</h3><div class="ams-more">${items.map(([k, i, t]) => `<button class="ams-morebtn ${S.page === k ? 'on' : ''}" data-go2="${k}"><span>${i}</span>${t}</button>`).join('')}</div>`);
 m.querySelectorAll('[data-go2]').forEach((b) => b.onclick = () => { S.page = b.dataset.go2; S.vid = null; m.remove(); render(); });
}
function render() {
 const nav = NAV(); const m = S.me; const prim = navPrimary(nav); const rest = nav.filter(([k]) => !prim.some(([p]) => p === k));
 $('#app').innerHTML = `<div class="ams-app"><aside class="ams-side"><div class="ams-logo"><img src="logo.png"></div><div class="ams-sys">AMS<small>نظام إدارة الإسعاف</small></div><nav>${nav.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}">${i} ${t}${k === 'dash' && unreadCases().length ? ` <span class="notif-dot">${unreadCases().length}</span>` : ''}</button>`).join('')}</nav>
 <div class="ams-user"><b>${esc(m.full_name || m.username)}</b><small>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</small><button id="out">خروج</button></div></aside>
 <main class="ams-main"><div class="ams-top"><img class="ams-toplogo" src="logo.png"><div><h1>AMS</h1><p>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</p></div><button class="ams-out" id="out2">خروج</button></div><div id="view"></div></main>
 <nav class="ams-tabs">${prim.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}"><span>${i}</span>${t}</button>`).join('')}${rest.length ? `<button data-more="1" class="${rest.some(([k]) => k === S.page) ? 'on' : ''}"><span>⋯</span>المزيد</button>` : ''}</nav></div>`;
 document.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { S.page = b.dataset.p; S.vid = null; render(); });
 document.querySelectorAll('[data-more]').forEach((b) => b.onclick = () => moreSheet(rest));
 $('#out').onclick = askLogout; $('#out2').onclick = askLogout;
 const v = $('#view'); ({ dash, vehicles: vehiclesV, crew: crewV, sites: sitesV, faults: faultsV, inv: invV, cat: catV, inspect: inspectV, staff: staffV, team: teamV, cases: casesV, guide: guideV, bk: bkV, arch: archV }[S.page])(v);
 if (!S.pushChecked) { S.pushChecked = 1; pushState().then((st) => { if (S.pushSt !== st) { S.pushSt = st; render(); } }).catch(() => {}); }
}
function dash(v) {
 if (['gm', 'ceo'].includes(S.me.role)) return execDash(v);
 const c = {}; Object.keys(ST).forEach((k) => c[k] = S.vehicles.filter((x) => x.status === k).length);
 const open = S.faults.filter((f) => f.status !== 'resolved'); const unas = S.vehicles.filter((x) => !x.site_id).length;
 v.innerHTML = `<h2 class="ams-h">لوحة التحكم</h2>${notifCard()}${pushCard()}<div class="ams-kpis"><div class="kpi k-navy"><b>${S.vehicles.length}</b><span>إجمالي السيارات</span></div><div class="kpi k-green"><b>${c['READY']}</b><span>جاهزة</span></div><div class="kpi k-orange"><b>${c['PENDING'] + c['WARNING']}</b><span>قيد الاستكمال / تحذير</span></div><div class="kpi k-red"><b>${c['NOT READY'] + c['UNDER MAINTENANCE']}</b><span>غير جاهزة / صيانة</span></div></div>
 <div class="ams-grid2"><div class="ams-card"><h3>حالة الأسطول</h3><ul class="ams-legend">${Object.entries(ST).map(([k, [t]]) => `<li>${badge(k)}<b>${c[k]}</b></li>`).join('')}</ul></div>
 <div class="ams-card"><h3>أعطال مفتوحة (${open.length})</h3>${open.slice(0, 6).map((f) => `<p>🛠️ <b>${esc(S.vehicles.find((x) => x.id === f.vehicle_id)?.name)}</b> - ${esc(f.description)} <span class="muted">(${SEV[f.severity]})</span></p>`).join('') || '<p class="muted">لا توجد أعطال مفتوحة</p>'}</div></div>
 <div class="ams-card"><h3>البريمات</h3>${S.sites.map((s) => `<p>📍 ${esc(s.name)}: ${S.vehicles.filter((x) => x.site_id === s.id).length} سيارة</p>`).join('') || '<p class="muted">لم تضف بريمات بعد</p>'}<p class="muted">سيارات بدون بريمة: ${unas}</p></div>`;
 bindNotif(v);
 bindPush(v);
}
function daysSince(d) { return Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 86400000)); }
function execDash(v) {
 const veh = S.vehicles, c = {}; Object.keys(ST).forEach((k) => c[k] = veh.filter((x) => x.status === k).length);
 const total = veh.length, ready = c['READY'] || 0, down = (c['NOT READY'] || 0) + (c['UNDER MAINTENANCE'] || 0), soft = (c['PENDING'] || 0) + (c['WARNING'] || 0);
 const pct = total ? Math.round((ready / total) * 100) : 0;
 const openF = S.faults.filter((f) => f.status !== 'resolved'), majors = openF.filter((f) => f.severity === 'major').length;
 const staff = S.staff || [], cnt = (r) => staff.filter((p) => p.role === r).length;
 const unassigned = veh.filter((x) => !x.site_id).length, noPlate = veh.filter((x) => !x.plate).length;
 const lastInsp = {}; S.insp.forEach((i) => { const t = new Date(i.created_at).getTime(); if (!lastInsp[i.vehicle_id] || t > lastInsp[i.vehicle_id]) lastInsp[i.vehicle_id] = t; });
 const stale = veh.filter((x) => x.site_id && (!lastInsp[x.id] || Date.now() - lastInsp[x.id] > 30 * 86400000)).length;
 const rows = S.sites.map((s) => { const vs = veh.filter((x) => x.site_id === s.id), ids = new Set(vs.map((x) => x.id));
  return { s, n: vs.length, r: vs.filter((x) => x.status === 'READY').length, d: vs.filter((x) => ['NOT READY', 'UNDER MAINTENANCE'].includes(x.status)).length, of: openF.filter((f) => ids.has(f.vehicle_id)).length,
   nurse: staff.filter((p) => p.site_id === s.id && p.role === 'nurse').length, doctor: staff.filter((p) => p.site_id === s.id && p.role === 'doctor').length, driver: staff.filter((p) => p.site_id === s.id && p.role === 'driver').length }; });
 const tot = rows.reduce((a, b) => ({ n: a.n + b.n, r: a.r + b.r, d: a.d + b.d, of: a.of + b.of, nurse: a.nurse + b.nurse, doctor: a.doctor + b.doctor, driver: a.driver + b.driver }), { n: 0, r: 0, d: 0, of: 0, nurse: 0, doctor: 0, driver: 0 });
 const today = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
 const bar = (a, b, cls) => `<div class="pbar ${cls || ''}"><i style="width:${b ? Math.max(2, Math.round(a / b * 100)) : 0}%"></i></div>`;
 const alerts = [];
 if (unassigned) alerts.push(['🚫', `<b>${unassigned}</b> سيارة غير موزعة على بريمة`]);
 if (noPlate) alerts.push(['🔖', `<b>${noPlate}</b> سيارة بدون لوحة مسجلة`]);
 if (stale) alerts.push(['📝', `<b>${stale}</b> سيارة على بريمة بدون فحص خلال 30 يوم`]);
 if (majors) alerts.push(['⛔', `<b>${majors}</b> عطل جسيم مفتوح`]);
 const emptyRigs = rows.filter((r) => !r.n).length; if (emptyRigs) alerts.push(['📍', `<b>${emptyRigs}</b> بريمة بدون سيارات`]);
 const noTeam = rows.filter((r) => !r.nurse && !r.doctor && !r.driver).length; if (noTeam) alerts.push(['👥', `<b>${noTeam}</b> بريمة بدون فريق مسجل`]);
 const noCrew = veh.filter((x) => !crewFull(x)).length; if (noCrew) alerts.push(['🧑‍🤝‍🧑', `<b>${noCrew}</b> سيارة بدون طاقم كامل (ممرض + طبيب + سائق)`]);
 const maxRole = Math.max(1, cnt('nurse'), cnt('doctor'), cnt('driver'));
 v.innerHTML = `
 <div class="exec-hero"><div><h2>لوحة ${ROLE[S.me.role]}</h2><p>${today}</p></div><div class="exec-score"><b>${pct}%</b><small>جاهزية الأسطول</small></div></div>
 ${notifCard()}${pushCard()}
 <div class="ams-card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:space-between">
  <div style="flex:1;min-width:240px"><b style="font-size:15px;color:#0b2c66">💾 نسخة احتياطية كاملة</b><p class="muted" style="margin:6px 0 0">ملف واحد فيه كل بيانات التطبيق: البريمات، السيارات، الموظفون مع الهاتف والرقم القومي، الأعطال، الفحوصات، والحالات مع بيانات المرضى. بينزل على جهازك انت.</p><p class="muted" style="margin:4px 0 0;color:#b45309">⚠️ الملف فيه بيانات مرضى، احفظه في مكان آمن ومتشاركوش.</p><p id="bklast" style="margin:8px 0 0;font-weight:700;color:#0b2c66">آخر نسخة احتياطية: بيتحسب...</p></div>
  <button class="ams-btn" id="bkexp">تنزيل النسخة الاحتياطية</button>
 </div>
 <div class="exec-kpis">
  <div class="kpi k-navy"><b>${total}</b><span>إجمالي السيارات</span></div>
  <div class="kpi k-green"><b>${ready}</b><span>جاهزة للتشغيل</span></div>
  <div class="kpi k-orange"><b>${soft}</b><span>تحتاج استكمال / تحذير</span></div>
  <div class="kpi k-red"><b>${down}</b><span>غير جاهزة / صيانة</span></div>
  <div class="kpi k-blue"><b>${openF.length}</b><span>أعطال مفتوحة</span></div>
  <div class="kpi k-grey"><b>${staff.length}</b><span>الموظفون المسجلون</span></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>حالة الأسطول</h3><div class="ams-donut-wrap"><div class="ams-donut" style="background:conic-gradient(#16a34a 0 ${pct}%,#e2e8f0 ${pct}% 100%)"><div><b>${pct}%</b><small>جاهزة</small></div></div><ul class="ams-legend">${Object.entries(ST).map(([k, t]) => `<li>${badge(k)}<b>${c[k] || 0}</b></li>`).join('')}</ul></div></div>
  <div class="ams-card"><h3>توزيع الأسطول على البريمات</h3>${rows.length ? rows.map((r) => `<div class="exec-bar-row"><span>${esc(r.s.name)}</span>${bar(r.n, total)}<b>${r.n}</b></div>`).join('') : '<p class="exec-empty">لم تضف بريمات بعد</p>'}${unassigned ? `<div class="exec-bar-row"><span>بدون بريمة</span>${bar(unassigned, total, 'warn')}<b>${unassigned}</b></div>` : ''}</div>
 </div>
 <div class="ams-card"><h3>البريمات</h3><div class="exec-tbl-wrap"><table class="exec-tbl"><thead><tr><th>البريمة</th><th>السيارات</th><th>جاهزة</th><th>غير جاهزة</th><th>أعطال</th><th>ممرضين</th><th>أطباء</th><th>سائقين</th><th>الجاهزية</th></tr></thead><tbody>
 ${rows.map((r) => `<tr><td><b>${esc(r.s.name)}</b></td><td>${r.n}</td><td>${r.r}</td><td>${r.d}</td><td>${r.of}</td><td>${r.nurse}</td><td>${r.doctor}</td><td>${r.driver}</td><td>${bar(r.r, r.n, r.n && r.r / r.n < 0.5 ? 'bad' : '')}</td></tr>`).join('')}
 </tbody><tfoot><tr><td>الإجمالي</td><td>${tot.n}</td><td>${tot.r}</td><td>${tot.d}</td><td>${tot.of}</td><td>${tot.nurse}</td><td>${tot.doctor}</td><td>${tot.driver}</td><td>${bar(tot.r, tot.n)}</td></tr></tfoot></table></div>${unassigned ? `<p class="exec-empty">+ ${unassigned} سيارة بدون بريمة</p>` : ''}</div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>أعطال مفتوحة (${openF.length})</h3><ul class="exec-list">${openF.slice(0, 7).map((f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<li><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span><b>${esc(x ? x.name : '')}</b><span class="muted">${esc(siteName(x ? x.site_id : null))}</span><small>${FST[f.status]} · منذ ${daysSince(f.created_at)} يوم</small></li>`; }).join('') || '<li class="muted">لا توجد أعطال مفتوحة</li>'}</ul></div>
  <div class="ams-card"><h3>أحدث الفحوصات</h3><ul class="exec-list">${S.insp.slice(0, 7).map((i) => { const x = S.vehicles.find((a) => a.id === i.vehicle_id); return `<li><b>${esc(x ? x.name : '')}</b><span class="muted">فحص ${KIND_AR[i.kind] || ''}</span>${badge(i.result)}<small>${fmt(i.created_at)}</small></li>`; }).join('') || '<li class="muted">لا توجد فحوصات مسجلة</li>'}</ul></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>التغطية البشرية</h3><div class="exec-role">
  ${[['nurse', 'ممرضين'], ['doctor', 'أطباء'], ['driver', 'سائقين']].map(([r, t]) => `<div class="row"><span>${t}</span>${bar(cnt(r), maxRole)}<b>${cnt(r)}</b></div>`).join('')}
  </div><p class="exec-mgr">الإدارة: ${['gm', 'ceo', 'nursing', 'doctors', 'movement', 'maint'].map((r) => `${ROLE[r]} ${cnt(r)}`).join(' · ')}</p><p class="muted">فريق بدون بريمة: ${staff.filter((p) => ['nurse', 'doctor', 'driver'].includes(p.role) && !p.site_id).length}</p></div>
  <div class="ams-card"><h3>تنبيهات تحتاج قرار</h3><ul class="exec-list">${alerts.map(([ic, tx]) => `<li><span class="ai">${ic}</span><span class="at">${tx}</span></li>`).join('') || '<li class="muted">كل حاجة مظبوطة</li>'}</ul></div>
 </div>`;
 bindNotif(v);
 bindPush(v);
 const bl = $('#bklast');
 if (bl) bkLast(bl);
 const bk = $('#bkexp');
 if (bk) bk.onclick = async () => { const label = bk.textContent; bk.disabled = true; bk.textContent = 'جاري تجهيز الملف...'; try { const r = await buildBackup(S.me); saveCsv(r.csv, r.name); toast('تم تنزيل ' + r.name); } catch (e) { toast('تعذر التصدير: ' + e.message); } finally { bk.disabled = false; bk.textContent = label; } };
}

function vehiclesV(v) {
 if (S.vid) return vehicleV(v);
 const f = S.f; if (!f.site && S.me.site_id && !f._set) { f.site = S.me.site_id; f._set = 1; }
 const list = S.vehicles.filter((x) => (!f.q || hitQ(f.q, x.name, x.plate)) && (!f.site || (f.site === 'none' ? !x.site_id : x.site_id === f.site)) && (!f.st || x.status === f.st));
 v.innerHTML = `<h2 class="ams-h">السيارات (${list.length})</h2><div class="ams-filters"><input id="q" placeholder="بحث بالاسم أو رقم اللوحة" value="${esc(f.q)}"><span id="vbusy" class="muted" style="font-size:12px"></span><select id="fs"><option value="">كل البريمات</option><option value="none" ${f.site === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f.site === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select id="fst"><option value="">كل الحالات</option>${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${f.st === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
 <div class="ams-cards">${list.map((x) => `<button class="ams-card ams-vcard" data-v="${x.id}"><div class="ams-row"><b>${esc(x.name)}</b>${badge(x.status)}</div><p class="muted">اللوحة: ${esc(x.plate || 'لم تسجل بعد')}</p><p class="muted">📍 ${esc(siteName(x.site_id))}</p><p class="muted">👥 ${esc(crewShort(x) || 'بدون طاقم')}</p></button>`).join('')}</div>`;
 const vgo = debounce((val, pos) => { f.q = val; vehiclesV(v); const q2 = $('#q'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } });
 $('#q').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#vbusy'); if (b) b.textContent = 'بيدور...'; vgo(val, pos); };
 $('#fs').onchange = (e) => { f.site = e.target.value; vehiclesV(v); }; $('#fst').onchange = (e) => { f.st = e.target.value; vehiclesV(v); };
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.vid = b.dataset.v; render(); });
}
const CREW_AR = { nurse: 'الممرض', doctor: 'الطبيب', driver: 'السائق' };
const CREW_KEYS = ['nurse', 'doctor', 'driver'];
const staffName = (id) => { const p = (S.staff || []).find((a) => a.id === id); return p ? (p.full_name || p.username) : ''; };
const crewFull = (x) => !!(x.nurse_id && x.doctor_id && x.driver_id);
const crewShort = (x) => CREW_KEYS.map((k) => staffName(x[k + '_id'])).filter(Boolean).join(' · ');
const crewOf = (p) => { const x = (S.vehicles || []).find((v) => v.nurse_id === p.id || v.doctor_id === p.id || v.driver_id === p.id); return x ? x.name : ''; };
function crewChips(x) {
 return CREW_KEYS.map((k) => { const n = staffName(x[k + '_id']); return `<span class="crew-chip ${n ? 'on' : ''}">${CREW_AR[k]}: ${n ? esc(n) : 'غير محدد'}</span>`; }).join('');
}
function crewSel(kind, cur, id, siteId) {
 const list = (S.staff || []).filter((p) => p.role === kind);
 const same = list.filter((p) => p.site_id && p.site_id === siteId), other = list.filter((p) => !(p.site_id && p.site_id === siteId));
 const opt = (p) => `<option value="${p.id}" ${cur === p.id ? 'selected' : ''}>${esc(p.full_name || p.username)} (${esc(p.username)})</option>`;
 return `<label>${CREW_AR[kind]}<select id="${id}"><option value="">بدون</option>${same.length ? `<optgroup label="على نفس البريمة">${same.map(opt).join('')}</optgroup>` : ''}${other.length ? `<optgroup label="باقي الفريق">${other.map(opt).join('')}</optgroup>` : ''}</select></label>`;
}
async function vehicleV(v) {
 const x = S.vehicles.find((a) => a.id === S.vid); const r = S.me.role; const canEdit = EDIT_V.includes(r); const crewEdit = ['gm', 'ceo'].includes(r); const mine = (S.me.site_id && S.me.site_id === x.site_id);
 const canFault = FAULT_ROLES.includes(r) && (['gm', 'maint', 'movement', 'doctors', 'nursing'].includes(r) || mine);
 const fl = S.faults.filter((f) => f.vehicle_id === x.id), il = S.insp.filter((i) => i.vehicle_id === x.id);
 const insIds = il.map((i) => i.id), phN = {};
 if (insIds.length) { const { data: phd } = await sb.from('record_photos').select('entity_id').eq('entity_type', 'inspection').in('entity_id', insIds); (phd || []).forEach((p) => { phN[p.entity_id] = (phN[p.entity_id] || 0) + 1; }); }
 const sm = S.invSum[x.id] || { total: 0, ok: 0, missing: '' };
 v.innerHTML = `<div class="ams-backbar"><button class="ams-back" id="bk">→ رجوع</button></div><div class="ams-card"><div class="ams-vhead"><h2>${esc(x.name)}</h2>${badge(x.status)}</div>
 ${canEdit ? `<div class="ams-form2" style="margin-top:12px"><label>رقم اللوحة<input id="pl" value="${esc(x.plate || '')}" placeholder="الرقم المكتوب على السيارة"></label><label>البريمة<select id="st"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${x.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label>الموديل<input id="md" value="${esc(x.model || '')}"></label>${['gm', 'ceo', 'maint'].includes(r) ? `<label>الحالة<select id="sx">${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}<button class="ams-btn" id="sv">حفظ</button></div>`
 : `<dl class="ams-facts"><div><dt>رقم اللوحة</dt><dd>${esc(x.plate || 'لم تسجل بعد')}</dd></div><div><dt>البريمة</dt><dd>${esc(siteName(x.site_id))}</dd></div><div><dt>الموديل</dt><dd>${esc(x.model || '-')}</dd></div></dl>`}
 <div class="ams-card"><div class="ams-row"><h3>طاقم السيارة</h3>${crewEdit ? '<span class="muted">اختار الاسم وبيتحفظ على طول</span>' : ''}</div>
  ${crewEdit ? `<div class="ams-form2" style="margin-top:8px">${crewSel('nurse', x.nurse_id, 'cn', x.site_id)}${crewSel('doctor', x.doctor_id, 'cd', x.site_id)}${crewSel('driver', x.driver_id, 'cv', x.site_id)}</div>` : `<div class="crew-chips">${crewChips(x)}</div>`}
  <div id="clogbox" style="margin-top:8px"><p class="muted">جاري تحميل سجل الطاقم...</p></div></div>
 ${canFault ? '<button class="ams-btn red" id="fa" style="margin-top:12px">⚠️ تسجيل عطل</button>' : ''}${['gm', 'ceo'].includes(S.me.role) ? '<button class="ams-btn ghost" data-arch="vehicle" data-id="' + x.id + '" style="margin-top:12px">🗄️ إيقاف السيارة</button>' : ''}</div>
 <div class="ams-card"><div class="ams-row"><h3>العهدة (${sm.ok} من ${sm.total})</h3><button class="ams-btn sm ghost" id="invgo">فتح العهدة</button></div><p class="muted">الأصناف الناقصة: ${esc(sm.missing ? String(sm.missing).split('، ').slice(0, 6).join('، ') : 'لا شيء')}</p>${Number(sm.expired) ? `<p class="ams-exp">⚠️ ${sm.expired} صنف منتهي الصلاحية</p>` : ''}${Number(sm.soon_exp) ? `<p class="ams-soon">⏳ ${sm.soon_exp} صنف قرب انتهاء الصلاحية</p>` : ''}</div>
 <div class="ams-card"><h3>الأعطال (${fl.length})</h3>${fl.map((f) => `<p>${f.status === 'resolved' ? '✅' : '🛠️'} ${esc(f.description)} <span class="muted">- ${SEV[f.severity]} - ${FST[f.status]} - ${fmt(f.created_at)}</span></p>`).join('') || '<p class="muted">لا أعطال</p>'}</div>
 <div class="ams-card"><h3>سجل الفحوصات (${il.length})</h3><ul class="ams-hist">${il.map((i) => `<li><div class="ams-row"><b>فحص ${KIND_AR[i.kind]}</b>${badge(i.result)}</div><p class="muted">${fmt(i.created_at)}${i.inspector ? ' · ' + esc(staffName(i.inspector) || '') : ''} ${i.notes ? '- ' + esc(i.notes) : ''}</p>${phN[i.id] ? `<button class="ams-btn sm ghost" data-pi="${i.id}">🖼️ الصور (${phN[i.id]})</button>` : ''}</li>`).join('') || '<li class="muted">لا فحوصات بعد</li>'}</ul></div>`;
 $('#bk').onclick = () => { S.vid = null; render(); };
 $('#invgo').onclick = () => { S.page = 'inv'; S.ivid = x.id; render(); };
 v.querySelectorAll('[data-pi]').forEach((b) => b.onclick = async () => {
  const m = modal(`<h3>صور الفحص</h3><div id="phg"><p class="muted">جاري التحميل...</p></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
  photoGalleryInto(m.querySelector('#phg'), 'inspection', b.dataset.pi);
 });
 if (crewEdit) {
  [['nurse', 'cn'], ['doctor', 'cd'], ['driver', 'cv']].forEach(([k, id]) => {
   const el = $('#' + id); if (!el) return;
   el.onchange = async () => {
    const val = el.value || null;
    const { error } = await sb.from('vehicles').update({ [k + '_id']: val, updated_at: new Date().toISOString() }).eq('id', x.id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    toast('تم تحديث الطاقم'); await loadAll(); render();
   };
  });
 }
 const clogBox = v.querySelector('#clogbox');
 if (clogBox) {
  const { data: lg } = await sb.from('vehicle_crew_log').select('*').eq('vehicle_id', x.id).order('created_at', { ascending: false }).limit(15);
  const lgRows = lg || [];
  clogBox.innerHTML = '<h4 style="margin:6px 0 4px">سجل الطاقم</h4>' + (lgRows.length ? `<ul class="ams-hist">${lgRows.map((r0) => `<li><b>${CREW_AR[r0.role] || r0.role}:</b> ${esc(staffName(r0.profile_id) || 'بدون')} <span class="muted">(بدل ${esc(staffName(r0.prev_profile_id) || 'بدون')}) · ${fmt(r0.created_at)}${r0.by_id ? ' · بواسطة ' + esc(staffName(r0.by_id) || '—') : ''}</span></li>`).join('')}</ul>` : '<p class="muted">مفيش تغييرات مسجلة بعد</p>');
 }
 if (canEdit) $('#sv').onclick = async () => {
  const upd = { plate: $('#pl').value.trim() || null, site_id: $('#st').value || null, model: $('#md').value.trim() || null, updated_at: new Date().toISOString() }; if ($('#sx')) upd.status = $('#sx').value;
  const { error } = await sb.from('vehicles').update(upd).eq('id', x.id); if (error) return toast(error.message.includes('duplicate') ? 'رقم اللوحة مسجل لسيارة أخرى' : 'تعذر الحفظ: ' + error.message);
  toast('تم الحفظ'); await loadAll(); render(); };
 if (canFault) $('#fa').onclick = () => faultModal(x);
}

const CAT_AR = ['جهاز', 'مستهلك', 'دواء', 'محلول'];
const today = () => new Date().toISOString().slice(0, 10);

// ===== صور الحالات والفحوصات =====
const PHOTO_BUCKET = 'record-photos';
const PHOTO_MAX = 5;
const PHOTO_DIM = 1600;
const PHOTO_TARGET = 450 * 1024;
async function compressPhoto(file) {
 try {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, PHOTO_DIM / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  let q = 0.8, blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q));
  while (blob && blob.size > PHOTO_TARGET && q > 0.45) { q = Math.round((q - 0.15) * 100) / 100; blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q)); }
  if (!blob) return { blob: file, width: 0, height: 0 };
  return { blob, width: w, height: h };
 } catch (e) { return { blob: file, width: 0, height: 0 }; }
}
function photoPicker() {
 return `<div class="ams-card"><h3>صور</h3><p class="muted">تقدر تصور من الكاميرا أو تختار من المعرض، لحد ${PHOTO_MAX} صور. الصور بتتصغر تلقائي قبل الرفع، ومحدش بيشوفها غير اللي ليه حق يشوف الحالة نفسها.</p><label class="ams-btn ghost" style="display:inline-block;cursor:pointer;margin-top:6px">📷 اختيار صور<input type="file" id="phin" accept="image/*" multiple style="display:none"></label><div class="ph-grid" id="phprev"></div></div>`;
}
function photoBind(root, store) {
 const inp = root.querySelector('#phin'), box = root.querySelector('#phprev');
 if (!inp || !box) return;
 const draw = () => {
  box.innerHTML = store.map((p, i) => `<div class="ph-item"><img src="${p.url}" alt=""><button type="button" data-phx="${i}" class="ph-x" aria-label="حذف الصورة">×</button><span>${Math.round((p.blob.size || 0) / 1024)} ك.ب</span></div>`).join('');
  box.querySelectorAll('[data-phx]').forEach((b) => b.onclick = () => { const k = Number(b.dataset.phx); URL.revokeObjectURL(store[k].url); store.splice(k, 1); draw(); });
 };
 inp.onchange = async (e) => {
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  for (const f of files) {
   if (store.length >= PHOTO_MAX) { toast(`أقصى عدد ${PHOTO_MAX} صور`); break; }
   if (!/^image\//.test(f.type || '')) continue;
   const c = await compressPhoto(f);
   store.push({ blob: c.blob, width: c.width, height: c.height, url: URL.createObjectURL(c.blob) });
  }
  e.target.value = ''; draw();
 };
 draw();
}
async function uploadPhotos(kind, id, store) {
 if (!store.length) return 0;
 let n = 0;
 for (let i = 0; i < store.length; i++) {
  const p = store[i];
  const path = `${kind}/${id}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await sb.storage.from(PHOTO_BUCKET).upload(path, p.blob, { contentType: 'image/jpeg' });
  if (error) { toast(`تعذر رفع صورة ${i + 1}: ${error.message}`); continue; }
  const { error: e2 } = await sb.from('record_photos').insert({ entity_type: kind, entity_id: id, storage_path: path, mime: 'image/jpeg', bytes: p.blob.size, width: p.width || null, height: p.height || null, uploaded_by: S.me.id });
  if (e2) { toast('تعذر حفظ بيانات صورة: ' + e2.message); continue; }
  n++;
 }
 store.forEach((p) => URL.revokeObjectURL(p.url));
 return n;
}
async function photoGalleryHTML(kind, id) {
 const { data, error } = await sb.from('record_photos').select('*').eq('entity_type', kind).eq('entity_id', id).order('created_at');
 if (error || !data || !data.length) return '';
 const { data: sg } = await sb.storage.from(PHOTO_BUCKET).createSignedUrls(data.map((p) => p.storage_path), 600);
 const m = {}; (sg || []).forEach((s) => { if (s.signedUrl) m[s.path] = s.signedUrl; });
 return `<div class="ams-card"><h3>الصور (${data.length})</h3><div class="ph-grid">${data.map((p) => { const u = m[p.storage_path]; return `<a class="ph-item" href="${u || '#'}" target="_blank" rel="noopener">${u ? `<img src="${u}" alt="" loading="lazy">` : '<span class="muted">تعذر فتح الصورة</span>'}<span>${esc(staffName(p.uploaded_by) || 'غير معروف')} · ${fmt(p.created_at)}</span></a>`; }).join('')}</div><p class="muted">الصور محفوظة بشكل خاص، والرابط بيفضل شغال ١٠ دقايق بس.</p></div>`;
}
async function photoGalleryInto(el, kind, id) { if (!el) return; const h = await photoGalleryHTML(kind, id); if (h) el.innerHTML = h; }

const fmtD = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
const dayDiff = (d) => Math.round((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
const expInfo = (d) => { if (!d) return null; const n = dayDiff(d); if (n < 0) return { cls: 'ams-exp', txt: 'منتهي من ' + Math.abs(n) + ' يوم' }; if (n <= 30) return { cls: 'ams-soon', txt: n === 0 ? 'ينتهي اليوم' : 'قرب الانتهاء (' + n + ' يوم)' }; return null; };
const isOk = (s) => s === 'موجود' || s === 'يعمل';
const onCrew = (x, id) => !!(id && (x.nurse_id === id || x.doctor_id === id || x.driver_id === id));
const myVehicles = () => {
  const r = S.me.role;
  if (['nurse', 'doctor'].includes(r)) return S.vehicles.filter((x) => onCrew(x, S.me.id));
  return S.vehicles;
};
const canEditInv = (x) => {
  const r = S.me.role;
  if (['gm', 'ceo'].includes(r)) return true;
  return ['nurse', 'doctor'].includes(r) && onCrew(x, S.me.id);
};
const catOf = (id) => S.cat.find((c) => c.id === id) || {};
const itemName = (r) => (r.is_custom ? (r.custom_name || 'صنف مضاف') : (catOf(r.catalog_id).name || 'صنف'));
const itemCat = (r) => (r.is_custom ? (r.cat || 'مستهلك') : (catOf(r.catalog_id).category || 'مستهلك'));
const itemOrd = (r) => (r.is_custom ? 900 : (catOf(r.catalog_id).ord ?? 800));
const stOpts = (r) => (itemCat(r) === 'جهاز' ? ['يعمل', 'لا يعمل'] : ['موجود', 'غير موجود']);
const stateBadge = (st) => `<span class="ams-badge ${isOk(st) ? 'ams-ready' : 'ams-notready'}">${esc(st)}</span>`;

async function loadVi(vid) {
  const { data, error } = await sb.from('vehicle_items').select('*').eq('vehicle_id', vid);
  if (error) { S.vi = []; toast('تعذر تحميل العهدة: ' + error.message); return []; }
  S.vi = (data || []).sort((a, b) => itemOrd(a) - itemOrd(b) || itemName(a).localeCompare(itemName(b), 'ar'));
  return S.vi;
}

function invRow(r, editable) {
  const e = expInfo(r.expiry);
  const nm = `${r.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${itemOrd(r) < 800 ? itemOrd(r) + '. ' : ''}${esc(itemName(r))}`;
  return `<button class="ams-item ${isOk(r.state) ? 'on' : 'off'}" ${editable ? `data-vi="${r.id}"` : 'disabled'}>
      <b>${nm}</b>
      <span>${stateBadge(r.state)}${r.qty != null ? ` <span class="ams-code">×${r.qty}${r.unit ? ' ' + esc(r.unit) : ''}</span>` : ''}</span>
      <span class="ams-dates">${r.expiry ? `<span class="${e ? e.cls : 'muted'}">صلاحية: ${esc(fmtD(r.expiry))}${e ? ' - ' + e.txt : ''}</span>` : '<span class="muted">بدون صلاحية مسجلة</span>'}${r.checked_on ? ` · <span class="muted">آخر جرد: ${esc(fmtD(r.checked_on))}</span>` : ''}</span>
    </button>`;
}

function invTable(rows, editable) {
  if (!rows.length) return '<p class="muted">لا أصناف بعد.</p>';
  const byCat = {};
  rows.forEach((r) => { const k = itemCat(r); (byCat[k] ||= []).push(r); });
  return ['جهاز', 'مستهلك', 'دواء', 'محلول', 'مضافة'].filter((k) => byCat[k]).map((k) => `<h4 style="margin:14px 0 6px">${k === 'مضافة' ? 'أصناف مضافة' : k} (${byCat[k].length})</h4>
    <div class="ams-items">${byCat[k].map((r) => invRow(r, editable)).join('')}</div>`).join('');
}

async function invV(v) {
  const vs = myVehicles();
  if (!S.ivid || !vs.some((a) => a.id === S.ivid)) S.ivid = vs[0]?.id || null;
  const x = vs.find((a) => a.id === S.ivid);
  const editable = !!x && canEditInv(x);
  v.innerHTML = `<h2 class="ams-h">العهدة - Ambulance Check List</h2>
    ${vs.length > 12 ? `<label class="ams-mv">السيارة<select id="ivsel">${vs.map((a) => `<option value="${a.id}" ${a.id === S.ivid ? 'selected' : ''}>${esc(a.name)}${a.site_id ? ' - ' + esc(siteName(a.site_id)) : ''}</option>`).join('')}</select></label>` : `<div class="ams-chips" style="margin-bottom:10px">${vs.map((a) => `<button class="ams-code" data-sel="${a.id}" style="${a.id === S.ivid ? 'background:#12326b;color:#fff' : ''}">${esc(a.name)}</button>`).join('') || '<span class="muted">لا سيارات</span>'}</div>`}
    ${x ? '<div class="ams-card" id="invcard"><p class="muted">جاري تحميل العهدة...</p></div>' : '<div class="ams-card muted">لا سيارات متاحة لحسابك</div>'}`;
  v.querySelectorAll('[data-sel]').forEach((b) => b.onclick = () => { S.ivid = b.dataset.sel; render(); });
  const ivsel = v.querySelector('#ivsel'); if (ivsel) ivsel.onchange = () => { S.ivid = ivsel.value; render(); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const card = v.querySelector('#invcard'); if (!card) return;
  const ok = rows.filter((r) => isOk(r.state)).length;
  const exp = rows.filter((r) => r.expiry && dayDiff(r.expiry) < 0).length;
  const soon = rows.filter((r) => r.expiry && dayDiff(r.expiry) >= 0 && dayDiff(r.expiry) <= 30).length;
  card.innerHTML = `<div class="ams-row"><h3>${esc(x.name)} <span class="muted">${esc(siteName(x.site_id))}</span></h3><span class="ams-code">${ok} من ${rows.length}</span></div>
    ${exp ? `<p class="ams-exp">⚠️ ${exp} صنف منتهي الصلاحية</p>` : ''}${soon ? `<p class="ams-soon">⏳ ${soon} صنف قرب انتهاء الصلاحية</p>` : ''}
    <p class="muted">اضغط على أي صنف لتسجيل حالته وكميته وتاريخ صلاحيته.</p>
    <div class="ams-filters" style="grid-template-columns:1fr"><input id="iq" placeholder="بحث باسم الصنف" value="${esc(S.invQ || '')}"><span id="ibusy" class="muted" style="font-size:12px"></span></div>
    ${editable ? '<div class="ams-row" style="gap:8px;margin:6px 0 10px"><button class="ams-btn sm" id="invadd">+ إضافة صنف للسيارة</button><button class="ams-btn sm ghost" id="invall">تحديد الكل موجود</button></div>' : ''}
    ${invTable(rows.filter((r) => !S.invQ || hitQ(S.invQ, itemName(r))), editable)}`;
  const igo = debounce((val, pos) => { S.invQ = val; invV(v); const n2 = document.querySelector('#iq'); if (n2) { n2.focus(); n2.setSelectionRange(pos, pos); } });
  card.querySelector('#iq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = card.querySelector('#ibusy'); if (b) b.textContent = 'بيدور...'; igo(val, pos); };
  if (!editable) return;
  card.querySelector('#invadd').onclick = () => addItemModal(x);
  card.querySelector('#invall').onclick = async () => {
    const bad = rows.filter((r) => !isOk(r.state));
    if (!bad.length) return toast('كل الأصناف مسجلة موجودة');
    const now = new Date().toISOString();
    const dev = bad.filter((r) => stOpts(r)[0] === 'يعمل').map((r) => r.id);
    const oth = bad.filter((r) => stOpts(r)[0] === 'موجود').map((r) => r.id);
    if (dev.length) { const { error } = await sb.from('vehicle_items').update({ state: 'يعمل', checked_on: today(), updated_at: now }).in('id', dev); if (error) return toast('تعذر الحفظ: ' + error.message); }
    if (oth.length) { const { error } = await sb.from('vehicle_items').update({ state: 'موجود', checked_on: today(), updated_at: now }).in('id', oth); if (error) return toast('تعذر الحفظ: ' + error.message); }
    toast('تم تحديد ' + bad.length + ' صنف كموجود'); await loadAll(); render();
  };
  card.querySelectorAll('[data-vi]').forEach((b) => b.onclick = () => itemModal(b.dataset.vi, x));
}

function itemModal(viId, veh) {
  const r0 = S.vi.find((a) => a.id === viId); if (!r0) return;
  const opts = stOpts(r0);
  const m = modal(`<h3>${esc(itemName(r0))} - ${esc(veh.name)}</h3>
    <label>الحالة<select id="is">${opts.map((o) => `<option ${r0.state === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    ${r0.is_custom ? `<label>اسم الصنف<input id="ix" value="${esc(r0.custom_name || '')}"></label><label>النوع<select id="icat">${CAT_AR.map((k) => `<option ${itemCat(r0) === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>` : ''}
    <div class="ams-form2"><label>الكمية<input id="iq" type="number" min="0" value="${r0.qty ?? ''}"></label><label>الوحدة<input id="iu" value="${esc(r0.unit || '')}" placeholder="عدد / علبة / أمبول"></label></div>
    <div class="ams-form2"><label>تاريخ الصلاحية<input id="ie" type="date" value="${r0.expiry || ''}"></label><label>تاريخ آخر جرد<input id="ick" type="date" value="${r0.checked_on || today()}"></label></div>
    <label>ملاحظات<input id="in" value="${esc(r0.notes || '')}"></label>
    <div class="ams-row" style="gap:8px;margin-top:8px"><button class="ams-btn" id="iok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>
    ${r0.is_custom ? '<button class="ams-btn red" id="idel" style="margin-top:8px">حذف الصنف المضاف</button>' : ''}`);
  m.querySelector('#iok').onclick = async () => {
    const upd = { state: m.querySelector('#is').value, qty: m.querySelector('#iq').value === '' ? null : Number(m.querySelector('#iq').value), unit: m.querySelector('#iu').value.trim() || null, expiry: m.querySelector('#ie').value || null, checked_on: m.querySelector('#ick').value || null, notes: m.querySelector('#in').value.trim() || null, updated_at: new Date().toISOString() };
    if (r0.is_custom) { upd.custom_name = m.querySelector('#ix').value.trim() || r0.custom_name; upd.cat = m.querySelector('#icat').value; }
    const { error } = await sb.from('vehicle_items').update(upd).eq('id', viId);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    m.remove(); toast('تم الحفظ'); await loadAll(); render();
  };
  if (r0.is_custom) m.querySelector('#idel').onclick = async () => {
    const b = m.querySelector('#idel');
    if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'متأكد؟ اضغط تاني للحذف'; return; }
    const { error } = await sb.from('vehicle_items').delete().eq('id', viId);
    if (error) return toast('تعذر الحذف: ' + error.message);
    m.remove(); toast('تم حذف الصنف'); await loadAll(); render();
  };
}

function addItemModal(veh) {
  const m = modal(`<h3>إضافة صنف - ${esc(veh.name)}</h3>
    <label>اسم الصنف<input id="an" placeholder="مثال: أمبول أتروبين"></label>
    <div class="ams-form2"><label>الكمية<input id="aq" type="number" min="0" value="1"></label><label>الوحدة<input id="au" placeholder="عدد / علبة / أمبول"></label></div>
    <label>النوع<select id="ac">${CAT_AR.map((k) => `<option ${k === 'مستهلك' ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label>تاريخ الصلاحية (اختياري)<input id="ae" type="date"></label>
    <p class="muted">الصنف المضاف يخص هذه السيارة لوحدها، ومش بيغيّر كتالوج الأصناف.</p>
    <div class="ams-row" style="gap:8px"><button class="ams-btn" id="aok">إضافة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
  m.querySelector('#aok').onclick = async () => {
    const name = m.querySelector('#an').value.trim(); if (!name) return toast('اكتب اسم الصنف');
    const cat = m.querySelector('#ac').value;
    const { error } = await sb.from('vehicle_items').insert({ vehicle_id: veh.id, catalog_id: null, is_custom: true, custom_name: name, cat, unit: m.querySelector('#au').value.trim() || null, qty: m.querySelector('#aq').value === '' ? null : Number(m.querySelector('#aq').value), expiry: m.querySelector('#ae').value || null, state: cat === 'جهاز' ? 'يعمل' : 'موجود', checked_on: today() });
    if (error) return toast('تعذر الإضافة: ' + error.message);
    m.remove(); toast('تمت الإضافة'); await loadAll(); render();
  };
}

function catV(v) {
  const r = S.me.role;
  if (r !== 'gm' && r !== 'ceo') return invV(v);
  v.innerHTML = `<h2 class="ams-h">كتالوج الأصناف (${S.cat.length})</h2>
    <p class="muted">الكمية القياسية لكل صنف. كل سيارة تبدأ بها وتقدر تختلف بعد كده.</p>
    <div class="ams-card"><div style="max-height:520px;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead><tr style="background:#f4f8ff;position:sticky;top:0"><th style="padding:6px">#</th><th style="padding:6px;text-align:right">الصنف</th><th style="padding:6px">النوع</th><th style="padding:6px">الكمية القياسية</th><th style="padding:6px">نشط</th><th style="padding:6px"></th></tr></thead>
      <tbody>${S.cat.map((c) => `<tr style="border-top:1px solid #eef3fa"><td style="padding:5px">${c.ord}</td>
        <td style="padding:5px"><input data-n="${c.id}" value="${esc(c.name)}" style="width:100%;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><select data-c="${c.id}" style="font:inherit;padding:4px">${CAT_AR.map((k) => `<option ${c.category === k ? 'selected' : ''}>${k}</option>`).join('')}</select></td>
        <td style="padding:5px"><input data-q="${c.id}" type="number" min="0" value="${c.std_qty}" style="width:70px;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><input data-a="${c.id}" type="checkbox" ${c.active ? 'checked' : ''}></td><td style="padding:5px"><button class="ams-btn sm ghost" data-arch="item" data-id="${c.id}">🗄️</button></td></tr>`).join('')}</tbody></table></div>
      <button class="ams-btn" id="csave" style="margin-top:10px">حفظ التعديلات</button></div>`;
  v.querySelector('#csave').onclick = async () => {
    const btn = v.querySelector('#csave'); btn.disabled = true;
    let n = 0;
    for (const c of S.cat) {
      const name = v.querySelector(`[data-n="${c.id}"]`).value.trim() || c.name;
      const category = v.querySelector(`[data-c="${c.id}"]`).value;
      const std_qty = Number(v.querySelector(`[data-q="${c.id}"]`).value || 0);
      const active = v.querySelector(`[data-a="${c.id}"]`).checked;
      if (name === c.name && category === c.category && std_qty === c.std_qty && active === c.active) continue;
      const { error } = await sb.from('catalog_items').update({ name, category, std_qty, active }).eq('id', c.id);
      if (error) { toast('تعذر حفظ ' + c.name + ': ' + error.message); btn.disabled = false; return; }
      n++;
    }
    toast(n ? 'تم حفظ ' + n + ' تعديل' : 'مفيش تعديلات');
    await loadAll(); render();
  };
}

function faultModal(x) {
 const m = modal(`<h3>تسجيل عطل - ${esc(x.name)}</h3><label>وصف العطل<textarea id="fd" rows="3" placeholder="مثال: الفرامل لا تعمل"></textarea></label><label>الخطورة<select id="fv"><option value="major">جسيم (السيارة غير جاهزة)</option><option value="minor">بسيط</option></select></label><button class="ams-btn red" id="fok">تسجيل العطل</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
 m.querySelector('#fok').onclick = async () => { const d = m.querySelector('#fd').value.trim(); if (!d) return toast('اكتب وصف العطل');
  const { error } = await sb.from('faults').insert({ vehicle_id: x.id, description: d, severity: m.querySelector('#fv').value }); if (error) return toast('تعذر التسجيل: ' + error.message);
  m.remove(); toast('تم تسجيل العطل'); await loadAll(); render(); };
}
function sitesV(v) {
 const canManage = ['gm', 'ceo'].includes(S.me.role);
 const vsOf = (id) => S.vehicles.filter((x) => x.site_id === id);
 v.innerHTML = `<h2 class="ams-h">البريمات (${S.sites.length})</h2>${canManage ? '<div class="ams-card"><h3>إضافة بريمة جديدة</h3><div class="ams-form2"><label>اسم البريمة<input id="ns" placeholder="مثال: بريمة 2"></label><button class="ams-btn" id="ad">إضافة بريمة</button></div><p class="muted">بعد إضافة البريمة تقدر تنقل لها السيارات من تبويب السيارات، وتضيف له الفريق من تبويب الموظفون.</p></div>' : ''}
 <div class="ams-cards">${S.sites.map((s) => { const vs = vsOf(s.id); const withCrew = vs.filter((x) => crewFull(x)).length; return `<div class="ams-card"><div class="ams-row"><b>📍 ${esc(s.name)}</b><span class="ams-code">${vs.length} سيارة</span></div><p class="muted">👥 طواقم كاملة: ${withCrew} من ${vs.length}</p><div class="ams-chips">${vs.map((x) => `<span class="ams-code" style="cursor:pointer" data-v="${x.id}">${esc(x.name)}</span>`).join('') || '<span class="muted">لا سيارات</span>'}</div>${canManage ? `<div class="ams-row" style="margin-top:10px"><button class="ams-btn sm ghost" data-rn="${s.id}">تعديل الاسم</button><button class="ams-btn sm ghost" data-arch="site" data-id="${s.id}">🗄️ إيقاف</button></div>` : ''}</div>`; }).join('') || '<div class="ams-card muted">لم تضف بريمات بعد</div>'}</div>`;
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.page = 'vehicles'; S.vid = b.dataset.v; render(); });
 if (canManage) {
  $('#ad').onclick = async () => { const n = $('#ns').value.trim(); if (!n) return toast('اكتب اسم البريمة'); const b = $('#ad'); b.disabled = true; const { error } = await sb.from('sites').insert({ name: n }); if (error) { b.disabled = false; return toast('تعذر الإضافة: ' + error.message); } toast('تمت إضافة البريمة'); await loadAll(); render(); };
  v.querySelectorAll('[data-rn]').forEach((b) => b.onclick = () => {
   const st = S.sites.find((x) => x.id === b.dataset.rn);
   const m = modal(`<h3>تعديل اسم البريمة</h3><label>الاسم<input id="rn2" value="${esc(st.name)}"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="rok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
   m.querySelector('#rok').onclick = async () => { const n = m.querySelector('#rn2').value.trim(); if (!n) return toast('اكتب الاسم'); const { error } = await sb.from('sites').update({ name: n }).eq('id', st.id); if (error) return toast('تعذر الحفظ: ' + error.message); m.remove(); toast('تم تعديل الاسم'); await loadAll(); render(); };
  });
 }
}

function faultsV(v) {
 const r = S.me.role, mgr = ['gm', 'maint'].includes(r); const open = S.faults.filter((f) => f.status !== 'resolved'), done = S.faults.filter((f) => f.status === 'resolved');
 const row = (f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<div class="ams-card"><div class="ams-row"><b>${esc(x?.name)} <span class="muted">${esc(siteName(x?.site_id))}</span></b><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span></div><p>${esc(f.description)}</p><p class="muted">${FST[f.status]} - ${fmt(f.created_at)} - بلغ: ${esc(staffName(f.reported_by) || ROLE[f.reporter_role] || '-')}</p>${mgr && f.status !== 'resolved' ? `<div class="ams-row"><button class="ams-btn sm ghost" data-ip="${f.id}">جاري الإصلاح</button><button class="ams-btn sm" data-rs="${f.id}">تم الإصلاح</button></div>` : ''}</div>`; };
 v.innerHTML = `<h2 class="ams-h">${mgr ? 'قائمة الصيانة' : 'الأعطال'} (${open.length} مفتوح)</h2>${open.map(row).join('') || '<div class="ams-card muted">لا توجد أعطال مفتوحة</div>'}${done.length ? `<h3>تم إصلاحها</h3>${done.slice(0, 20).map(row).join('')}` : ''}`;
 v.querySelectorAll('[data-ip]').forEach((b) => b.onclick = async () => { await sb.from('faults').update({ status: 'in_progress' }).eq('id', b.dataset.ip); const f = S.faults.find((a) => a.id === b.dataset.ip); await sb.from('vehicles').update({ status: 'UNDER MAINTENANCE' }).eq('id', f.vehicle_id); await loadAll(); render(); });
 v.querySelectorAll('[data-rs]').forEach((b) => b.onclick = () => { const f = S.faults.find((a) => a.id === b.dataset.rs); const x = S.vehicles.find((a) => a.id === f.vehicle_id);
  const m = modal(`<h3>إغلاق العطل - ${esc(x.name)}</h3><label>ملاحظة الإصلاح<textarea id="rn" rows="2"></textarea></label><label>حالة السيارة بعد الإصلاح<select id="rs"><option value="READY">جاهزة للتشغيل</option><option value="PENDING">قيد الاستكمال (تحتاج إعادة فحص)</option></select></label><button class="ams-btn" id="ok">تأكيد</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
  m.querySelector('#ok').onclick = async () => { await sb.from('faults').update({ status: 'resolved', resolution: m.querySelector('#rn').value, resolved_at: new Date().toISOString() }).eq('id', f.id);
   const still = S.faults.some((a) => a.vehicle_id === f.vehicle_id && a.id !== f.id && a.status !== 'resolved' && a.severity === 'major');
   await sb.from('vehicles').update({ status: still ? 'NOT READY' : m.querySelector('#rs').value, updated_at: new Date().toISOString() }).eq('id', f.vehicle_id); m.remove(); toast('تم إغلاق العطل'); await loadAll(); render(); }; });
}
function inspCalc(ans, shortages) {
  const why = []; let crit = 0, warn = 0;
  INSP7.forEach((i) => { if (i.jard) return; if (ans[i.id] === 'لا') { why.push(i.t); if (i.crit) crit++; else warn++; } });
  if (shortages > 0) { why.push('نواقص في الجرد: ' + shortages + ' صنف'); crit++; }
  return { status: crit ? 'PENDING' : warn ? 'WARNING' : 'READY', why };
}

async function inspectV(v) {
  const r = S.me.role;
  let vs = S.vehicles;
  if (['nurse', 'doctor'].includes(r)) vs = vs.filter((x) => onCrew(x, S.me.id));
  if (['nurse', 'doctor'].includes(r) && !vs.length) { v.innerHTML = '<h2 class="ams-h">الفحص</h2><div class="ams-card">مش متعين على سيارة لسه. لما المدير يحطك على سيارة هتلاقيها هنا.</div>'; return; }
  const ans = S.ans || (S.ans = {});
  const x = vs.find((a) => a.id === S.ivSel);
  v.innerHTML = `<h2 class="ams-h">فحص التسليم والتسلّم</h2>
    <label class="ams-mv">السيارة${['nurse', 'doctor'].includes(r) ? ' (سيارات بريمتك فقط)' : ''}<select id="iv"><option value="">اختر السيارة</option>${vs.map((a) => `<option value="${a.id}" ${S.ivSel === a.id ? 'selected' : ''}>${esc(a.name)} - ${esc(siteName(a.site_id))}</option>`).join('')}</select></label>
    <div id="ck">${x ? '<div class="ams-card muted">جاري تحميل العهدة...</div>' : '<div class="ams-card muted">اختر السيارة عشان تبدأ الفحص.</div>'}</div>`;
  $('#iv').onchange = (e) => { S.ivSel = e.target.value; S.ans = {}; S.jopen = 0; inspectV(v); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const ck = v.querySelector('#ck'); if (!ck) return;
  const shorts = () => S.vi.filter((q) => !isOk(q.state)).length;
  const jRow = (q) => {
    const o = stOpts(q);
    return `<div class="ams-jrow" data-jr="${q.id}"><span class="jn">${q.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${esc(itemName(q))}${q.qty != null ? ` <span class="ams-code">×${q.qty}</span>` : ''}</span>
      <span class="yn"><button data-js="${q.id}" data-v="${o[0]}" class="${isOk(q.state) ? 'ony' : ''}">${o[0]}</button><button data-js="${q.id}" data-v="${o[1]}" class="${isOk(q.state) ? '' : 'onn'}">${o[1]}</button></span>
      <input type="date" data-je="${q.id}" value="${q.expiry || ''}" aria-label="تاريخ الصلاحية"></div>`;
  };
  ck.innerHTML = `<div class="ams-card"><h3>بنود النموذج</h3>
      ${INSP7.map((i) => {
        if (i.jard) return `<div class="ams-item"><span>${esc(i.t)}<em>*</em></span><span class="yn" id="jans"></span></div>`;
        const a = ans[i.id] || 'نعم';
        return `<div class="ams-item"><span>${esc(i.t)}${i.crit ? '<em>*</em>' : ''}</span><span class="yn"><button data-y="${i.id}" class="${a === 'نعم' ? 'ony' : ''}">نعم</button><button data-n="${i.id}" class="${a === 'لا' ? 'onn' : ''}">لا</button></span></div>`;
      }).join('')}</div>
    <div class="ams-card"><div class="ams-row"><h3>الجرد <span id="jcnt"></span></h3><button class="ams-btn sm ghost" id="jtog">${S.jopen ? 'إغلاق الجرد' : 'فتح الجرد'}</button></div>
      <p class="muted" id="jshort"></p>
      ${S.jopen ? `<div class="ams-jlist">${S.vi.map(jRow).join('')}</div>` : ''}</div>
    <div class="ams-card ams-result" id="rs"></div>
    <label class="ams-mv" style="max-width:none">ملاحظات<textarea id="nt" rows="2"></textarea></label>
    ${photoPicker()}
    <button class="ams-btn big" id="sub">حفظ الفحص</button>`;
  const ph = []; photoBind(ck, ph);
  const counts = () => {
    const sh = shorts();
    ck.querySelector('#jcnt').textContent = `(${S.vi.length - sh} من ${S.vi.length})`;
    ck.querySelector('#jshort').textContent = sh ? 'النواقص: ' + S.vi.filter((q) => !isOk(q.state)).map((q) => itemName(q)).slice(0, 10).join('، ') : 'مفيش نواقص';
    ck.querySelector('#jans').innerHTML = stateBadge(sh ? 'غير موجود' : 'موجود');
    const c = inspCalc(ans, sh);
    ck.querySelector('#rs').innerHTML = `<h3>النتيجة المتوقعة: ${badge(c.status)}</h3>${c.why.length ? `<ul>${c.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="muted">كل البنود نعم</p>'}`;
  };
  counts();
  ck.querySelectorAll('[data-y]').forEach((b) => b.onclick = () => { ans[b.dataset.y] = 'نعم'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.y ? 'ony' : ''); counts(); });
  ck.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { ans[b.dataset.n] = 'لا'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.n ? 'onn' : ''); counts(); });
  ck.querySelector('#jtog').onclick = () => { S.jopen = S.jopen ? 0 : 1; inspectV(v); };
  ck.querySelectorAll('[data-js]').forEach((b) => b.onclick = async () => {
    const id = b.dataset.js, val = b.dataset.v;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ state: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    row.state = val; row.checked_on = today();
    const jr = ck.querySelector(`[data-jr="${id}"]`);
    jr.querySelectorAll('[data-js]').forEach((bb) => { bb.className = bb.dataset.v === val ? (isOk(val) ? 'ony' : 'onn') : ''; });
    counts();
  });
  ck.querySelectorAll('[data-je]').forEach((inp) => inp.onchange = async () => {
    const id = inp.dataset.je, val = inp.value || null;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ expiry: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر حفظ الصلاحية: ' + error.message);
    row.expiry = val; row.checked_on = today(); toast('تم حفظ تاريخ الصلاحية');
  });
  ck.querySelector('#sub').onclick = async () => {
    const sh = shorts(); const c = inspCalc(ans, sh);
    const btn = ck.querySelector('#sub'); btn.disabled = true;
    const itemsAns = {};
    INSP7.forEach((i) => { itemsAns[i.id] = i.jard ? (sh ? 'لا' : 'نعم') : (ans[i.id] || 'نعم'); });
    const snap = S.vi.map((q) => ({ name: itemName(q), state: q.state, qty: q.qty, expiry: q.expiry }));
    const notes = (ck.querySelector('#nt').value || '').trim();
    const { data: ins, error } = await sb.from('inspections').insert({ vehicle_id: x.id, kind: 'handover', inspector: S.me.id, items: itemsAns, result: c.status, notes: notes + (sh ? (notes ? ' | ' : '') + 'نواقص: ' + sh + ' صنف' : ''), jard: snap }).select().single();
    if (error) { btn.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
    if (ph.length) { btn.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('inspection', ins.id, ph); toast(n ? `تم حفظ الفحص ورفع ${n} صورة` : 'تم حفظ الفحص، لكن الصور لم ترفع'); } else toast('تم حفظ الفحص');
    S.ans = {}; S.ivSel = ''; S.jopen = 0; await loadAll(); S.page = 'vehicles'; render();
  };
}

const emptyCard = (t, sub, act) => `<div class="ams-card empty-card"><div class="eic">🔍</div><b>${t}</b><p class="muted">${sub}</p>${act || ''}</div>`;
function editStaff(p, after) {
 const pv = privOf(p.id); const canRole = ['gm', 'ceo'].includes(S.me.role);
 const m = modal(`<h3>تعديل بيانات ${esc(p.full_name || p.username)}</h3><div class="ams-form2">
  <label>الاسم<input id="ef" value="${esc(p.full_name || '')}"></label>
  <label>رقم الهاتف<input id="ep" value="${esc(pv.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></label>
  <label>الرقم القومي<input id="ei" value="${esc(pv.national_id || '')}" inputmode="numeric" placeholder="14 رقم"></label>
  ${canRole ? `<label>الوظيفة<select id="er">${['nurse', 'doctor', 'driver'].map((r) => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label>` : ''}
  <label>البريمة<select id="es"><option value="">بدون بريمة</option>${S.sites.map((x) => `<option value="${x.id}" ${p.site_id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
 </div><p class="muted">رقم الهاتف والرقم القومي بيشوفهم المدير العام ومدير عام الشركة ومدير قسم الموظف بس.</p>
 <div class="ams-row" style="margin-top:12px"><button class="ams-btn" id="eok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#eok').onclick = async () => {
  const name = m.querySelector('#ef').value.trim(); if (!name) return toast('اكتب الاسم');
  const b = m.querySelector('#eok'); b.disabled = true;
  const up = { full_name: name, site_id: m.querySelector('#es').value || null }; if (canRole) up.role = m.querySelector('#er').value;
  const { error } = await sb.from('profiles').update(up).eq('id', p.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  const { error: e2 } = await sb.from('staff_private').upsert({ profile_id: p.id, phone: m.querySelector('#ep').value.trim() || null, national_id: m.querySelector('#ei').value.trim() || null, updated_at: new Date().toISOString() });
  if (e2) { b.disabled = false; return toast('تعذر حفظ الهاتف والرقم القومي: ' + e2.message); }
  m.remove(); toast('تم الحفظ'); await loadAll(); after();
 };
}
const staffLine = (p) => `<p class="muted">📞 ${esc(privOf(p.id).phone || 'غير مسجل')} · 🆔 ${esc(privOf(p.id).national_id || 'غير مسجل')}</p>`;

function teamV(v) {
 const all = S.staff || [];
 const isMgr = (p) => ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(p.role);
 const cur = S.teamTab || 'all', q = S.teamQ || '';
 const cnt = (r) => all.filter((p) => p.role === r).length;
 const canEdit = ['gm', 'ceo'].includes(S.me.role);
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = all.filter((p) => {
  if (cur === 'mgr') { if (!isMgr(p)) return false; } else if (cur !== 'all' && p.role !== cur) return false;
  return !q || hitQ(q, ...hay(p));
 }).sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || ''), 'ar'));
 const tabs = [['all', 'الكل'], ['doctor', 'الأطباء'], ['nurse', 'التمريض'], ['driver', 'السائقين'], ['mgr', 'الإدارة']];
 v.innerHTML = `<h2 class="ams-h">الموظفون (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">👨‍⚕️ الأطباء <b>${cnt('doctor')}</b></div>
  <div class="team-chip">💉 التمريض <b>${cnt('nurse')}</b></div>
  <div class="team-chip">🚑 السائقون <b>${cnt('driver')}</b></div>
  <div class="team-chip">🗂️ الإدارة <b>${all.filter(isMgr).length}</b></div>
 </div>
 <div class="team-tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${cur === k ? 'on' : ''}">${t}</button>`).join('')}</div>
 <div class="ams-filters" style="grid-template-columns:1fr"><input id="tq" placeholder="بحث بالاسم أو الرقم الوظيفي أو الهاتف أو الرقم القومي" value="${esc(S.teamQ || '')}"><span id="tbusy" class="muted" style="font-size:12px"></span></div>
 ${canEdit ? `<div class="ams-card"><h3>إضافة مستخدم جديد</h3><div class="ams-form2">
   <label>الوظيفة<select id="nr"><option value="doctor">طبيب</option><option value="nurse">ممرض</option><option value="driver">سائق</option></select></label>
   <label>الاسم<input id="nn" placeholder="اسم الموظف"></label>
   <label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label>
   <label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label>
   <label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label>
   <label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
   <button class="ams-btn" id="na">إنشاء الحساب</button></div>
   <p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور يظهران مرة واحدة بعد الإنشاء، سلمهما للموظف.</p></div>
   <div class="ams-card"><h3>استيراد الموظفين من ملف</h3><p class="muted">ارفع ملف Excel أو CSV فيه الأسماء والوظائف (وكمان الهاتف والرقم القومي والبريمة لو موجودين). هتشوف مراجعة لكل صف قبل إنشاء أي حساب، والصفوف اللي فيها مشكلة مش هتتنشئ. والبريمة اللي مش موجودة بتتعمل تلقائي.</p><div class="ams-form2"><label>الملف<input type="file" id="impfile" accept=".xlsx,.xls,.csv"></label><button class="ams-btn" id="impgo">مراجعة الملف</button></div><p class="muted">بعد الإنشاء هينزل ملف فيه الرقم الوظيفي وكلمة المرور لكل واحد، وكلمات المرور مش هتظهر على الشاشة.</p></div>` : ''}
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name || p.username)}</b><span class="ams-badge ams-pend">${ROLE[p.role] || p.role}</span></div>
   <p class="muted">الرقم الوظيفي (للدخول): <span class="ams-code">${esc(p.username || '')}</span></p>
   ${staffLine(p)}
   <p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}${crewOf(p) ? ' · 🚑 ' + esc(crewOf(p)) : ''}</p>
   ${canEdit && !isMgr(p) ? `<div class="ams-row" style="margin-top:6px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:170px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select data-pr="${p.id}" style="max-width:130px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="nurse" ${p.role === 'nurse' ? 'selected' : ''}>ممرض</option><option value="doctor" ${p.role === 'doctor' ? 'selected' : ''}>طبيب</option><option value="driver" ${p.role === 'driver' ? 'selected' : ''}>سائق</option></select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">كلمة مرور جديدة</button><button class="ams-btn sm ghost" data-arch="staff" data-id="${p.id}">🗄️ إيقاف</button></div>` : ''}
 </div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم وظيفي أو رقم هاتف.', '<button class="ams-btn sm ghost" id="tclear">مسح البحث</button>') : emptyCard('مفيش حد في القسم ده', 'اختار قسم تاني من فوق، أو ضيف موظف جديد من الخانة اللي فوق.'))}</div>`;
 v.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.teamTab = b.dataset.t; teamV(v); });
 const tgo = debounce((val, pos) => { S.teamQ = val; teamV(v); const n = $('#tq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#tq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#tbusy'); if (b) b.textContent = 'بيدور...'; tgo(val, pos); };
 if ($('#tclear')) $('#tclear').onclick = () => { S.teamQ = ''; teamV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم تحديث البريمة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-pr]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ role: s.value }).eq('id', s.dataset.pr); if (error) return toast('تعذر تغيير الوظيفة: ' + error.message); toast('تم تغيير الوظيفة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(all.find((x) => x.id === b.dataset.ed), () => teamV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم إنشاء الحساب</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمهما للموظف الآن.</p><button class="ams-btn" data-close="1">تم</button>`);
 if ($('#impgo')) $('#impgo').onclick = async () => { const f = $('#impfile').files[0]; if (!f) return toast('اختار ملف الأول'); $('#impgo').disabled = true; try { await openImport({ file: f, sites: S.sites, staff: S.staff, modal, toast, onDone: async () => { await loadAll(); teamV(v); } }); } catch (e) { toast('تعذر قراءة الملف: ' + e.message); } finally { const b = $('#impgo'); if (b) b.disabled = false; } };
 if ($('#na')) $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { show(await call({ action: 'create', role: $('#nr').value, full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() })); await loadAll(); teamV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

function staffV(v) {
 const roles = MANAGES[S.me.role]; const f = S.siteSel; const mine = S.staff.filter((p) => roles.includes(p.role));
 const q = (S.staffQ || '').toLowerCase();
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = mine.filter((p) => (!f || p.site_id === f) && (!q || hitQ(q, ...hay(p))));
 v.innerHTML = `<h2 class="ams-h">الفريق (${mine.length})</h2><div class="ams-card"><h3>إضافة فرد جديد</h3><div class="ams-form2">${roles.length > 1 ? `<label>الوظيفة<select id="nr">${roles.map((r) => `<option value="${r}">${ROLE[r]}</option>`).join('')}</select></label>` : ''}<label>الاسم<input id="nn" placeholder="اسم الفرد"></label><label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label><label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label><label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label><label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><button class="ams-btn" id="na">إنشاء حساب</button></div><p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور تظهران مرة واحدة بعد الإنشاء، سلمهما للفرد.</p></div>
 <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="fl"><option value="">كل البريمات</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><input id="sq" placeholder="بحث بالاسم أو الهاتف أو الرقم القومي" value="${esc(S.staffQ || '')}"></div>
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name)} <span class="ams-code">${esc(p.username)}</span></b><span class="muted">${ROLE[p.role]}</span></div>${staffLine(p)}<p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}</p><div class="ams-row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:200px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">إعادة تعيين كلمة المرور</button></div></div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم هاتف أو رقم قومي.', '<button class="ams-btn sm ghost" id="sclear">مسح البحث</button>') : emptyCard('مفيش أفراد لسه', 'ضيف أول فرد من الخانة اللي فوق، واختار له بريمة.'))}</div>`;
 $('#fl').onchange = (e) => { S.siteSel = e.target.value; staffV(v); };
 const sgo = debounce((val, pos) => { S.staffQ = val; staffV(v); const n = $('#sq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#sq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#sbusy'); if (b) b.textContent = 'بيدور...'; sgo(val, pos); };
 if ($('#sclear')) $('#sclear').onclick = () => { S.staffQ = ''; staffV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم نقل الفرد'); await loadAll(); staffV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(mine.find((x) => x.id === b.dataset.ed), () => staffV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم بنجاح</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمها للفرد الآن. لن تظهر مرة أخرى.</p><button class="ams-btn" data-close="1">تم</button>`);
 $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { const j = await call({ action: 'create', role: $('#nr') ? $('#nr').value : roles[0], full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() }); show(j); await loadAll(); staffV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

const vName = (id) => (S.vehicles.find((x) => x.id === id) || {}).name || '';
const TA = 'width:100%;font:inherit;padding:10px;border:1px solid #c8d5ea;border-radius:10px;margin-top:6px;box-sizing:border-box';
const caseField = (k, x) => `<p class="muted" style="margin:4px 0"><b>${k}:</b> ${esc(x)}</p>`;
function caseDetailHTML(c) {
 const f = [caseField('اسم الحالة', c.case_name)];
 if (c.national_id) f.push(caseField('الرقم القومي', c.national_id));
 if (c.phone) f.push(caseField('رقم الجوال', c.phone));
 if (c.age) f.push(caseField('السن', c.age));
 if (c.sex) f.push(caseField('النوع', c.sex === 'male' ? 'ذكر' : c.sex === 'female' ? 'أنثى' : c.sex));
 if (c.description) f.push(caseField('وصف الحالة', c.description));
 if (c.diagnosis) f.push(caseField('التشخيص', c.diagnosis));
 if (c.meds) f.push(caseField('الأدوية المصروفة', c.meds));
 if (c.final_report) f.push(caseField('التقرير النهائي', c.final_report));
 f.push(caseField('التاريخ', new Date(c.created_at).toLocaleString('ar-EG')));
 f.push(caseField('البريمة', siteName(c.site_id)));
 if (c.vehicle_id) f.push(caseField('السيارة', vName(c.vehicle_id)));
 return f.join('');
}
const unreadCases = () => (S.cases || []).filter((c) => !(S.reads || new Set()).has(c.id));
async function markCaseRead(id) {
 if (!id) return;
 S.reads = S.reads || new Set();
 if (S.reads.has(id)) return;
 S.reads.add(id);
 const { error } = await sb.from('case_reads').insert({ profile_id: S.me.id, case_id: id });
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعار: ' + error.message);
}
async function markAllCasesRead() {
 const list = unreadCases();
 if (!list.length) return;
 S.reads = S.reads || new Set();
 list.forEach((c) => S.reads.add(c.id));
 const { error } = await sb.from('case_reads').insert(list.map((c) => ({ profile_id: S.me.id, case_id: c.id })));
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعارات: ' + error.message);
}

const VAPID_PUB = 'BGFtSUtI_oFKU7Rq70XnUxupf9ZHQRgaEQpsvSFSjrTxdAG6jm-48M0hcwTwhgwLCMgv6obeoPptMxMUxim0074';
const pushSupported = () => ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const b64ToU8 = (s) => { const pad = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
async function pushReg() { try { return await navigator.serviceWorker.ready; } catch (e) { return null; } }
async function pushState() {
 if (!pushSupported()) return 'unsupported';
 if (Notification.permission === 'denied') return 'denied';
 const reg = await pushReg(); if (!reg) return 'unsupported';
 const sub = await reg.pushManager.getSubscription();
 return (Notification.permission === 'granted' && sub) ? 'on' : 'off';
}
async function enablePush() {
 if (!pushSupported()) return toast('المتصفح ده مش بيدعم الإشعارات');
 const perm = await Notification.requestPermission();
 if (perm !== 'granted') return toast('لازم تسمح بالإشعارات من إعدادات المتصفح');
 const reg = await pushReg(); if (!reg) return toast('الإشعارات مش متاحة دلوقتي');
 let sub = await reg.pushManager.getSubscription();
 if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUB) });
 const j = sub.toJSON();
 const { error } = await sb.from('push_subscriptions').upsert({ profile_id: S.me.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: (navigator.userAgent || '').slice(0, 200) }, { onConflict: 'endpoint' });
 if (error) return toast('تعذر تفعيل الإشعارات: ' + error.message);
 S.pushSt = 'on'; toast('تم تفعيل الإشعارات على الجهاز ده'); render();
}
async function disablePush() {
 const reg = await pushReg(); if (!reg) return;
 const sub = await reg.pushManager.getSubscription();
 if (sub) { const ep = sub.endpoint; await sb.from('push_subscriptions').delete().eq('endpoint', ep); await sub.unsubscribe(); }
 S.pushSt = 'off'; toast('تم إيقاف الإشعارات على الجهاز ده'); render();
}
function pushCard() {
 const st = S.pushSt || 'off';
 if (st === 'on') return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات مفعّلة</h3><button class="ams-btn sm ghost" id="pushoff">إيقاف</button></div><p class="muted">هيوصلك إشعار على الجهاز ده أول ما تتحفظ حالة جديدة.</p></div>`;
 if (st === 'unsupported') return `<div class="ams-card push-card"><h3>🔔 الإشعارات</h3><p class="muted">المتصفح ده مش بيدعم الإشعارات. افتح التطبيق من كروم أو سفاري على الموبايل.</p></div>`;
 if (st === 'denied') return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات</h3><button class="ams-btn sm" id="pushon">تفعيل الإشعارات</button></div><p class="muted">لو الإشعارات مش بتوصل: افتح إعدادات الموقع في المتصفح واسمح بالإشعارات، وبعدها اضغط «تفعيل الإشعارات».</p></div>`;
 if (isIOS() && !isStandalone()) return `<div class="ams-card push-card"><h3>🔔 الإشعارات على الآيفون</h3><p class="muted">لازم تضيف التطبيق للشاشة الرئيسية الأول: من سفاري اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من الأيقونة الجديدة واضغط «تفعيل الإشعارات».</p></div>`;
 return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات</h3><button class="ams-btn sm" id="pushon">تفعيل الإشعارات</button></div><p class="muted">فعّل الإشعارات عشان يوصلك تنبيه بصوت على الموبايل أول ما تتحفظ حالة جديدة، حتى لو التطبيق مقفول. الإشعار مافيهوش بيانات مريض.</p></div>`;
}
function bindPush(v) {
 const on = v.querySelector('#pushon'); if (on) on.onclick = () => { on.disabled = true; enablePush().finally(() => { on.disabled = false; }); };
 const off = v.querySelector('#pushoff'); if (off) off.onclick = () => { off.disabled = true; disablePush().finally(() => { off.disabled = false; }); };
}
async function notifyCase(id) { try { await sb.functions.invoke('send-push', { body: { case_id: id } }); } catch (e) { } }
function notifCard() {
 const list = unreadCases();
 if (!list.length) return '';
 const rows = list.slice(0, 8).map((c) => `<div class="notif-row"><div class="notif-main"><b>حالة جديدة #${esc(c.case_no)}</b><span class="muted">📍 ${esc(siteName(c.site_id || (S.vehicles.find((v) => v.id === c.vehicle_id) || {}).site_id))}${c.vehicle_id ? ' · 🚑 ' + esc(vName(c.vehicle_id)) : ''}</span><small class="muted">${fmt(c.created_at)}${c.created_by ? ' · سجّلها ' + esc(staffName(c.created_by) || 'موظف') : ''}</small></div><button class="ams-btn sm" data-nc="${c.id}">عرض</button></div>`).join('');
 return `<div class="ams-card notif-card"><div class="ams-row"><h3>🔔 إشعارات <span class="notif-badge">${list.length}</span></h3><button class="ams-btn sm ghost" id="nreadall">تحديد الكل كمقروء</button></div><p class="muted">فيه ${list.length} حالة جديدة محتاجة مراجعتك. الإشعار مافيهوش بيانات مريض، افتح الحالة عشان تشوف التفاصيل.</p>${rows}${list.length > 8 ? `<p class="muted">وفيه ${list.length - 8} كمان في تبويب الحالات</p>` : ''}</div>`;
}
function bindNotif(v) {
 v.querySelectorAll('[data-nc]').forEach((b) => b.onclick = async () => { const c = (S.cases || []).find((x) => x.id === b.dataset.nc); if (!c) return; await markCaseRead(c.id); openCase(c); render(); });
 const all = v.querySelector('#nreadall');
 if (all) all.onclick = async () => { await markAllCasesRead(); toast('تم تحديد الإشعارات كمقروءة'); render(); };
}
function openCase(c) {
 markCaseRead(c.id);
 const canClose = c.status === 'open' && (['gm', 'ceo'].includes(S.me.role) || c.created_by === S.me.id);
 const m = modal(`<h3>حالة #${c.case_no}</h3><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span>${caseDetailHTML(c)}${canClose ? `<label>التقرير النهائي<textarea id="fr" rows="4" style="${TA}"></textarea></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="closec">إغلاق الحالة</button></div>` : ''}<div id="phg"></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
 photoGalleryInto(m.querySelector('#phg'), 'case', c.id);
 if (canClose) m.querySelector('#closec').onclick = async () => {
  const fr = m.querySelector('#fr').value.trim();
  if (!fr) return toast('اكتب التقرير النهائي');
  const b = m.querySelector('#closec'); b.disabled = true;
  const { error } = await sb.from('cases').update({ status: 'closed', final_report: fr, closed_at: new Date().toISOString() }).eq('id', c.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  m.remove(); toast('تم إغلاق الحالة'); await loadAll(); render();
 };
}
function newCase() {
 const mySite = S.me.site_id || '';
 const canPick = ['gm', 'ceo'].includes(S.me.role);
 const vehOf = (siteId) => S.vehicles.filter((x) => !siteId || x.site_id === siteId);
 const vopts = (siteId) => vehOf(siteId).map((x) => `<option value="${x.id}">${esc(x.name)}${x.plate ? ' - ' + esc(x.plate) : ''}</option>`).join('');
 const m = modal(`<h3>حالة جديدة</h3><div class="ams-form2">
  <label>اسم الحالة<input id="cn"></label>
  <label>الرقم القومي<input id="cid" inputmode="numeric"></label>
  <label>رقم الجوال<input id="cph" inputmode="tel"></label>
  <label>السن<input id="ca" type="number" min="0" max="130"></label>
  <label>النوع<select id="cs"><option value="">غير محدد</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
  ${canPick ? `<label>البريمة<select id="csite"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${mySite === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
  <label>السيارة<select id="cv"><option value="">بدون</option>${vopts(mySite)}</select></label>
 </div>
 <label>وصف الحالة<textarea id="cd" rows="3" style="${TA}"></textarea></label>
 <label>التشخيص أثناء النقل<textarea id="cdx" rows="2" style="${TA}"></textarea></label>
 <label>الأدوية المصروفة<textarea id="cm" rows="2" style="${TA}"></textarea></label>
 <p class="muted">الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة ومديري البريمة والمدير العام، ومش بيظهروا في التقارير.</p>
 ${photoPicker()}
 <div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="csave">حفظ الحالة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 if (canPick && m.querySelector('#csite')) m.querySelector('#csite').onchange = (e) => { const cv = m.querySelector('#cv'); cv.innerHTML = '<option value="">بدون</option>' + vopts(e.target.value); };
 const ph = []; photoBind(m, ph);
 m.querySelector('#csave').onclick = async () => {
  const name = m.querySelector('#cn').value.trim();
  if (!name) return toast('اكتب اسم الحالة');
  const age = m.querySelector('#ca').value, b = m.querySelector('#csave'); b.disabled = true;
  const site = canPick ? (m.querySelector('#csite') ? m.querySelector('#csite').value : mySite) : mySite;
  const row = { case_name: name, national_id: m.querySelector('#cid').value.trim() || null, phone: m.querySelector('#cph').value.trim() || null, age: age ? Number(age) : null, sex: m.querySelector('#cs').value || null, vehicle_id: m.querySelector('#cv').value || null, description: m.querySelector('#cd').value.trim() || null, diagnosis: m.querySelector('#cdx').value.trim() || null, meds: m.querySelector('#cm').value.trim() || null, site_id: site || null, created_by: S.me.id };
  const { data: ins, error } = await sb.from('cases').insert(row).select().single();
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  notifyCase(ins.id);
  if (ph.length) { b.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('case', ins.id, ph); toast(n ? `تم تسجيل الحالة ورفع ${n} صورة` : 'تم تسجيل الحالة، لكن الصور لم ترفع'); } else toast('تم تسجيل الحالة');
  m.remove(); await loadAll(); render();
 };
}

function casesV(v) {
 const q = S.caseQ || '', fl = S.caseFilter || 'all', all = S.cases || [];
 const list = all.filter((c) => (fl === 'all' || c.status === fl) && (!q || hitQ(q, c.case_name, c.national_id, c.phone, c.case_no)));
 const canAdd = ['nurse', 'doctor', 'gm', 'ceo'].includes(S.me.role);
 const open = all.filter((c) => c.status === 'open').length;
 const now = new Date(), ym = now.toISOString().slice(0, 7), ys = String(now.getFullYear());
 const monthN = all.filter((c) => String(c.created_at || '').slice(0, 7) === ym).length;
 const yearN = all.filter((c) => String(c.created_at || '').slice(0, 4) === ys).length;
 const years = Array.from(new Set(all.map((c) => String(c.created_at || '').slice(0, 4)).filter((x) => x.length === 4)));
 if (!years.includes(ys)) years.push(ys);
 const yr = String(S.caseYear || ys);
 const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const rows = months.map((mn, i) => {
  const mm = String(i + 1).padStart(2, '0'), inM = all.filter((c) => String(c.created_at || '').slice(0, 7) === yr + '-' + mm);
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${mn}</span><span><b>${inM.length}</b> حالة · ${inM.filter((c) => c.status === 'closed').length} مغلقة</span></div>`;
 }).join('');
 const yearTotal = all.filter((c) => String(c.created_at || '').slice(0, 4) === yr).length;
 v.innerHTML = `<h2 class="ams-h">الحالات (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">🩺 الإجمالي <b>${all.length}</b></div>
  <div class="team-chip">🔓 مفتوحة <b>${open}</b></div>
  <div class="team-chip">✅ مغلقة <b>${all.length - open}</b></div>
  <div class="team-chip">📅 هذا الشهر <b>${monthN}</b></div>
 </div>
 <div class="ams-filters" style="grid-template-columns:2fr 1fr auto"><input id="cq" placeholder="بحث بالاسم أو رقم الحالة أو الرقم القومي" value="${esc(S.caseQ || '')}"><span id="cbusy" class="muted" style="font-size:12px"></span><select id="cf"><option value="all" ${fl === 'all' ? 'selected' : ''}>كل الحالات</option><option value="open" ${fl === 'open' ? 'selected' : ''}>مفتوحة</option><option value="closed" ${fl === 'closed' ? 'selected' : ''}>مغلقة</option></select>${canAdd ? '<button class="ams-btn" id="cnew">+ حالة جديدة</button>' : '<span></span>'}</div>
 ${list.length ? list.map((c) => `<div class="ams-card"><div class="ams-row"><b>#${c.case_no} · ${esc(c.case_name)}</b><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span></div><p class="muted">${fmt(c.created_at)} · ${esc(siteName(c.site_id))}${c.vehicle_id ? ' · ' + esc(vName(c.vehicle_id)) : ''}${c.created_by ? ' · بواسطة ' + esc(staffName(c.created_by) || '—') : ''}</p><div class="ams-row" style="margin-top:8px"><button class="ams-btn sm" data-oc="${c.id}">عرض الحالة</button></div></div>`).join('') : '<div class="ams-card muted">لا توجد حالات مطابقة</div>'}
 ${repCard(yr, years, ys)}`;
 const cgo = debounce((val, pos) => { S.caseQ = val; casesV(v); const n = $('#cq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 if ($('#cq')) $('#cq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#cbusy'); if (b) b.textContent = 'بيدور...'; cgo(val, pos); };
 if ($('#cf')) $('#cf').onchange = (e) => { S.caseFilter = e.target.value; casesV(v); };
 if ($('#cy')) $('#cy').onchange = (e) => { S.caseYear = e.target.value; S.repMonth = 'all'; casesV(v); };
 if ($('#cm')) $('#cm').onchange = (e) => { S.repMonth = e.target.value; casesV(v); };
 if ($('#cnew')) $('#cnew').onclick = () => newCase();
 v.querySelectorAll('[data-oc]').forEach((b) => b.onclick = () => { const c = all.find((x) => x.id === b.dataset.oc); if (c) openCase(c); });
}

function repCard(yr, years, ys) {
 const mgr = ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(S.me.role);
 const all = S.cases || [], flt = S.faults || [], ins = S.insp || [], veh = S.vehicles || [], sites = S.sites || [];
 const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const sel = S.repMonth || 'all';
 const siteOf = (vid) => { const v = veh.find((x) => x.id === vid); return v ? v.site_id : null; };
 const cSite = (c) => c.site_id || siteOf(c.vehicle_id);
 const inP = (iso, p) => !!iso && String(iso).slice(0, p.length) === p;
 const cnt = (arr, get, p) => arr.filter((x) => inP(get(x), p)).length;
 const mrow = MON.map((mn, i) => {
  const p = yr + '-' + String(i + 1).padStart(2, '0'), on = sel === p;
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0;${on ? 'background:#eef4ff;border-radius:8px' : ''}"><span><b>${mn}</b></span><span style="font-size:12px">حالات <b>${cnt(all, (c) => c.created_at, p)}</b> · مغلقة <b>${cnt(all, (c) => c.closed_at, p)}</b>${mgr ? ` · أعطال <b>${cnt(flt, (f) => f.created_at, p)}</b> · إصلاح <b>${cnt(flt, (f) => f.resolved_at, p)}</b> · فحوصات <b>${cnt(ins, (i) => i.created_at, p)}</b>` : ''}</span></div>`;
 }).join('');
 const per = sel === 'all' ? yr : sel;
 const rowsSite = sites.map((s) => {
  const cs = all.filter((c) => cSite(c) === s.id && inP(c.created_at, per));
  const fs = flt.filter((f) => siteOf(f.vehicle_id) === s.id && inP(f.created_at, per));
  const is = ins.filter((i) => siteOf(i.vehicle_id) === s.id && inP(i.created_at, per));
  const vs = veh.filter((v) => v.site_id === s.id);
  return { n: s.name, cs: cs.length, cc: cs.filter((c) => c.status === 'closed').length, fs: fs.length, fr: fs.filter((f) => f.status === 'resolved').length, is: is.length, vr: vs.filter((v) => v.status === 'READY').length, vt: vs.length };
 });
 const tot = rowsSite.reduce((a, r) => ({ cs: a.cs + r.cs, cc: a.cc + r.cc, fs: a.fs + r.fs, fr: a.fr + r.fr, is: a.is + r.is, vr: a.vr + r.vr, vt: a.vt + r.vt }), { cs: 0, cc: 0, fs: 0, fr: 0, is: 0, vr: 0, vt: 0 });
 const line = (t, r, bold) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${bold ? '<b>' + t + '</b>' : t}</span><span style="font-size:12px">حالات <b>${r.cs}</b> (${r.cc} مغلقة) · أعطال <b>${r.fs}</b> (${r.fr} تم إصلاحها) · فحوصات <b>${r.is}</b> · جاهزية <b>${r.vt ? Math.round(r.vr / r.vt * 100) : 0}%</b></span></div>`;
 const perName = sel === 'all' ? 'سنة ' + yr : MON[Number(sel.slice(5, 7)) - 1] + ' ' + yr;
 return `<div class="ams-card"><h3>التقرير الشهري والسنوي</h3>
  <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="cy">${years.sort().reverse().map((y) => `<option value="${y}" ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select><select id="cm"><option value="all" ${sel === 'all' ? 'selected' : ''}>كل سنة ${yr}</option>${MON.map((mn, i) => { const p = yr + '-' + String(i + 1).padStart(2, '0'); return `<option value="${p}" ${sel === p ? 'selected' : ''}>${mn} ${yr}</option>`; }).join('')}</select></div>
  <div style="margin-top:10px">${mrow}</div>
  ${mgr ? `<h3 style="margin-top:14px">تفصيل ${perName} حسب البريمة</h3>${rowsSite.map((r) => line(esc(r.n), r)).join('')}${line('الإجمالي', tot, true)}
   <p class="muted" style="margin-top:8px">من غير أي بيانات مرضى: أسماء وأرقام المرضى مش بتظهر في التقرير خالص.</p>
   <p class="muted" style="margin-top:4px">الجاهزية محسوبة على حالة السيارات دلوقتي، مش على آخر يوم في الفترة.</p>` : ''}
  <p class="muted" style="margin-top:8px">إجمالي ${yr}: <b>${cnt(all, (c) => c.created_at, yr)}</b> حالة · إجمالي ${ys}: <b>${cnt(all, (c) => c.created_at, ys)}</b> حالة</p></div>`;
}

function crewV(v) {
 const veh = S.vehicles, f = S.crewRig || '';
 const list = veh.filter((x) => !f || (f === 'none' ? !x.site_id : x.site_id === f));
 const miss = veh.filter((x) => !crewFull(x)).length;
 const rigSum = [...S.sites.map((s2) => ({ id: s2.id, name: s2.name })), { id: '', name: 'بدون بريمة' }].map((rg) => {
  const vs2 = veh.filter((x) => (rg.id ? x.site_id === rg.id : !x.site_id));
  if (!vs2.length) return '';
  const names = (k) => [...new Set(vs2.map((x) => staffName(x[k + '_id'])).filter(Boolean))].join('، ') || '—';
  return '<div style="border-top:1px solid #eef3fa;padding:6px 0"><b>' + esc(rg.name) + '</b> <span class="muted">(' + vs2.length + ' سيارة)</span><p class="muted">💉 ' + esc(names('nurse')) + '<br>👨‍⚕️ ' + esc(names('doctor')) + '<br>🚑 ' + esc(names('driver')) + '</p></div>';
 }).join('');
 const state = (x) => crewFull(x) ? '✅ الطاقم كامل' : '⚠️ ناقص: ' + CREW_KEYS.filter((k) => !x[k + '_id']).map((k) => CREW_AR[k]).join(' · ');
 v.innerHTML = `<h2 class="ams-h">طواقم السيارات (${veh.length})</h2>
 <div class="ams-filters" style="grid-template-columns:1fr"><select id="cr"><option value="">كل البريمات</option><option value="none" ${f === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
 <div class="ams-card"><h3>كيف تحدد الطاقم</h3><p class="muted">لكل سيارة اختار الممرض والطبيب والسائق من القوائم. الحفظ بيحصل لوحده أول ما تختار، مفيش زرار حفظ. الأسماء اللي على نفس بريمة السيارة بتظهر الأول.</p><p class="${miss ? 'crew-warn' : 'crew-ok'}">${miss ? `⚠️ ${miss} سيارة طاقمها لسه ناقص` : '✅ كل السيارات طاقمها مكتمل'}</p></div>
 <div class="ams-card"><h3>الطاقم على كل بريمة</h3>${rigSum || '<p class="muted">لا بيانات</p>'}</div>
 <div class="crew-list">${list.map((x) => `<div class="ams-card crew-card"><div class="ams-row"><b>${esc(x.name)}</b><span class="muted">${esc(siteName(x.site_id))}</span></div><div class="ams-form2" style="margin-top:10px">${crewSel('nurse', x.nurse_id, 'n_' + x.id, x.site_id)}${crewSel('doctor', x.doctor_id, 'd_' + x.id, x.site_id)}${crewSel('driver', x.driver_id, 'r_' + x.id, x.site_id)}</div><p class="crew-state" data-st="${x.id}">${state(x)}</p></div>`).join('') || '<div class="ams-card muted">لا سيارات في هذا البريمة</div>'}</div>`;
 $('#cr').onchange = (e) => { S.crewRig = e.target.value; crewV(v); };
 const save = async (x, patch) => {
  const { error } = await sb.from('vehicles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', x.id);
  if (error) return toast('تعذر الحفظ: ' + error.message);
  Object.assign(x, patch);
  const st = v.querySelector(`[data-st="${x.id}"]`); if (st) st.textContent = state(x);
  toast('تم الحفظ');
 };
 list.forEach((x) => { [['nurse', 'n_'], ['doctor', 'd_'], ['driver', 'r_']].forEach(([k, pre]) => { const el = v.querySelector('#' + pre + x.id); if (el) el.onchange = () => save(x, { [k + '_id']: el.value || null }); }); });
}

function guideV(v) {
 const r = S.me.role, mgr = ['gm', 'ceo'].includes(r);
 const card = (ic, t, who, steps, go, label) => `<div class="ams-card guide-card"><div class="ghead"><span class="gic">${ic}</span><div><b>${t}</b><small>${who}</small></div></div><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol>${go ? `<button class="ams-btn sm ghost" data-go="${go}">${label || 'افتح الشاشة'}</button>` : ''}</div>`;
 const c = [];
 c.push(card('🚑', 'تسجيل رقم لوحة السيارة', 'المدير العام ومدير عام الشركة ومدير الصيانة والحركة', ['افتح تبويب «السيارات»', 'اضغط على السيارة المطلوبة', 'اكتب رقم اللوحة في خانة «رقم اللوحة»، واختار البريمة، واكتب الموديل لو حبيت', 'اضغط «حفظ»'], 'vehicles', 'افتح السيارات'));
 if (mgr) c.push(card('🧑‍🤝‍🧑', 'تحديد طاقم السيارة', 'المدير العام ومدير عام الشركة', ['افتح تبويب «الطواقم»', 'اختار البريمة من فوق لو عايز تقلل القائمة', 'لكل سيارة اختار الممرض والطبيب والسائق من الثلاث قوائم', 'الحفظ تلقائي، والسطر تحت بيقول لك الطاقم كامل ولا ناقص'], 'crew', 'افتح الطواقم'));
 c.push(card('👤', 'إضافة موظف (طبيب / ممرض / سائق)', mgr ? 'المدير العام ومدير عام الشركة، وكل مدير يضيف فريقه' : 'مدير التمريض والأطباء والحركة', ['افتح تبويب «الموظفون» (أو «الفريق» لو انت مدير قسم)', 'من «إضافة مستخدم جديد» اختار الوظيفة واكتب الاسم', 'اكتب الرقم الوظيفي (أرقام إنجليزية، وهو اللي الموظف بيدخل بيه)', 'اختار البريمة بتاعه واضغط «إنشاء الحساب»', 'كلمة المرور تظهر مرة واحدة بس، سلّمها للموظف على طول'], mgr ? 'team' : 'staff', mgr ? 'افتح الموظفون' : 'افتح الفريق'));
 if (mgr) c.push(card('📍', 'إضافة بريمة (موقع)', 'المدير العام ومدير عام الشركة', ['افتح تبويب «البريمات»', 'اكتب اسم البريمة واضغط «إضافة بريمة»', 'لتغيير اسم بريمة موجود اضغط «تعديل الاسم»'], 'sites', 'افتح البريمات'));
 if (['nurse', 'doctor', 'gm', 'ceo'].includes(r)) c.push(card('🩺', 'تسجيل حالة مريض', 'الممرض والطبيب والمدير العام ومدير عام الشركة', ['افتح تبويب «الحالات»', 'اضغط «+ حالة جديدة»', 'اكتب اسم الحالة والرقم القومي ورقم الجوال والسن', 'اختار السيارة (والبريمة لو انت مدير عام)', 'اكتب وصف الحالة والتشخيص والأدوية', 'اضغط «حفظ الحالة»'], 'cases', 'افتح الحالات'));
 c.push(card('🔒', 'مين يشوف بيانات الحالة', 'معلومة للكل', ['الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة، ومديري التمريض والأطباء بتاعين نفس البريمة، والمدير العام ومدير عام الشركة', 'مش بيظهروا خالص في التقرير الشهري أو السنوي', 'إغلاق الحالة بيكتب التقرير النهائي ومحدش غير اللي أنشأها أو المدير العام يقدر يغلقها'], null, null));
 c.push(card('🛠️', 'تسجيل عطل', 'كل الفريق', ['افتح تبويب «السيارات» واختار السيارة', 'اضغط «⚠️ تسجيل عطل»', 'اكتب وصف العطل واختار الخطورة', 'مدير الصيانة بيشوف الأعطال من تبويب «الأعطال» ويقفلها بعد الإصلاح'], 'vehicles', 'افتح السيارات'));
 if (KIND[r] || r === 'gm') c.push(card('✅', 'عمل فحص للسيارة', 'الممرض والطبيب ومدير الصيانة والحركة', ['افتح تبويب «الفحص»', 'اختار السيارة ونوع الفحص', 'جاوب على البنود واضغط حفظ', 'النظام بيحسب حالة السيارة لوحده من نتيجة الفحص'], 'inspect', 'افتح الفحص'));
 c.push(card('📱', 'على الموبايل', 'الكل', ['نزّل التطبيق من قائمة المتصفح «إضافة إلى الشاشة الرئيسية»', 'شريط التنقل تحت، ولو الشاشة صغيرة اسحب الشريط بالعرض تشوف باقي الصفحات', 'نفس الحساب ونفس البيانات على الكمبيوتر والموبايل'], null, null));
 v.innerHTML = `<h2 class="ams-h">دليل الاستخدام</h2><div class="ams-card"><h3>ابدأ من هنا</h3><p class="muted">كل خطوة في التطبيق مشروحة تحت بالترتيب. اضغط الزرار اللي تحت أي خطوة يوديك على الشاشة نفسها.</p></div><div class="guide-grid">${c.join('')}</div>`;
 v.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { S.page = b.dataset.go; S.vid = null; render(); });
}

async function bkApi(body) {
 const { data } = await sb.auth.getSession();
 const tok = (data && data.session && data.session.access_token) || KEY;
 const r = await fetch(URL_ + '/functions/v1/backup', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + tok }, body: JSON.stringify(body || {}) });
 return await r.json();
}
function bkAgo(day) {
 const n = Math.floor((Date.now() - new Date(day + 'T00:00:00Z').getTime()) / 86400000);
 return n <= 0 ? 'النهاردة' : n === 1 ? 'منذ يوم' : 'منذ ' + n + ' يوم';
}
async function bkLast(el) {
 try {
  const d = await bkApi({ action: 'list' });
  const f = (d.files || [])[0];
  el.textContent = f ? 'آخر نسخة احتياطية: ' + bkAgo(f.day) + ' (' + f.day + ')' : 'آخر نسخة احتياطية: مفيش نسخة محفوظة لسه';
 } catch (e) { el.textContent = 'آخر نسخة احتياطية: تعذر قراءة السجل'; }
}
function bkTime(p) {
 const ms = Number(String(p).split('-').pop().replace('.json', ''));
 if (!ms) return '';
 return new Date(ms).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}
async function bkRender() {
 const box = $('#bklist'); if (!box) return;
 try {
  const d = await bkApi({ action: 'list' });
  if (d.error) throw new Error(d.error);
  const f = d.files || [];
  if (!f.length) { box.innerHTML = '<p class="muted">مفيش نسخ محفوظة لسه.</p>'; return; }
  box.innerHTML = f.map((x, i) => `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid #eef2f7"><div><b>${esc(x.day)}</b> <span class="muted" style="font-size:12px">${bkTime(x.path)}</span><div class="muted" style="font-size:12px">${x.size ? Math.round(x.size / 1024) + ' كيلوبايت' : ''}</div></div><button class="ams-btn" data-sign="${i}" style="padding:6px 10px">رابط تحميل</button></div>`).join('');
  box.querySelectorAll('[data-sign]').forEach((b) => b.onclick = async () => {
   const t0 = b.textContent; b.disabled = true; b.textContent = 'بيجهز...';
   try {
    const s = await bkApi({ action: 'sign', path: f[Number(b.dataset.sign)].path });
    if (s.error) throw new Error(s.error);
    const a = document.createElement('a'); a.className = 'ams-btn'; a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'تحميل (١٠ دقايق)';
    b.replaceWith(a);
   } catch (e) { b.disabled = false; b.textContent = t0; toast('تعذر الرابط: ' + e.message); }
  });
 } catch (e) { box.innerHTML = '<p class="muted">تعذر تحميل القائمة: ' + esc(e.message) + '</p>'; }
}
function bkV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">النسخ الاحتياطية</h2>
 <div class="ams-card"><h3>نسخة أسبوعية تلقائية</h3><p class="muted">النظام بيعمل نسخة كاملة كل يوم سبت الساعة ٢:١٥ صباحًا، ويحفظ آخر ٨ أسابيع، والأقدم بيتشال لوحده.</p><p class="muted" style="color:#b45309">⚠️ الملف فيه بيانات مرضى. رابط التحميل بيقفل بعد ١٠ دقايق، ومتشاركوش مع حد.</p><button class="ams-btn" id="bknew">اعمل نسخة دلوقتي</button> <span id="bkmsg" class="muted" style="font-size:13px"></span></div>
 <div class="ams-card"><h3>النسخ المحفوظة</h3><div id="bklist"><p class="muted">بيتحمّل...</p></div></div>`;
 const msg = $('#bkmsg');
 $('#bknew').onclick = async (e) => {
  const b = e.target; b.disabled = true; msg.textContent = 'بينفذ النسخة...';
  try { const d = await bkApi({ action: 'dump' }); if (d.error) throw new Error(d.error); msg.textContent = 'تمت (' + (d.rows || 0) + ' سجل)'; await bkRender(); }
  catch (er) { msg.textContent = 'تعذر: ' + er.message; }
  finally { b.disabled = false; }
 };
 bkRender();
}

const ARCH_KIND = { vehicle: 'vehicles', staff: 'profiles', item: 'catalog_items', site: 'sites' };
const ARCH_NAME = { vehicle: 'السيارة', staff: 'الموظف', item: 'الصنف', site: 'البريمة' };
const ARCH_LINKS = {
 vehicle: [['cases', 'vehicle_id'], ['faults', 'vehicle_id'], ['inspections', 'vehicle_id'], ['vehicle_items', 'vehicle_id'], ['vehicle_crew_log', 'vehicle_id']],
 staff: [['cases', 'created_by'], ['faults', 'reported_by'], ['inspections', 'inspector'], ['vehicle_crew_log', 'profile_id']],
 item: [['vehicle_items', 'catalog_id']],
 site: [['vehicles', 'site_id'], ['profiles', 'site_id'], ['cases', 'site_id']]
};
async function logAct(action, detail) {
 try { await sb.from('activity_log').insert({ actor: S.me.id, action, detail }); } catch (e) {}
}
async function archRec(kind, id) {
 if (!['gm', 'ceo'].includes(S.me.role)) return toast('الإيقاف للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const m = modal(`<h3>إيقاف ${ARCH_NAME[kind]}</h3><p class="muted">الحاجة الموقوفة بتختفي من كل القوايم والاختيارات، وبتفضل في قاعدة البيانات. تقدر ترجّعها من شاشة «الموقوفة».</p><label>السبب (مطلوب)<input id="arq" placeholder="مثال: تسجيل مكرر بالغلط"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn red" id="arok">إيقاف</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#arok').onclick = async () => {
  const r = m.querySelector('#arq').value.trim();
  if (!r) return toast('اكتب سبب الإيقاف');
  const { error } = await sb.from(t).update({ archived_at: new Date().toISOString(), archived_by: S.me.id, archive_reason: r }).eq('id', id);
  if (error) return toast('تعذر الإيقاف: ' + error.message);
  await logAct('archive_' + kind, ARCH_NAME[kind] + ' ' + id + ' — ' + r);
  m.remove(); toast('تم الإيقاف'); await loadAll(); render();
 };
}
async function restRec(kind, id) {
 const t = ARCH_KIND[kind]; if (!t) return;
 const { error } = await sb.from(t).update({ archived_at: null, archived_by: null, archive_reason: null }).eq('id', id);
 if (error) return toast('تعذر الاسترجاع: ' + error.message);
 await logAct('restore_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الاسترجاع'); await loadAll(); render();
}
async function delRec(kind, id) {
 if (S.me.role !== 'gm') return toast('الحذف النهائي للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const busy = [];
 for (const [tbl, col] of (ARCH_LINKS[kind] || [])) {
  const { count } = await sb.from(tbl).select('id', { count: 'exact', head: true }).eq(col, id);
  if (count) busy.push(tbl);
 }
 if (busy.length) return toast('مينفعش يتحذف نهائي: في بيانات مربوطة بيه (' + busy.join(', ') + '). استخدم الإيقاف.');
 if (!confirm('حذف نهائي؟ مفيش رجوع بعد كده.')) return;
 const { error } = await sb.from(t).delete().eq('id', id);
 if (error) return toast('تعذر الحذف: ' + error.message);
 await logAct('delete_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الحذف'); await loadAll(); render();
}
async function archV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">الموقوفة</h2><p class="muted">كل حاجة موقوفة مع سبب الإيقاف ومين وقفه. الاسترجاع بيرجّعها زي ما كانت. الحذف النهائي للمدير العام وبس، ولو في أي بيانات مربوطة بالحاجة النظام بيرفض.</p><div id="archbox"><p class="muted">بيتحمّل...</p></div>`;
 const box = v.querySelector('#archbox');
 const defs = [['vehicles', 'vehicle', 'السيارات', 'name'], ['profiles', 'staff', 'الموظفون', 'full_name'], ['catalog_items', 'item', 'الأصناف', 'name'], ['sites', 'site', 'البريمات', 'name']];
 let html = '';
 for (const [tbl, kind, label, col] of defs) {
  const { data } = await sb.from(tbl).select('*').not('archived_at', 'is', null).order('archived_at', { ascending: false });
  const rows = data || [];
  html += `<div class="ams-card"><h3>${label} (${rows.length})</h3>${rows.length ? rows.map((r) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:8px 0;align-items:center"><div><b>${esc(r[col] || '')}</b><div class="muted" style="font-size:12px">${esc(r.archive_reason || 'بدون سبب')} · ${fmt(r.archived_at)}</div></div><div class="ams-row" style="gap:6px"><button class="ams-btn sm" data-rest="${kind}" data-id="${r.id}">استرجاع</button><button class="ams-btn sm ghost" data-del="${kind}" data-id="${r.id}">حذف نهائي</button></div></div>`).join('') : '<p class="muted">مفيش حاجة موقوفة</p>'}</div>`;
 }
 box.innerHTML = html;
 box.querySelectorAll('[data-rest]').forEach((b) => b.onclick = () => restRec(b.dataset.rest, b.dataset.id));
 box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => delRec(b.dataset.del, b.dataset.id));
}
document.addEventListener('click', (e) => {
 const b = e.target.closest ? e.target.closest('[data-arch]') : null;
 if (!b) return;
 e.preventDefault();
 archRec(b.dataset.arch, b.dataset.id);
});


if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
boot();
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildBackup, saveCsv } from './export-mod.js?v=2';
import { openImport } from './import-mod.js?v=2';
const URL_ = 'https://dvpfrxljzxqxlrivnsmq.supabase.co', KEY = 'sb_publishable_jFfySUHpXHr7q1Wl6S2ZFg_LX3Dzkip';
const sb = createClient(URL_, KEY);
const ST = { 'READY': ['جاهزة للتشغيل', 'ready'], 'WARNING': ['تحذير', 'warn'], 'PENDING': ['قيد الاستكمال', 'pend'], 'NOT READY': ['غير جاهزة', 'notready'], 'UNDER MAINTENANCE': ['تحت الصيانة', 'maint'] };
const ROLE = { gm: 'المدير العام', ceo: 'مدير عام الشركة', doctors: 'مدير الأطباء', nursing: 'مدير التمريض', maint: 'مدير الصيانة', movement: 'مدير الحركة', nurse: 'ممرض', doctor: 'طبيب', driver: 'سائق' };
const SEV = { minor: 'بسيط', major: 'جسيم' }, FST = { open: 'مفتوح', in_progress: 'جاري الإصلاح', resolved: 'تم الإصلاح' };
const STATES = ['سليم', 'ناقص', 'تالف', 'منتهي الصلاحية', 'يحتاج صيانة', 'غير متوفر'];
const it = (n, c = false) => ({ n, c });
const INSP7 = [
 { id: 'clean', t: 'نظافة سيارة الإسعاف داخليًا وخارجيًا', crit: 0 },
 { id: 'order', t: 'تنظيم السيارة', crit: 0 },
 { id: 'devices', t: 'فحص الأجهزة بالسيارة', crit: 1 },
 { id: 'jard', t: 'جرد الإسعاف وإرساله على الجروب، وفي حالة النواقص يتم التبليغ بها (طبقًا لـ Ambulance check list الخاص بشركة AMS)', crit: 1, jard: 1 },
 { id: 'sterile', t: 'تعقيم الآلات وتثبيتها في العيادة إن لزم الأمر', crit: 0 },
 { id: 'power', t: 'التأكد أن الكهرباء الخاصة بالسيارة تعمل', crit: 1 },
 { id: 'oxygen', t: 'التأكد أن أسطوانات الأكسجين ممتلئة', crit: 1 }];
const KIND = { nurse: ['handover', []], doctor: ['handover', []], maint: ['handover', []], movement: ['handover', []] };
const KIND_AR = { handover: 'تسليم وتسلّم', nursing: 'تمريض', medical: 'طبي', maintenance: 'صيانة', movement: 'حركة' };
const MANAGES = { nursing: ['nurse'], doctors: ['doctor'], movement: ['driver'], gm: ['nurse', 'doctor', 'driver'] };
const EDIT_V = ['gm', 'ceo', 'maint', 'movement'], FAULT_ROLES = ['gm', 'maint', 'movement', 'doctors', 'nursing', 'nurse', 'doctor', 'driver'];
const S = { page: 'dash', me: null, sites: [], vehicles: [], faults: [], insp: [], cat: [], vi: [], invSum: {}, jopen: 0, staff: [], priv: {}, cases: [], vid: null, ivid: null, f: { q: '', site: '', st: '' }, siteSel: '', caseQ: '', caseFilter: 'all', caseYear: null };
const normAr = (x) => String(x ?? '').toLowerCase().replace(/[\u064B-\u0652\u0640\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
const hitQ = (q, ...vals) => { const n = normAr(q); if (!n) return true; return vals.some((v) => normAr(v).includes(n)); };
const debounce = (fn, ms = 220) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const $ = (s) => document.querySelector(s), esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = (s) => `<span class="ams-badge ams-${ST[s]?.[1]}">${ST[s]?.[0] ?? s}</span>`;
const privOf = (id) => (S.priv || {})[id] || {};
const siteName = (id) => S.sites.find((s) => s.id === id)?.name ?? 'بدون موقع';
const fmt = (d) => new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }
function modal(html) { const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="box"><div class="ams-backbar"><button class="ams-back" data-close="1">→ رجوع</button></div>${html}</div>`; d.addEventListener('click', (e) => { if (e.target === d || e.target.dataset.close) d.remove(); }); document.body.appendChild(d); return d; }

async function loadAll() {
 const [s, v, f, i] = await Promise.all([sb.from('sites').select('*').order('name'), sb.from('vehicles').select('*').order('name'), sb.from('faults').select('*').order('created_at', { ascending: false }), sb.from('inspections').select('*').order('created_at', { ascending: false }).limit(500)]);
 S.sites = (s.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.vehicles = (v.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.faults = f.data || []; S.insp = i.data || [];
 { const sp = (a) => [(a || []).filter((x) => !x.archived_at), (a || []).filter((x) => x.archived_at)]; let q1 = sp(S.vehicles); S.vehicles = q1[0]; S.vehArch = q1[1]; q1 = sp(S.sites); S.sites = q1[0]; S.sitesArch = q1[1]; }
 { const c = await sb.from('catalog_items').select('*').order('ord'); S.cat = (c.data || []).filter((x) => !x.archived_at); S.catArch = (c.data || []).filter((x) => x.archived_at); const s2 = await sb.from('v_vehicle_inv').select('*'); S.invSum = {}; (s2.data || []).forEach((q) => { S.invSum[q.vehicle_id] = q; }); }
 if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(S.me.role)) { const c = await sb.from('cases').select('*').order('created_at', { ascending: false }).limit(1000); S.cases = c.data || []; const rd = await sb.from('case_reads').select('case_id'); S.reads = new Set((rd.data || []).map((r) => r.case_id)); } else { S.cases = []; S.reads = new Set(); }
 if (['gm', 'ceo'].includes(S.me.role)) { const p = await sb.from('profiles').select('*').order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 else if ((MANAGES[S.me.role] || []).length) { const p = await sb.from('profiles').select('*').in('role', MANAGES[S.me.role]).order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 if (['gm', 'ceo'].includes(S.me.role) || (MANAGES[S.me.role] || []).length) { const pv = await sb.from('staff_private').select('*'); S.priv = {}; (pv.data || []).forEach((r) => { S.priv[r.profile_id] = r; }); } else { S.priv = {}; }
}
async function boot() {
 if (!S.authHook) { S.authHook = 1; sb.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_OUT' && S.me) { S.me = null; S.page = 'dash'; S.vid = null; loginView('انتهت الجلسة. سجّل الدخول تاني عشان تكمل.'); } }); }
 const { data } = await sb.auth.getSession();
 if (!data.session) return loginView();
 const { data: p } = await sb.from('profiles').select('*').eq('id', data.session.user.id).single();
 if (!p) { await sb.auth.signOut(); return loginView('الحساب غير مرتبط بدور. تواصل مع المدير العام.'); }
 S.me = p; S.siteSel = p.site_id || ''; await loadAll(); render();
}
function loginView(err = '', keep = '') {
 $('#app').innerHTML = `<div class="ams-login"><div class="ams-lbox"><div class="ams-logo"><img src="logo.png" alt="Advance Medico"></div><h1>AMS</h1><p class="muted">نظام إدارة الإسعاف - Advance Medico</p>
 <form class="ams-form1" id="lf" autocomplete="off" novalidate><label>الرقم الوظيفي أو اسم المستخدم<input id="u" value="${esc(keep)}" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: 1001" required></label>
 <label>كلمة المرور<span class="pw-wrap"><input id="p" type="password" autocomplete="current-password" required><button type="button" class="pw-eye" id="eye" aria-label="إظهار كلمة المرور" title="إظهار كلمة المرور">👁</button></span></label>
 ${err ? `<div class="ams-err">${esc(err)}</div>` : ''}<button class="ams-btn" id="lb">دخول</button></form>
 <p class="muted ams-lnote">لو مش عندك رقم وظيفي أو نسيت كلمة المرور، كلّم مديرك.</p></div></div>`;
 const eye = $('#eye'), pw = $('#p');
 eye.onclick = () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; eye.textContent = show ? '🙈' : '👁'; eye.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); };
 $('#lf').onsubmit = async (e) => {
  e.preventDefault();
  const u = $('#u').value.trim().toLowerCase(), pass = pw.value;
  if (!u || !pass) return loginView('اكتب الرقم الوظيفي وكلمة المرور الأول.', u);
  const b = $('#lb'); b.disabled = true; b.textContent = 'جارٍ الدخول…';
  const { error } = await sb.auth.signInWithPassword({ email: u.includes('@') ? u : u + '@ams.local', password: pass });
  if (error) return loginView('الرقم الوظيفي أو كلمة المرور غير صحيحة. راجع الرقم وحاول تاني، ولو المشكلة مستمرة كلّم مديرك.', u);
  boot();
 };
}
function askLogout() {
 const m = modal(`<h3>تسجيل الخروج</h3><p class="muted">هتخرج من حسابك على الجهاز ده، ومحتاج تسجل الدخول تاني في المرة الجاية.</p><div class="ams-row" style="gap:8px;margin-top:6px"><button class="ams-btn red" id="okout">خروج</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#okout').onclick = async () => { m.remove(); S.me = null; S.page = 'dash'; S.vid = null; await sb.auth.signOut(); loginView('تم تسجيل الخروج. اتمسح الحساب من الجهاز ده.'); };
}
const NAV = () => { const r = S.me.role; const n = [['dash', '📊', 'الرئيسية'], ['vehicles', '🚑', 'السيارات']]; if (['gm', 'ceo'].includes(r)) n.push(['crew', '🧑‍🤝‍🧑', 'الطواقم']); n.push(['sites', '📍', 'البريمات']); if (KIND[r] || r === 'gm') n.push(['inspect', '✅', 'الفحص']); n.push(['faults', '🛠️', 'الأعطال']); n.push(['inv', '📦', 'العهدة']); if (r === 'gm') n.push(['cat', '📋', 'كتالوج الأصناف']); if (['gm', 'ceo'].includes(r)) n.push(['bk', '💾', 'النسخ الاحتياطية']); if (['gm', 'ceo'].includes(r)) n.push(['arch', '🗄️', 'الموقوفة']); if (MANAGES[r]) n.push(['staff', '👥', 'الفريق']); if (['gm', 'ceo'].includes(r)) n.push(['team', '👤', 'الموظفون']); if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(r)) n.push(['cases', '🩺', 'الحالات']); n.push(['guide', '📖', 'الدليل']); return n; };
const NAV_PRIORITY = ['dash', 'vehicles', 'inspect', 'inv', 'cases', 'faults', 'sites', 'crew', 'staff', 'team', 'guide'];
function navPrimary(nav) { const keys = NAV_PRIORITY.filter((k) => nav.some(([x]) => x === k)); const pick = keys.slice(0, 4); return nav.filter(([k]) => pick.includes(k)).sort((a, b) => pick.indexOf(a[0]) - pick.indexOf(b[0])); }
function moreSheet(items) {
 const m = modal(`<h3>المزيد</h3><div class="ams-more">${items.map(([k, i, t]) => `<button class="ams-morebtn ${S.page === k ? 'on' : ''}" data-go2="${k}"><span>${i}</span>${t}</button>`).join('')}</div>`);
 m.querySelectorAll('[data-go2]').forEach((b) => b.onclick = () => { S.page = b.dataset.go2; S.vid = null; m.remove(); render(); });
}
function render() {
 const nav = NAV(); const m = S.me; const prim = navPrimary(nav); const rest = nav.filter(([k]) => !prim.some(([p]) => p === k));
 $('#app').innerHTML = `<div class="ams-app"><aside class="ams-side"><div class="ams-logo"><img src="logo.png"></div><div class="ams-sys">AMS<small>نظام إدارة الإسعاف</small></div><nav>${nav.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}">${i} ${t}${k === 'dash' && unreadCases().length ? ` <span class="notif-dot">${unreadCases().length}</span>` : ''}</button>`).join('')}</nav>
 <div class="ams-user"><b>${esc(m.full_name || m.username)}</b><small>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</small><button id="out">خروج</button></div></aside>
 <main class="ams-main"><div class="ams-top"><img class="ams-toplogo" src="logo.png"><div><h1>AMS</h1><p>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</p></div><button class="ams-out" id="out2">خروج</button></div><div id="view"></div></main>
 <nav class="ams-tabs">${prim.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}"><span>${i}</span>${t}</button>`).join('')}${rest.length ? `<button data-more="1" class="${rest.some(([k]) => k === S.page) ? 'on' : ''}"><span>⋯</span>المزيد</button>` : ''}</nav></div>`;
 document.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { S.page = b.dataset.p; S.vid = null; render(); });
 document.querySelectorAll('[data-more]').forEach((b) => b.onclick = () => moreSheet(rest));
 $('#out').onclick = askLogout; $('#out2').onclick = askLogout;
 const v = $('#view'); ({ dash, vehicles: vehiclesV, crew: crewV, sites: sitesV, faults: faultsV, inv: invV, cat: catV, inspect: inspectV, staff: staffV, team: teamV, cases: casesV, guide: guideV, bk: bkV, arch: archV }[S.page])(v);
 if (!S.pushChecked) { S.pushChecked = 1; pushState().then((st) => { if (S.pushSt !== st) { S.pushSt = st; render(); } }).catch(() => {}); }
}
function dash(v) {
 if (['gm', 'ceo'].includes(S.me.role)) return execDash(v);
 const c = {}; Object.keys(ST).forEach((k) => c[k] = S.vehicles.filter((x) => x.status === k).length);
 const open = S.faults.filter((f) => f.status !== 'resolved'); const unas = S.vehicles.filter((x) => !x.site_id).length;
 v.innerHTML = `<h2 class="ams-h">لوحة التحكم</h2>${notifCard()}${pushCard()}<div class="ams-kpis"><div class="kpi k-navy"><b>${S.vehicles.length}</b><span>إجمالي السيارات</span></div><div class="kpi k-green"><b>${c['READY']}</b><span>جاهزة</span></div><div class="kpi k-orange"><b>${c['PENDING'] + c['WARNING']}</b><span>قيد الاستكمال / تحذير</span></div><div class="kpi k-red"><b>${c['NOT READY'] + c['UNDER MAINTENANCE']}</b><span>غير جاهزة / صيانة</span></div></div>
 <div class="ams-grid2"><div class="ams-card"><h3>حالة الأسطول</h3><ul class="ams-legend">${Object.entries(ST).map(([k, [t]]) => `<li>${badge(k)}<b>${c[k]}</b></li>`).join('')}</ul></div>
 <div class="ams-card"><h3>أعطال مفتوحة (${open.length})</h3>${open.slice(0, 6).map((f) => `<p>🛠️ <b>${esc(S.vehicles.find((x) => x.id === f.vehicle_id)?.name)}</b> - ${esc(f.description)} <span class="muted">(${SEV[f.severity]})</span></p>`).join('') || '<p class="muted">لا توجد أعطال مفتوحة</p>'}</div></div>
 <div class="ams-card"><h3>البريمات</h3>${S.sites.map((s) => `<p>📍 ${esc(s.name)}: ${S.vehicles.filter((x) => x.site_id === s.id).length} سيارة</p>`).join('') || '<p class="muted">لم تضف بريمات بعد</p>'}<p class="muted">سيارات بدون بريمة: ${unas}</p></div>`;
 bindNotif(v);
 bindPush(v);
}
function daysSince(d) { return Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 86400000)); }
function execDash(v) {
 const veh = S.vehicles, c = {}; Object.keys(ST).forEach((k) => c[k] = veh.filter((x) => x.status === k).length);
 const total = veh.length, ready = c['READY'] || 0, down = (c['NOT READY'] || 0) + (c['UNDER MAINTENANCE'] || 0), soft = (c['PENDING'] || 0) + (c['WARNING'] || 0);
 const pct = total ? Math.round((ready / total) * 100) : 0;
 const openF = S.faults.filter((f) => f.status !== 'resolved'), majors = openF.filter((f) => f.severity === 'major').length;
 const staff = S.staff || [], cnt = (r) => staff.filter((p) => p.role === r).length;
 const unassigned = veh.filter((x) => !x.site_id).length, noPlate = veh.filter((x) => !x.plate).length;
 const lastInsp = {}; S.insp.forEach((i) => { const t = new Date(i.created_at).getTime(); if (!lastInsp[i.vehicle_id] || t > lastInsp[i.vehicle_id]) lastInsp[i.vehicle_id] = t; });
 const stale = veh.filter((x) => x.site_id && (!lastInsp[x.id] || Date.now() - lastInsp[x.id] > 30 * 86400000)).length;
 const rows = S.sites.map((s) => { const vs = veh.filter((x) => x.site_id === s.id), ids = new Set(vs.map((x) => x.id));
  return { s, n: vs.length, r: vs.filter((x) => x.status === 'READY').length, d: vs.filter((x) => ['NOT READY', 'UNDER MAINTENANCE'].includes(x.status)).length, of: openF.filter((f) => ids.has(f.vehicle_id)).length,
   nurse: staff.filter((p) => p.site_id === s.id && p.role === 'nurse').length, doctor: staff.filter((p) => p.site_id === s.id && p.role === 'doctor').length, driver: staff.filter((p) => p.site_id === s.id && p.role === 'driver').length }; });
 const tot = rows.reduce((a, b) => ({ n: a.n + b.n, r: a.r + b.r, d: a.d + b.d, of: a.of + b.of, nurse: a.nurse + b.nurse, doctor: a.doctor + b.doctor, driver: a.driver + b.driver }), { n: 0, r: 0, d: 0, of: 0, nurse: 0, doctor: 0, driver: 0 });
 const today = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
 const bar = (a, b, cls) => `<div class="pbar ${cls || ''}"><i style="width:${b ? Math.max(2, Math.round(a / b * 100)) : 0}%"></i></div>`;
 const alerts = [];
 if (unassigned) alerts.push(['🚫', `<b>${unassigned}</b> سيارة غير موزعة على بريمة`]);
 if (noPlate) alerts.push(['🔖', `<b>${noPlate}</b> سيارة بدون لوحة مسجلة`]);
 if (stale) alerts.push(['📝', `<b>${stale}</b> سيارة على بريمة بدون فحص خلال 30 يوم`]);
 if (majors) alerts.push(['⛔', `<b>${majors}</b> عطل جسيم مفتوح`]);
 const emptyRigs = rows.filter((r) => !r.n).length; if (emptyRigs) alerts.push(['📍', `<b>${emptyRigs}</b> بريمة بدون سيارات`]);
 const noTeam = rows.filter((r) => !r.nurse && !r.doctor && !r.driver).length; if (noTeam) alerts.push(['👥', `<b>${noTeam}</b> بريمة بدون فريق مسجل`]);
 const noCrew = veh.filter((x) => !crewFull(x)).length; if (noCrew) alerts.push(['🧑‍🤝‍🧑', `<b>${noCrew}</b> سيارة بدون طاقم كامل (ممرض + طبيب + سائق)`]);
 const maxRole = Math.max(1, cnt('nurse'), cnt('doctor'), cnt('driver'));
 v.innerHTML = `
 <div class="exec-hero"><div><h2>لوحة ${ROLE[S.me.role]}</h2><p>${today}</p></div><div class="exec-score"><b>${pct}%</b><small>جاهزية الأسطول</small></div></div>
 ${notifCard()}${pushCard()}
 <div class="ams-card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:space-between">
  <div style="flex:1;min-width:240px"><b style="font-size:15px;color:#0b2c66">💾 نسخة احتياطية كاملة</b><p class="muted" style="margin:6px 0 0">ملف واحد فيه كل بيانات التطبيق: البريمات، السيارات، الموظفون مع الهاتف والرقم القومي، الأعطال، الفحوصات، والحالات مع بيانات المرضى. بينزل على جهازك انت.</p><p class="muted" style="margin:4px 0 0;color:#b45309">⚠️ الملف فيه بيانات مرضى، احفظه في مكان آمن ومتشاركوش.</p><p id="bklast" style="margin:8px 0 0;font-weight:700;color:#0b2c66">آخر نسخة احتياطية: بيتحسب...</p></div>
  <button class="ams-btn" id="bkexp">تنزيل النسخة الاحتياطية</button>
 </div>
 <div class="exec-kpis">
  <div class="kpi k-navy"><b>${total}</b><span>إجمالي السيارات</span></div>
  <div class="kpi k-green"><b>${ready}</b><span>جاهزة للتشغيل</span></div>
  <div class="kpi k-orange"><b>${soft}</b><span>تحتاج استكمال / تحذير</span></div>
  <div class="kpi k-red"><b>${down}</b><span>غير جاهزة / صيانة</span></div>
  <div class="kpi k-blue"><b>${openF.length}</b><span>أعطال مفتوحة</span></div>
  <div class="kpi k-grey"><b>${staff.length}</b><span>الموظفون المسجلون</span></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>حالة الأسطول</h3><div class="ams-donut-wrap"><div class="ams-donut" style="background:conic-gradient(#16a34a 0 ${pct}%,#e2e8f0 ${pct}% 100%)"><div><b>${pct}%</b><small>جاهزة</small></div></div><ul class="ams-legend">${Object.entries(ST).map(([k, t]) => `<li>${badge(k)}<b>${c[k] || 0}</b></li>`).join('')}</ul></div></div>
  <div class="ams-card"><h3>توزيع الأسطول على البريمات</h3>${rows.length ? rows.map((r) => `<div class="exec-bar-row"><span>${esc(r.s.name)}</span>${bar(r.n, total)}<b>${r.n}</b></div>`).join('') : '<p class="exec-empty">لم تضف بريمات بعد</p>'}${unassigned ? `<div class="exec-bar-row"><span>بدون بريمة</span>${bar(unassigned, total, 'warn')}<b>${unassigned}</b></div>` : ''}</div>
 </div>
 <div class="ams-card"><h3>البريمات</h3><div class="exec-tbl-wrap"><table class="exec-tbl"><thead><tr><th>البريمة</th><th>السيارات</th><th>جاهزة</th><th>غير جاهزة</th><th>أعطال</th><th>ممرضين</th><th>أطباء</th><th>سائقين</th><th>الجاهزية</th></tr></thead><tbody>
 ${rows.map((r) => `<tr><td><b>${esc(r.s.name)}</b></td><td>${r.n}</td><td>${r.r}</td><td>${r.d}</td><td>${r.of}</td><td>${r.nurse}</td><td>${r.doctor}</td><td>${r.driver}</td><td>${bar(r.r, r.n, r.n && r.r / r.n < 0.5 ? 'bad' : '')}</td></tr>`).join('')}
 </tbody><tfoot><tr><td>الإجمالي</td><td>${tot.n}</td><td>${tot.r}</td><td>${tot.d}</td><td>${tot.of}</td><td>${tot.nurse}</td><td>${tot.doctor}</td><td>${tot.driver}</td><td>${bar(tot.r, tot.n)}</td></tr></tfoot></table></div>${unassigned ? `<p class="exec-empty">+ ${unassigned} سيارة بدون بريمة</p>` : ''}</div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>أعطال مفتوحة (${openF.length})</h3><ul class="exec-list">${openF.slice(0, 7).map((f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<li><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span><b>${esc(x ? x.name : '')}</b><span class="muted">${esc(siteName(x ? x.site_id : null))}</span><small>${FST[f.status]} · منذ ${daysSince(f.created_at)} يوم</small></li>`; }).join('') || '<li class="muted">لا توجد أعطال مفتوحة</li>'}</ul></div>
  <div class="ams-card"><h3>أحدث الفحوصات</h3><ul class="exec-list">${S.insp.slice(0, 7).map((i) => { const x = S.vehicles.find((a) => a.id === i.vehicle_id); return `<li><b>${esc(x ? x.name : '')}</b><span class="muted">فحص ${KIND_AR[i.kind] || ''}</span>${badge(i.result)}<small>${fmt(i.created_at)}</small></li>`; }).join('') || '<li class="muted">لا توجد فحوصات مسجلة</li>'}</ul></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>التغطية البشرية</h3><div class="exec-role">
  ${[['nurse', 'ممرضين'], ['doctor', 'أطباء'], ['driver', 'سائقين']].map(([r, t]) => `<div class="row"><span>${t}</span>${bar(cnt(r), maxRole)}<b>${cnt(r)}</b></div>`).join('')}
  </div><p class="exec-mgr">الإدارة: ${['gm', 'ceo', 'nursing', 'doctors', 'movement', 'maint'].map((r) => `${ROLE[r]} ${cnt(r)}`).join(' · ')}</p><p class="muted">فريق بدون بريمة: ${staff.filter((p) => ['nurse', 'doctor', 'driver'].includes(p.role) && !p.site_id).length}</p></div>
  <div class="ams-card"><h3>تنبيهات تحتاج قرار</h3><ul class="exec-list">${alerts.map(([ic, tx]) => `<li><span class="ai">${ic}</span><span class="at">${tx}</span></li>`).join('') || '<li class="muted">كل حاجة مظبوطة</li>'}</ul></div>
 </div>`;
 bindNotif(v);
 bindPush(v);
 const bl = $('#bklast');
 if (bl) bkLast(bl);
 const bk = $('#bkexp');
 if (bk) bk.onclick = async () => { const label = bk.textContent; bk.disabled = true; bk.textContent = 'جاري تجهيز الملف...'; try { const r = await buildBackup(S.me); saveCsv(r.csv, r.name); toast('تم تنزيل ' + r.name); } catch (e) { toast('تعذر التصدير: ' + e.message); } finally { bk.disabled = false; bk.textContent = label; } };
}

function vehiclesV(v) {
 if (S.vid) return vehicleV(v);
 const f = S.f; if (!f.site && S.me.site_id && !f._set) { f.site = S.me.site_id; f._set = 1; }
 const list = S.vehicles.filter((x) => (!f.q || hitQ(f.q, x.name, x.plate)) && (!f.site || (f.site === 'none' ? !x.site_id : x.site_id === f.site)) && (!f.st || x.status === f.st));
 v.innerHTML = `<h2 class="ams-h">السيارات (${list.length})</h2><div class="ams-filters"><input id="q" placeholder="بحث بالاسم أو رقم اللوحة" value="${esc(f.q)}"><span id="vbusy" class="muted" style="font-size:12px"></span><select id="fs"><option value="">كل البريمات</option><option value="none" ${f.site === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f.site === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select id="fst"><option value="">كل الحالات</option>${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${f.st === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
 <div class="ams-cards">${list.map((x) => `<button class="ams-card ams-vcard" data-v="${x.id}"><div class="ams-row"><b>${esc(x.name)}</b>${badge(x.status)}</div><p class="muted">اللوحة: ${esc(x.plate || 'لم تسجل بعد')}</p><p class="muted">📍 ${esc(siteName(x.site_id))}</p><p class="muted">👥 ${esc(crewShort(x) || 'بدون طاقم')}</p></button>`).join('')}</div>`;
 const vgo = debounce((val, pos) => { f.q = val; vehiclesV(v); const q2 = $('#q'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } });
 $('#q').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#vbusy'); if (b) b.textContent = 'بيدور...'; vgo(val, pos); };
 $('#fs').onchange = (e) => { f.site = e.target.value; vehiclesV(v); }; $('#fst').onchange = (e) => { f.st = e.target.value; vehiclesV(v); };
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.vid = b.dataset.v; render(); });
}
const CREW_AR = { nurse: 'الممرض', doctor: 'الطبيب', driver: 'السائق' };
const CREW_KEYS = ['nurse', 'doctor', 'driver'];
const staffName = (id) => { const p = (S.staff || []).find((a) => a.id === id); return p ? (p.full_name || p.username) : ''; };
const crewFull = (x) => !!(x.nurse_id && x.doctor_id && x.driver_id);
const crewShort = (x) => CREW_KEYS.map((k) => staffName(x[k + '_id'])).filter(Boolean).join(' · ');
const crewOf = (p) => { const x = (S.vehicles || []).find((v) => v.nurse_id === p.id || v.doctor_id === p.id || v.driver_id === p.id); return x ? x.name : ''; };
function crewChips(x) {
 return CREW_KEYS.map((k) => { const n = staffName(x[k + '_id']); return `<span class="crew-chip ${n ? 'on' : ''}">${CREW_AR[k]}: ${n ? esc(n) : 'غير محدد'}</span>`; }).join('');
}
function crewSel(kind, cur, id, siteId) {
 const list = (S.staff || []).filter((p) => p.role === kind);
 const same = list.filter((p) => p.site_id && p.site_id === siteId), other = list.filter((p) => !(p.site_id && p.site_id === siteId));
 const opt = (p) => `<option value="${p.id}" ${cur === p.id ? 'selected' : ''}>${esc(p.full_name || p.username)} (${esc(p.username)})</option>`;
 return `<label>${CREW_AR[kind]}<select id="${id}"><option value="">بدون</option>${same.length ? `<optgroup label="على نفس البريمة">${same.map(opt).join('')}</optgroup>` : ''}${other.length ? `<optgroup label="باقي الفريق">${other.map(opt).join('')}</optgroup>` : ''}</select></label>`;
}
async function vehicleV(v) {
 const x = S.vehicles.find((a) => a.id === S.vid); const r = S.me.role; const canEdit = EDIT_V.includes(r); const crewEdit = ['gm', 'ceo'].includes(r); const mine = (S.me.site_id && S.me.site_id === x.site_id);
 const canFault = FAULT_ROLES.includes(r) && (['gm', 'maint', 'movement', 'doctors', 'nursing'].includes(r) || mine);
 const fl = S.faults.filter((f) => f.vehicle_id === x.id), il = S.insp.filter((i) => i.vehicle_id === x.id);
 const insIds = il.map((i) => i.id), phN = {};
 if (insIds.length) { const { data: phd } = await sb.from('record_photos').select('entity_id').eq('entity_type', 'inspection').in('entity_id', insIds); (phd || []).forEach((p) => { phN[p.entity_id] = (phN[p.entity_id] || 0) + 1; }); }
 const sm = S.invSum[x.id] || { total: 0, ok: 0, missing: '' };
 v.innerHTML = `<div class="ams-backbar"><button class="ams-back" id="bk">→ رجوع</button></div><div class="ams-card"><div class="ams-vhead"><h2>${esc(x.name)}</h2>${badge(x.status)}</div>
 ${canEdit ? `<div class="ams-form2" style="margin-top:12px"><label>رقم اللوحة<input id="pl" value="${esc(x.plate || '')}" placeholder="الرقم المكتوب على السيارة"></label><label>البريمة<select id="st"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${x.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label>الموديل<input id="md" value="${esc(x.model || '')}"></label>${['gm', 'ceo', 'maint'].includes(r) ? `<label>الحالة<select id="sx">${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}<button class="ams-btn" id="sv">حفظ</button></div>`
 : `<dl class="ams-facts"><div><dt>رقم اللوحة</dt><dd>${esc(x.plate || 'لم تسجل بعد')}</dd></div><div><dt>البريمة</dt><dd>${esc(siteName(x.site_id))}</dd></div><div><dt>الموديل</dt><dd>${esc(x.model || '-')}</dd></div></dl>`}
 <div class="ams-card"><div class="ams-row"><h3>طاقم السيارة</h3>${crewEdit ? '<span class="muted">اختار الاسم وبيتحفظ على طول</span>' : ''}</div>
  ${crewEdit ? `<div class="ams-form2" style="margin-top:8px">${crewSel('nurse', x.nurse_id, 'cn', x.site_id)}${crewSel('doctor', x.doctor_id, 'cd', x.site_id)}${crewSel('driver', x.driver_id, 'cv', x.site_id)}</div>` : `<div class="crew-chips">${crewChips(x)}</div>`}
  <div id="clogbox" style="margin-top:8px"><p class="muted">جاري تحميل سجل الطاقم...</p></div></div>
 ${canFault ? '<button class="ams-btn red" id="fa" style="margin-top:12px">⚠️ تسجيل عطل</button>' : ''}${['gm', 'ceo'].includes(S.me.role) ? '<button class="ams-btn ghost" data-arch="vehicle" data-id="' + x.id + '" style="margin-top:12px">🗄️ إيقاف السيارة</button>' : ''}</div>
 <div class="ams-card"><div class="ams-row"><h3>العهدة (${sm.ok} من ${sm.total})</h3><button class="ams-btn sm ghost" id="invgo">فتح العهدة</button></div><p class="muted">الأصناف الناقصة: ${esc(sm.missing ? String(sm.missing).split('، ').slice(0, 6).join('، ') : 'لا شيء')}</p>${Number(sm.expired) ? `<p class="ams-exp">⚠️ ${sm.expired} صنف منتهي الصلاحية</p>` : ''}${Number(sm.soon_exp) ? `<p class="ams-soon">⏳ ${sm.soon_exp} صنف قرب انتهاء الصلاحية</p>` : ''}</div>
 <div class="ams-card"><h3>الأعطال (${fl.length})</h3>${fl.map((f) => `<p>${f.status === 'resolved' ? '✅' : '🛠️'} ${esc(f.description)} <span class="muted">- ${SEV[f.severity]} - ${FST[f.status]} - ${fmt(f.created_at)}</span></p>`).join('') || '<p class="muted">لا أعطال</p>'}</div>
 <div class="ams-card"><h3>سجل الفحوصات (${il.length})</h3><ul class="ams-hist">${il.map((i) => `<li><div class="ams-row"><b>فحص ${KIND_AR[i.kind]}</b>${badge(i.result)}</div><p class="muted">${fmt(i.created_at)}${i.inspector ? ' · ' + esc(staffName(i.inspector) || '') : ''} ${i.notes ? '- ' + esc(i.notes) : ''}</p>${phN[i.id] ? `<button class="ams-btn sm ghost" data-pi="${i.id}">🖼️ الصور (${phN[i.id]})</button>` : ''}</li>`).join('') || '<li class="muted">لا فحوصات بعد</li>'}</ul></div>`;
 $('#bk').onclick = () => { S.vid = null; render(); };
 $('#invgo').onclick = () => { S.page = 'inv'; S.ivid = x.id; render(); };
 v.querySelectorAll('[data-pi]').forEach((b) => b.onclick = async () => {
  const m = modal(`<h3>صور الفحص</h3><div id="phg"><p class="muted">جاري التحميل...</p></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
  photoGalleryInto(m.querySelector('#phg'), 'inspection', b.dataset.pi);
 });
 if (crewEdit) {
  [['nurse', 'cn'], ['doctor', 'cd'], ['driver', 'cv']].forEach(([k, id]) => {
   const el = $('#' + id); if (!el) return;
   el.onchange = async () => {
    const val = el.value || null;
    const { error } = await sb.from('vehicles').update({ [k + '_id']: val, updated_at: new Date().toISOString() }).eq('id', x.id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    toast('تم تحديث الطاقم'); await loadAll(); render();
   };
  });
 }
 const clogBox = v.querySelector('#clogbox');
 if (clogBox) {
  const { data: lg } = await sb.from('vehicle_crew_log').select('*').eq('vehicle_id', x.id).order('created_at', { ascending: false }).limit(15);
  const lgRows = lg || [];
  clogBox.innerHTML = '<h4 style="margin:6px 0 4px">سجل الطاقم</h4>' + (lgRows.length ? `<ul class="ams-hist">${lgRows.map((r0) => `<li><b>${CREW_AR[r0.role] || r0.role}:</b> ${esc(staffName(r0.profile_id) || 'بدون')} <span class="muted">(بدل ${esc(staffName(r0.prev_profile_id) || 'بدون')}) · ${fmt(r0.created_at)}${r0.by_id ? ' · بواسطة ' + esc(staffName(r0.by_id) || '—') : ''}</span></li>`).join('')}</ul>` : '<p class="muted">مفيش تغييرات مسجلة بعد</p>');
 }
 if (canEdit) $('#sv').onclick = async () => {
  const upd = { plate: $('#pl').value.trim() || null, site_id: $('#st').value || null, model: $('#md').value.trim() || null, updated_at: new Date().toISOString() }; if ($('#sx')) upd.status = $('#sx').value;
  const { error } = await sb.from('vehicles').update(upd).eq('id', x.id); if (error) return toast(error.message.includes('duplicate') ? 'رقم اللوحة مسجل لسيارة أخرى' : 'تعذر الحفظ: ' + error.message);
  toast('تم الحفظ'); await loadAll(); render(); };
 if (canFault) $('#fa').onclick = () => faultModal(x);
}

const CAT_AR = ['جهاز', 'مستهلك', 'دواء', 'محلول'];
const today = () => new Date().toISOString().slice(0, 10);

// ===== صور الحالات والفحوصات =====
const PHOTO_BUCKET = 'record-photos';
const PHOTO_MAX = 5;
const PHOTO_DIM = 1600;
const PHOTO_TARGET = 450 * 1024;
async function compressPhoto(file) {
 try {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, PHOTO_DIM / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  let q = 0.8, blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q));
  while (blob && blob.size > PHOTO_TARGET && q > 0.45) { q = Math.round((q - 0.15) * 100) / 100; blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q)); }
  if (!blob) return { blob: file, width: 0, height: 0 };
  return { blob, width: w, height: h };
 } catch (e) { return { blob: file, width: 0, height: 0 }; }
}
function photoPicker() {
 return `<div class="ams-card"><h3>صور</h3><p class="muted">تقدر تصور من الكاميرا أو تختار من المعرض، لحد ${PHOTO_MAX} صور. الصور بتتصغر تلقائي قبل الرفع، ومحدش بيشوفها غير اللي ليه حق يشوف الحالة نفسها.</p><label class="ams-btn ghost" style="display:inline-block;cursor:pointer;margin-top:6px">📷 اختيار صور<input type="file" id="phin" accept="image/*" multiple style="display:none"></label><div class="ph-grid" id="phprev"></div></div>`;
}
function photoBind(root, store) {
 const inp = root.querySelector('#phin'), box = root.querySelector('#phprev');
 if (!inp || !box) return;
 const draw = () => {
  box.innerHTML = store.map((p, i) => `<div class="ph-item"><img src="${p.url}" alt=""><button type="button" data-phx="${i}" class="ph-x" aria-label="حذف الصورة">×</button><span>${Math.round((p.blob.size || 0) / 1024)} ك.ب</span></div>`).join('');
  box.querySelectorAll('[data-phx]').forEach((b) => b.onclick = () => { const k = Number(b.dataset.phx); URL.revokeObjectURL(store[k].url); store.splice(k, 1); draw(); });
 };
 inp.onchange = async (e) => {
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  for (const f of files) {
   if (store.length >= PHOTO_MAX) { toast(`أقصى عدد ${PHOTO_MAX} صور`); break; }
   if (!/^image\//.test(f.type || '')) continue;
   const c = await compressPhoto(f);
   store.push({ blob: c.blob, width: c.width, height: c.height, url: URL.createObjectURL(c.blob) });
  }
  e.target.value = ''; draw();
 };
 draw();
}
async function uploadPhotos(kind, id, store) {
 if (!store.length) return 0;
 let n = 0;
 for (let i = 0; i < store.length; i++) {
  const p = store[i];
  const path = `${kind}/${id}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await sb.storage.from(PHOTO_BUCKET).upload(path, p.blob, { contentType: 'image/jpeg' });
  if (error) { toast(`تعذر رفع صورة ${i + 1}: ${error.message}`); continue; }
  const { error: e2 } = await sb.from('record_photos').insert({ entity_type: kind, entity_id: id, storage_path: path, mime: 'image/jpeg', bytes: p.blob.size, width: p.width || null, height: p.height || null, uploaded_by: S.me.id });
  if (e2) { toast('تعذر حفظ بيانات صورة: ' + e2.message); continue; }
  n++;
 }
 store.forEach((p) => URL.revokeObjectURL(p.url));
 return n;
}
async function photoGalleryHTML(kind, id) {
 const { data, error } = await sb.from('record_photos').select('*').eq('entity_type', kind).eq('entity_id', id).order('created_at');
 if (error || !data || !data.length) return '';
 const { data: sg } = await sb.storage.from(PHOTO_BUCKET).createSignedUrls(data.map((p) => p.storage_path), 600);
 const m = {}; (sg || []).forEach((s) => { if (s.signedUrl) m[s.path] = s.signedUrl; });
 return `<div class="ams-card"><h3>الصور (${data.length})</h3><div class="ph-grid">${data.map((p) => { const u = m[p.storage_path]; return `<a class="ph-item" href="${u || '#'}" target="_blank" rel="noopener">${u ? `<img src="${u}" alt="" loading="lazy">` : '<span class="muted">تعذر فتح الصورة</span>'}<span>${esc(staffName(p.uploaded_by) || 'غير معروف')} · ${fmt(p.created_at)}</span></a>`; }).join('')}</div><p class="muted">الصور محفوظة بشكل خاص، والرابط بيفضل شغال ١٠ دقايق بس.</p></div>`;
}
async function photoGalleryInto(el, kind, id) { if (!el) return; const h = await photoGalleryHTML(kind, id); if (h) el.innerHTML = h; }

const fmtD = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
const dayDiff = (d) => Math.round((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
const expInfo = (d) => { if (!d) return null; const n = dayDiff(d); if (n < 0) return { cls: 'ams-exp', txt: 'منتهي من ' + Math.abs(n) + ' يوم' }; if (n <= 30) return { cls: 'ams-soon', txt: n === 0 ? 'ينتهي اليوم' : 'قرب الانتهاء (' + n + ' يوم)' }; return null; };
const isOk = (s) => s === 'موجود' || s === 'يعمل';
const onCrew = (x, id) => !!(id && (x.nurse_id === id || x.doctor_id === id || x.driver_id === id));
const myVehicles = () => {
  const r = S.me.role;
  if (['nurse', 'doctor'].includes(r)) return S.vehicles.filter((x) => onCrew(x, S.me.id));
  return S.vehicles;
};
const canEditInv = (x) => {
  const r = S.me.role;
  if (['gm', 'ceo'].includes(r)) return true;
  return ['nurse', 'doctor'].includes(r) && onCrew(x, S.me.id);
};
const catOf = (id) => S.cat.find((c) => c.id === id) || {};
const itemName = (r) => (r.is_custom ? (r.custom_name || 'صنف مضاف') : (catOf(r.catalog_id).name || 'صنف'));
const itemCat = (r) => (r.is_custom ? (r.cat || 'مستهلك') : (catOf(r.catalog_id).category || 'مستهلك'));
const itemOrd = (r) => (r.is_custom ? 900 : (catOf(r.catalog_id).ord ?? 800));
const stOpts = (r) => (itemCat(r) === 'جهاز' ? ['يعمل', 'لا يعمل'] : ['موجود', 'غير موجود']);
const stateBadge = (st) => `<span class="ams-badge ${isOk(st) ? 'ams-ready' : 'ams-notready'}">${esc(st)}</span>`;

async function loadVi(vid) {
  const { data, error } = await sb.from('vehicle_items').select('*').eq('vehicle_id', vid);
  if (error) { S.vi = []; toast('تعذر تحميل العهدة: ' + error.message); return []; }
  S.vi = (data || []).sort((a, b) => itemOrd(a) - itemOrd(b) || itemName(a).localeCompare(itemName(b), 'ar'));
  return S.vi;
}

function invRow(r, editable) {
  const e = expInfo(r.expiry);
  const nm = `${r.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${itemOrd(r) < 800 ? itemOrd(r) + '. ' : ''}${esc(itemName(r))}`;
  return `<button class="ams-item ${isOk(r.state) ? 'on' : 'off'}" ${editable ? `data-vi="${r.id}"` : 'disabled'}>
      <b>${nm}</b>
      <span>${stateBadge(r.state)}${r.qty != null ? ` <span class="ams-code">×${r.qty}${r.unit ? ' ' + esc(r.unit) : ''}</span>` : ''}</span>
      <span class="ams-dates">${r.expiry ? `<span class="${e ? e.cls : 'muted'}">صلاحية: ${esc(fmtD(r.expiry))}${e ? ' - ' + e.txt : ''}</span>` : '<span class="muted">بدون صلاحية مسجلة</span>'}${r.checked_on ? ` · <span class="muted">آخر جرد: ${esc(fmtD(r.checked_on))}</span>` : ''}</span>
    </button>`;
}

function invTable(rows, editable) {
  if (!rows.length) return '<p class="muted">لا أصناف بعد.</p>';
  const byCat = {};
  rows.forEach((r) => { const k = itemCat(r); (byCat[k] ||= []).push(r); });
  return ['جهاز', 'مستهلك', 'دواء', 'محلول', 'مضافة'].filter((k) => byCat[k]).map((k) => `<h4 style="margin:14px 0 6px">${k === 'مضافة' ? 'أصناف مضافة' : k} (${byCat[k].length})</h4>
    <div class="ams-items">${byCat[k].map((r) => invRow(r, editable)).join('')}</div>`).join('');
}

async function invV(v) {
  const vs = myVehicles();
  if (!S.ivid || !vs.some((a) => a.id === S.ivid)) S.ivid = vs[0]?.id || null;
  const x = vs.find((a) => a.id === S.ivid);
  const editable = !!x && canEditInv(x);
  v.innerHTML = `<h2 class="ams-h">العهدة - Ambulance Check List</h2>
    ${vs.length > 12 ? `<label class="ams-mv">السيارة<select id="ivsel">${vs.map((a) => `<option value="${a.id}" ${a.id === S.ivid ? 'selected' : ''}>${esc(a.name)}${a.site_id ? ' - ' + esc(siteName(a.site_id)) : ''}</option>`).join('')}</select></label>` : `<div class="ams-chips" style="margin-bottom:10px">${vs.map((a) => `<button class="ams-code" data-sel="${a.id}" style="${a.id === S.ivid ? 'background:#12326b;color:#fff' : ''}">${esc(a.name)}</button>`).join('') || '<span class="muted">لا سيارات</span>'}</div>`}
    ${x ? '<div class="ams-card" id="invcard"><p class="muted">جاري تحميل العهدة...</p></div>' : '<div class="ams-card muted">لا سيارات متاحة لحسابك</div>'}`;
  v.querySelectorAll('[data-sel]').forEach((b) => b.onclick = () => { S.ivid = b.dataset.sel; render(); });
  const ivsel = v.querySelector('#ivsel'); if (ivsel) ivsel.onchange = () => { S.ivid = ivsel.value; render(); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const card = v.querySelector('#invcard'); if (!card) return;
  const ok = rows.filter((r) => isOk(r.state)).length;
  const exp = rows.filter((r) => r.expiry && dayDiff(r.expiry) < 0).length;
  const soon = rows.filter((r) => r.expiry && dayDiff(r.expiry) >= 0 && dayDiff(r.expiry) <= 30).length;
  card.innerHTML = `<div class="ams-row"><h3>${esc(x.name)} <span class="muted">${esc(siteName(x.site_id))}</span></h3><span class="ams-code">${ok} من ${rows.length}</span></div>
    ${exp ? `<p class="ams-exp">⚠️ ${exp} صنف منتهي الصلاحية</p>` : ''}${soon ? `<p class="ams-soon">⏳ ${soon} صنف قرب انتهاء الصلاحية</p>` : ''}
    <p class="muted">اضغط على أي صنف لتسجيل حالته وكميته وتاريخ صلاحيته.</p>
    <div class="ams-filters" style="grid-template-columns:1fr"><input id="iq" placeholder="بحث باسم الصنف" value="${esc(S.invQ || '')}"><span id="ibusy" class="muted" style="font-size:12px"></span></div>
    ${editable ? '<div class="ams-row" style="gap:8px;margin:6px 0 10px"><button class="ams-btn sm" id="invadd">+ إضافة صنف للسيارة</button><button class="ams-btn sm ghost" id="invall">تحديد الكل موجود</button></div>' : ''}
    ${invTable(rows.filter((r) => !S.invQ || hitQ(S.invQ, itemName(r))), editable)}`;
  const igo = debounce((val, pos) => { S.invQ = val; invV(v); const n2 = document.querySelector('#iq'); if (n2) { n2.focus(); n2.setSelectionRange(pos, pos); } });
  card.querySelector('#iq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = card.querySelector('#ibusy'); if (b) b.textContent = 'بيدور...'; igo(val, pos); };
  if (!editable) return;
  card.querySelector('#invadd').onclick = () => addItemModal(x);
  card.querySelector('#invall').onclick = async () => {
    const bad = rows.filter((r) => !isOk(r.state));
    if (!bad.length) return toast('كل الأصناف مسجلة موجودة');
    const now = new Date().toISOString();
    const dev = bad.filter((r) => stOpts(r)[0] === 'يعمل').map((r) => r.id);
    const oth = bad.filter((r) => stOpts(r)[0] === 'موجود').map((r) => r.id);
    if (dev.length) { const { error } = await sb.from('vehicle_items').update({ state: 'يعمل', checked_on: today(), updated_at: now }).in('id', dev); if (error) return toast('تعذر الحفظ: ' + error.message); }
    if (oth.length) { const { error } = await sb.from('vehicle_items').update({ state: 'موجود', checked_on: today(), updated_at: now }).in('id', oth); if (error) return toast('تعذر الحفظ: ' + error.message); }
    toast('تم تحديد ' + bad.length + ' صنف كموجود'); await loadAll(); render();
  };
  card.querySelectorAll('[data-vi]').forEach((b) => b.onclick = () => itemModal(b.dataset.vi, x));
}

function itemModal(viId, veh) {
  const r0 = S.vi.find((a) => a.id === viId); if (!r0) return;
  const opts = stOpts(r0);
  const m = modal(`<h3>${esc(itemName(r0))} - ${esc(veh.name)}</h3>
    <label>الحالة<select id="is">${opts.map((o) => `<option ${r0.state === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    ${r0.is_custom ? `<label>اسم الصنف<input id="ix" value="${esc(r0.custom_name || '')}"></label><label>النوع<select id="icat">${CAT_AR.map((k) => `<option ${itemCat(r0) === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>` : ''}
    <div class="ams-form2"><label>الكمية<input id="iq" type="number" min="0" value="${r0.qty ?? ''}"></label><label>الوحدة<input id="iu" value="${esc(r0.unit || '')}" placeholder="عدد / علبة / أمبول"></label></div>
    <div class="ams-form2"><label>تاريخ الصلاحية<input id="ie" type="date" value="${r0.expiry || ''}"></label><label>تاريخ آخر جرد<input id="ick" type="date" value="${r0.checked_on || today()}"></label></div>
    <label>ملاحظات<input id="in" value="${esc(r0.notes || '')}"></label>
    <div class="ams-row" style="gap:8px;margin-top:8px"><button class="ams-btn" id="iok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>
    ${r0.is_custom ? '<button class="ams-btn red" id="idel" style="margin-top:8px">حذف الصنف المضاف</button>' : ''}`);
  m.querySelector('#iok').onclick = async () => {
    const upd = { state: m.querySelector('#is').value, qty: m.querySelector('#iq').value === '' ? null : Number(m.querySelector('#iq').value), unit: m.querySelector('#iu').value.trim() || null, expiry: m.querySelector('#ie').value || null, checked_on: m.querySelector('#ick').value || null, notes: m.querySelector('#in').value.trim() || null, updated_at: new Date().toISOString() };
    if (r0.is_custom) { upd.custom_name = m.querySelector('#ix').value.trim() || r0.custom_name; upd.cat = m.querySelector('#icat').value; }
    const { error } = await sb.from('vehicle_items').update(upd).eq('id', viId);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    m.remove(); toast('تم الحفظ'); await loadAll(); render();
  };
  if (r0.is_custom) m.querySelector('#idel').onclick = async () => {
    const b = m.querySelector('#idel');
    if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'متأكد؟ اضغط تاني للحذف'; return; }
    const { error } = await sb.from('vehicle_items').delete().eq('id', viId);
    if (error) return toast('تعذر الحذف: ' + error.message);
    m.remove(); toast('تم حذف الصنف'); await loadAll(); render();
  };
}

function addItemModal(veh) {
  const m = modal(`<h3>إضافة صنف - ${esc(veh.name)}</h3>
    <label>اسم الصنف<input id="an" placeholder="مثال: أمبول أتروبين"></label>
    <div class="ams-form2"><label>الكمية<input id="aq" type="number" min="0" value="1"></label><label>الوحدة<input id="au" placeholder="عدد / علبة / أمبول"></label></div>
    <label>النوع<select id="ac">${CAT_AR.map((k) => `<option ${k === 'مستهلك' ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label>تاريخ الصلاحية (اختياري)<input id="ae" type="date"></label>
    <p class="muted">الصنف المضاف يخص هذه السيارة لوحدها، ومش بيغيّر كتالوج الأصناف.</p>
    <div class="ams-row" style="gap:8px"><button class="ams-btn" id="aok">إضافة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
  m.querySelector('#aok').onclick = async () => {
    const name = m.querySelector('#an').value.trim(); if (!name) return toast('اكتب اسم الصنف');
    const cat = m.querySelector('#ac').value;
    const { error } = await sb.from('vehicle_items').insert({ vehicle_id: veh.id, catalog_id: null, is_custom: true, custom_name: name, cat, unit: m.querySelector('#au').value.trim() || null, qty: m.querySelector('#aq').value === '' ? null : Number(m.querySelector('#aq').value), expiry: m.querySelector('#ae').value || null, state: cat === 'جهاز' ? 'يعمل' : 'موجود', checked_on: today() });
    if (error) return toast('تعذر الإضافة: ' + error.message);
    m.remove(); toast('تمت الإضافة'); await loadAll(); render();
  };
}

function catV(v) {
  const r = S.me.role;
  if (r !== 'gm' && r !== 'ceo') return invV(v);
  v.innerHTML = `<h2 class="ams-h">كتالوج الأصناف (${S.cat.length})</h2>
    <p class="muted">الكمية القياسية لكل صنف. كل سيارة تبدأ بها وتقدر تختلف بعد كده.</p>
    <div class="ams-card"><div style="max-height:520px;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead><tr style="background:#f4f8ff;position:sticky;top:0"><th style="padding:6px">#</th><th style="padding:6px;text-align:right">الصنف</th><th style="padding:6px">النوع</th><th style="padding:6px">الكمية القياسية</th><th style="padding:6px">نشط</th><th style="padding:6px"></th></tr></thead>
      <tbody>${S.cat.map((c) => `<tr style="border-top:1px solid #eef3fa"><td style="padding:5px">${c.ord}</td>
        <td style="padding:5px"><input data-n="${c.id}" value="${esc(c.name)}" style="width:100%;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><select data-c="${c.id}" style="font:inherit;padding:4px">${CAT_AR.map((k) => `<option ${c.category === k ? 'selected' : ''}>${k}</option>`).join('')}</select></td>
        <td style="padding:5px"><input data-q="${c.id}" type="number" min="0" value="${c.std_qty}" style="width:70px;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><input data-a="${c.id}" type="checkbox" ${c.active ? 'checked' : ''}></td><td style="padding:5px"><button class="ams-btn sm ghost" data-arch="item" data-id="${c.id}">🗄️</button></td></tr>`).join('')}</tbody></table></div>
      <button class="ams-btn" id="csave" style="margin-top:10px">حفظ التعديلات</button></div>`;
  v.querySelector('#csave').onclick = async () => {
    const btn = v.querySelector('#csave'); btn.disabled = true;
    let n = 0;
    for (const c of S.cat) {
      const name = v.querySelector(`[data-n="${c.id}"]`).value.trim() || c.name;
      const category = v.querySelector(`[data-c="${c.id}"]`).value;
      const std_qty = Number(v.querySelector(`[data-q="${c.id}"]`).value || 0);
      const active = v.querySelector(`[data-a="${c.id}"]`).checked;
      if (name === c.name && category === c.category && std_qty === c.std_qty && active === c.active) continue;
      const { error } = await sb.from('catalog_items').update({ name, category, std_qty, active }).eq('id', c.id);
      if (error) { toast('تعذر حفظ ' + c.name + ': ' + error.message); btn.disabled = false; return; }
      n++;
    }
    toast(n ? 'تم حفظ ' + n + ' تعديل' : 'مفيش تعديلات');
    await loadAll(); render();
  };
}

function faultModal(x) {
 const m = modal(`<h3>تسجيل عطل - ${esc(x.name)}</h3><label>وصف العطل<textarea id="fd" rows="3" placeholder="مثال: الفرامل لا تعمل"></textarea></label><label>الخطورة<select id="fv"><option value="major">جسيم (السيارة غير جاهزة)</option><option value="minor">بسيط</option></select></label><button class="ams-btn red" id="fok">تسجيل العطل</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
 m.querySelector('#fok').onclick = async () => { const d = m.querySelector('#fd').value.trim(); if (!d) return toast('اكتب وصف العطل');
  const { error } = await sb.from('faults').insert({ vehicle_id: x.id, description: d, severity: m.querySelector('#fv').value }); if (error) return toast('تعذر التسجيل: ' + error.message);
  m.remove(); toast('تم تسجيل العطل'); await loadAll(); render(); };
}
function sitesV(v) {
 const canManage = ['gm', 'ceo'].includes(S.me.role);
 const vsOf = (id) => S.vehicles.filter((x) => x.site_id === id);
 v.innerHTML = `<h2 class="ams-h">البريمات (${S.sites.length})</h2>${canManage ? '<div class="ams-card"><h3>إضافة بريمة جديدة</h3><div class="ams-form2"><label>اسم البريمة<input id="ns" placeholder="مثال: بريمة 2"></label><button class="ams-btn" id="ad">إضافة بريمة</button></div><p class="muted">بعد إضافة البريمة تقدر تنقل لها السيارات من تبويب السيارات، وتضيف له الفريق من تبويب الموظفون.</p></div>' : ''}
 <div class="ams-cards">${S.sites.map((s) => { const vs = vsOf(s.id); const withCrew = vs.filter((x) => crewFull(x)).length; return `<div class="ams-card"><div class="ams-row"><b>📍 ${esc(s.name)}</b><span class="ams-code">${vs.length} سيارة</span></div><p class="muted">👥 طواقم كاملة: ${withCrew} من ${vs.length}</p><div class="ams-chips">${vs.map((x) => `<span class="ams-code" style="cursor:pointer" data-v="${x.id}">${esc(x.name)}</span>`).join('') || '<span class="muted">لا سيارات</span>'}</div>${canManage ? `<div class="ams-row" style="margin-top:10px"><button class="ams-btn sm ghost" data-rn="${s.id}">تعديل الاسم</button><button class="ams-btn sm ghost" data-arch="site" data-id="${s.id}">🗄️ إيقاف</button></div>` : ''}</div>`; }).join('') || '<div class="ams-card muted">لم تضف بريمات بعد</div>'}</div>`;
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.page = 'vehicles'; S.vid = b.dataset.v; render(); });
 if (canManage) {
  $('#ad').onclick = async () => { const n = $('#ns').value.trim(); if (!n) return toast('اكتب اسم البريمة'); const b = $('#ad'); b.disabled = true; const { error } = await sb.from('sites').insert({ name: n }); if (error) { b.disabled = false; return toast('تعذر الإضافة: ' + error.message); } toast('تمت إضافة البريمة'); await loadAll(); render(); };
  v.querySelectorAll('[data-rn]').forEach((b) => b.onclick = () => {
   const st = S.sites.find((x) => x.id === b.dataset.rn);
   const m = modal(`<h3>تعديل اسم البريمة</h3><label>الاسم<input id="rn2" value="${esc(st.name)}"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="rok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
   m.querySelector('#rok').onclick = async () => { const n = m.querySelector('#rn2').value.trim(); if (!n) return toast('اكتب الاسم'); const { error } = await sb.from('sites').update({ name: n }).eq('id', st.id); if (error) return toast('تعذر الحفظ: ' + error.message); m.remove(); toast('تم تعديل الاسم'); await loadAll(); render(); };
  });
 }
}

function faultsV(v) {
 const r = S.me.role, mgr = ['gm', 'maint'].includes(r); const open = S.faults.filter((f) => f.status !== 'resolved'), done = S.faults.filter((f) => f.status === 'resolved');
 const row = (f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<div class="ams-card"><div class="ams-row"><b>${esc(x?.name)} <span class="muted">${esc(siteName(x?.site_id))}</span></b><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span></div><p>${esc(f.description)}</p><p class="muted">${FST[f.status]} - ${fmt(f.created_at)} - بلغ: ${esc(staffName(f.reported_by) || ROLE[f.reporter_role] || '-')}</p>${mgr && f.status !== 'resolved' ? `<div class="ams-row"><button class="ams-btn sm ghost" data-ip="${f.id}">جاري الإصلاح</button><button class="ams-btn sm" data-rs="${f.id}">تم الإصلاح</button></div>` : ''}</div>`; };
 v.innerHTML = `<h2 class="ams-h">${mgr ? 'قائمة الصيانة' : 'الأعطال'} (${open.length} مفتوح)</h2>${open.map(row).join('') || '<div class="ams-card muted">لا توجد أعطال مفتوحة</div>'}${done.length ? `<h3>تم إصلاحها</h3>${done.slice(0, 20).map(row).join('')}` : ''}`;
 v.querySelectorAll('[data-ip]').forEach((b) => b.onclick = async () => { await sb.from('faults').update({ status: 'in_progress' }).eq('id', b.dataset.ip); const f = S.faults.find((a) => a.id === b.dataset.ip); await sb.from('vehicles').update({ status: 'UNDER MAINTENANCE' }).eq('id', f.vehicle_id); await loadAll(); render(); });
 v.querySelectorAll('[data-rs]').forEach((b) => b.onclick = () => { const f = S.faults.find((a) => a.id === b.dataset.rs); const x = S.vehicles.find((a) => a.id === f.vehicle_id);
  const m = modal(`<h3>إغلاق العطل - ${esc(x.name)}</h3><label>ملاحظة الإصلاح<textarea id="rn" rows="2"></textarea></label><label>حالة السيارة بعد الإصلاح<select id="rs"><option value="READY">جاهزة للتشغيل</option><option value="PENDING">قيد الاستكمال (تحتاج إعادة فحص)</option></select></label><button class="ams-btn" id="ok">تأكيد</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
  m.querySelector('#ok').onclick = async () => { await sb.from('faults').update({ status: 'resolved', resolution: m.querySelector('#rn').value, resolved_at: new Date().toISOString() }).eq('id', f.id);
   const still = S.faults.some((a) => a.vehicle_id === f.vehicle_id && a.id !== f.id && a.status !== 'resolved' && a.severity === 'major');
   await sb.from('vehicles').update({ status: still ? 'NOT READY' : m.querySelector('#rs').value, updated_at: new Date().toISOString() }).eq('id', f.vehicle_id); m.remove(); toast('تم إغلاق العطل'); await loadAll(); render(); }; });
}
function inspCalc(ans, shortages) {
  const why = []; let crit = 0, warn = 0;
  INSP7.forEach((i) => { if (i.jard) return; if (ans[i.id] === 'لا') { why.push(i.t); if (i.crit) crit++; else warn++; } });
  if (shortages > 0) { why.push('نواقص في الجرد: ' + shortages + ' صنف'); crit++; }
  return { status: crit ? 'PENDING' : warn ? 'WARNING' : 'READY', why };
}

async function inspectV(v) {
  const r = S.me.role;
  let vs = S.vehicles;
  if (['nurse', 'doctor'].includes(r)) vs = vs.filter((x) => onCrew(x, S.me.id));
  if (['nurse', 'doctor'].includes(r) && !vs.length) { v.innerHTML = '<h2 class="ams-h">الفحص</h2><div class="ams-card">مش متعين على سيارة لسه. لما المدير يحطك على سيارة هتلاقيها هنا.</div>'; return; }
  const ans = S.ans || (S.ans = {});
  const x = vs.find((a) => a.id === S.ivSel);
  v.innerHTML = `<h2 class="ams-h">فحص التسليم والتسلّم</h2>
    <label class="ams-mv">السيارة${['nurse', 'doctor'].includes(r) ? ' (سيارات بريمتك فقط)' : ''}<select id="iv"><option value="">اختر السيارة</option>${vs.map((a) => `<option value="${a.id}" ${S.ivSel === a.id ? 'selected' : ''}>${esc(a.name)} - ${esc(siteName(a.site_id))}</option>`).join('')}</select></label>
    <div id="ck">${x ? '<div class="ams-card muted">جاري تحميل العهدة...</div>' : '<div class="ams-card muted">اختر السيارة عشان تبدأ الفحص.</div>'}</div>`;
  $('#iv').onchange = (e) => { S.ivSel = e.target.value; S.ans = {}; S.jopen = 0; inspectV(v); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const ck = v.querySelector('#ck'); if (!ck) return;
  const shorts = () => S.vi.filter((q) => !isOk(q.state)).length;
  const jRow = (q) => {
    const o = stOpts(q);
    return `<div class="ams-jrow" data-jr="${q.id}"><span class="jn">${q.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${esc(itemName(q))}${q.qty != null ? ` <span class="ams-code">×${q.qty}</span>` : ''}</span>
      <span class="yn"><button data-js="${q.id}" data-v="${o[0]}" class="${isOk(q.state) ? 'ony' : ''}">${o[0]}</button><button data-js="${q.id}" data-v="${o[1]}" class="${isOk(q.state) ? '' : 'onn'}">${o[1]}</button></span>
      <input type="date" data-je="${q.id}" value="${q.expiry || ''}" aria-label="تاريخ الصلاحية"></div>`;
  };
  ck.innerHTML = `<div class="ams-card"><h3>بنود النموذج</h3>
      ${INSP7.map((i) => {
        if (i.jard) return `<div class="ams-item"><span>${esc(i.t)}<em>*</em></span><span class="yn" id="jans"></span></div>`;
        const a = ans[i.id] || 'نعم';
        return `<div class="ams-item"><span>${esc(i.t)}${i.crit ? '<em>*</em>' : ''}</span><span class="yn"><button data-y="${i.id}" class="${a === 'نعم' ? 'ony' : ''}">نعم</button><button data-n="${i.id}" class="${a === 'لا' ? 'onn' : ''}">لا</button></span></div>`;
      }).join('')}</div>
    <div class="ams-card"><div class="ams-row"><h3>الجرد <span id="jcnt"></span></h3><button class="ams-btn sm ghost" id="jtog">${S.jopen ? 'إغلاق الجرد' : 'فتح الجرد'}</button></div>
      <p class="muted" id="jshort"></p>
      ${S.jopen ? `<div class="ams-jlist">${S.vi.map(jRow).join('')}</div>` : ''}</div>
    <div class="ams-card ams-result" id="rs"></div>
    <label class="ams-mv" style="max-width:none">ملاحظات<textarea id="nt" rows="2"></textarea></label>
    ${photoPicker()}
    <button class="ams-btn big" id="sub">حفظ الفحص</button>`;
  const ph = []; photoBind(ck, ph);
  const counts = () => {
    const sh = shorts();
    ck.querySelector('#jcnt').textContent = `(${S.vi.length - sh} من ${S.vi.length})`;
    ck.querySelector('#jshort').textContent = sh ? 'النواقص: ' + S.vi.filter((q) => !isOk(q.state)).map((q) => itemName(q)).slice(0, 10).join('، ') : 'مفيش نواقص';
    ck.querySelector('#jans').innerHTML = stateBadge(sh ? 'غير موجود' : 'موجود');
    const c = inspCalc(ans, sh);
    ck.querySelector('#rs').innerHTML = `<h3>النتيجة المتوقعة: ${badge(c.status)}</h3>${c.why.length ? `<ul>${c.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="muted">كل البنود نعم</p>'}`;
  };
  counts();
  ck.querySelectorAll('[data-y]').forEach((b) => b.onclick = () => { ans[b.dataset.y] = 'نعم'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.y ? 'ony' : ''); counts(); });
  ck.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { ans[b.dataset.n] = 'لا'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.n ? 'onn' : ''); counts(); });
  ck.querySelector('#jtog').onclick = () => { S.jopen = S.jopen ? 0 : 1; inspectV(v); };
  ck.querySelectorAll('[data-js]').forEach((b) => b.onclick = async () => {
    const id = b.dataset.js, val = b.dataset.v;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ state: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    row.state = val; row.checked_on = today();
    const jr = ck.querySelector(`[data-jr="${id}"]`);
    jr.querySelectorAll('[data-js]').forEach((bb) => { bb.className = bb.dataset.v === val ? (isOk(val) ? 'ony' : 'onn') : ''; });
    counts();
  });
  ck.querySelectorAll('[data-je]').forEach((inp) => inp.onchange = async () => {
    const id = inp.dataset.je, val = inp.value || null;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ expiry: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر حفظ الصلاحية: ' + error.message);
    row.expiry = val; row.checked_on = today(); toast('تم حفظ تاريخ الصلاحية');
  });
  ck.querySelector('#sub').onclick = async () => {
    const sh = shorts(); const c = inspCalc(ans, sh);
    const btn = ck.querySelector('#sub'); btn.disabled = true;
    const itemsAns = {};
    INSP7.forEach((i) => { itemsAns[i.id] = i.jard ? (sh ? 'لا' : 'نعم') : (ans[i.id] || 'نعم'); });
    const snap = S.vi.map((q) => ({ name: itemName(q), state: q.state, qty: q.qty, expiry: q.expiry }));
    const notes = (ck.querySelector('#nt').value || '').trim();
    const { data: ins, error } = await sb.from('inspections').insert({ vehicle_id: x.id, kind: 'handover', inspector: S.me.id, items: itemsAns, result: c.status, notes: notes + (sh ? (notes ? ' | ' : '') + 'نواقص: ' + sh + ' صنف' : ''), jard: snap }).select().single();
    if (error) { btn.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
    if (ph.length) { btn.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('inspection', ins.id, ph); toast(n ? `تم حفظ الفحص ورفع ${n} صورة` : 'تم حفظ الفحص، لكن الصور لم ترفع'); } else toast('تم حفظ الفحص');
    S.ans = {}; S.ivSel = ''; S.jopen = 0; await loadAll(); S.page = 'vehicles'; render();
  };
}

const emptyCard = (t, sub, act) => `<div class="ams-card empty-card"><div class="eic">🔍</div><b>${t}</b><p class="muted">${sub}</p>${act || ''}</div>`;
function editStaff(p, after) {
 const pv = privOf(p.id); const canRole = ['gm', 'ceo'].includes(S.me.role);
 const m = modal(`<h3>تعديل بيانات ${esc(p.full_name || p.username)}</h3><div class="ams-form2">
  <label>الاسم<input id="ef" value="${esc(p.full_name || '')}"></label>
  <label>رقم الهاتف<input id="ep" value="${esc(pv.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></label>
  <label>الرقم القومي<input id="ei" value="${esc(pv.national_id || '')}" inputmode="numeric" placeholder="14 رقم"></label>
  ${canRole ? `<label>الوظيفة<select id="er">${['nurse', 'doctor', 'driver'].map((r) => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label>` : ''}
  <label>البريمة<select id="es"><option value="">بدون بريمة</option>${S.sites.map((x) => `<option value="${x.id}" ${p.site_id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
 </div><p class="muted">رقم الهاتف والرقم القومي بيشوفهم المدير العام ومدير عام الشركة ومدير قسم الموظف بس.</p>
 <div class="ams-row" style="margin-top:12px"><button class="ams-btn" id="eok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#eok').onclick = async () => {
  const name = m.querySelector('#ef').value.trim(); if (!name) return toast('اكتب الاسم');
  const b = m.querySelector('#eok'); b.disabled = true;
  const up = { full_name: name, site_id: m.querySelector('#es').value || null }; if (canRole) up.role = m.querySelector('#er').value;
  const { error } = await sb.from('profiles').update(up).eq('id', p.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  const { error: e2 } = await sb.from('staff_private').upsert({ profile_id: p.id, phone: m.querySelector('#ep').value.trim() || null, national_id: m.querySelector('#ei').value.trim() || null, updated_at: new Date().toISOString() });
  if (e2) { b.disabled = false; return toast('تعذر حفظ الهاتف والرقم القومي: ' + e2.message); }
  m.remove(); toast('تم الحفظ'); await loadAll(); after();
 };
}
const staffLine = (p) => `<p class="muted">📞 ${esc(privOf(p.id).phone || 'غير مسجل')} · 🆔 ${esc(privOf(p.id).national_id || 'غير مسجل')}</p>`;

function teamV(v) {
 const all = S.staff || [];
 const isMgr = (p) => ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(p.role);
 const cur = S.teamTab || 'all', q = S.teamQ || '';
 const cnt = (r) => all.filter((p) => p.role === r).length;
 const canEdit = ['gm', 'ceo'].includes(S.me.role);
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = all.filter((p) => {
  if (cur === 'mgr') { if (!isMgr(p)) return false; } else if (cur !== 'all' && p.role !== cur) return false;
  return !q || hitQ(q, ...hay(p));
 }).sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || ''), 'ar'));
 const tabs = [['all', 'الكل'], ['doctor', 'الأطباء'], ['nurse', 'التمريض'], ['driver', 'السائقين'], ['mgr', 'الإدارة']];
 v.innerHTML = `<h2 class="ams-h">الموظفون (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">👨‍⚕️ الأطباء <b>${cnt('doctor')}</b></div>
  <div class="team-chip">💉 التمريض <b>${cnt('nurse')}</b></div>
  <div class="team-chip">🚑 السائقون <b>${cnt('driver')}</b></div>
  <div class="team-chip">🗂️ الإدارة <b>${all.filter(isMgr).length}</b></div>
 </div>
 <div class="team-tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${cur === k ? 'on' : ''}">${t}</button>`).join('')}</div>
 <div class="ams-filters" style="grid-template-columns:1fr"><input id="tq" placeholder="بحث بالاسم أو الرقم الوظيفي أو الهاتف أو الرقم القومي" value="${esc(S.teamQ || '')}"><span id="tbusy" class="muted" style="font-size:12px"></span></div>
 ${canEdit ? `<div class="ams-card"><h3>إضافة مستخدم جديد</h3><div class="ams-form2">
   <label>الوظيفة<select id="nr"><option value="doctor">طبيب</option><option value="nurse">ممرض</option><option value="driver">سائق</option></select></label>
   <label>الاسم<input id="nn" placeholder="اسم الموظف"></label>
   <label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label>
   <label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label>
   <label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label>
   <label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
   <button class="ams-btn" id="na">إنشاء الحساب</button></div>
   <p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور يظهران مرة واحدة بعد الإنشاء، سلمهما للموظف.</p></div>
   <div class="ams-card"><h3>استيراد الموظفين من ملف</h3><p class="muted">ارفع ملف Excel أو CSV فيه الأسماء والوظائف (وكمان الهاتف والرقم القومي والبريمة لو موجودين). هتشوف مراجعة لكل صف قبل إنشاء أي حساب، والصفوف اللي فيها مشكلة مش هتتنشئ. والبريمة اللي مش موجودة بتتعمل تلقائي.</p><div class="ams-form2"><label>الملف<input type="file" id="impfile" accept=".xlsx,.xls,.csv"></label><button class="ams-btn" id="impgo">مراجعة الملف</button></div><p class="muted">بعد الإنشاء هينزل ملف فيه الرقم الوظيفي وكلمة المرور لكل واحد، وكلمات المرور مش هتظهر على الشاشة.</p></div>` : ''}
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name || p.username)}</b><span class="ams-badge ams-pend">${ROLE[p.role] || p.role}</span></div>
   <p class="muted">الرقم الوظيفي (للدخول): <span class="ams-code">${esc(p.username || '')}</span></p>
   ${staffLine(p)}
   <p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}${crewOf(p) ? ' · 🚑 ' + esc(crewOf(p)) : ''}</p>
   ${canEdit && !isMgr(p) ? `<div class="ams-row" style="margin-top:6px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:170px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select data-pr="${p.id}" style="max-width:130px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="nurse" ${p.role === 'nurse' ? 'selected' : ''}>ممرض</option><option value="doctor" ${p.role === 'doctor' ? 'selected' : ''}>طبيب</option><option value="driver" ${p.role === 'driver' ? 'selected' : ''}>سائق</option></select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">كلمة مرور جديدة</button><button class="ams-btn sm ghost" data-arch="staff" data-id="${p.id}">🗄️ إيقاف</button></div>` : ''}
 </div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم وظيفي أو رقم هاتف.', '<button class="ams-btn sm ghost" id="tclear">مسح البحث</button>') : emptyCard('مفيش حد في القسم ده', 'اختار قسم تاني من فوق، أو ضيف موظف جديد من الخانة اللي فوق.'))}</div>`;
 v.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.teamTab = b.dataset.t; teamV(v); });
 const tgo = debounce((val, pos) => { S.teamQ = val; teamV(v); const n = $('#tq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#tq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#tbusy'); if (b) b.textContent = 'بيدور...'; tgo(val, pos); };
 if ($('#tclear')) $('#tclear').onclick = () => { S.teamQ = ''; teamV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم تحديث البريمة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-pr]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ role: s.value }).eq('id', s.dataset.pr); if (error) return toast('تعذر تغيير الوظيفة: ' + error.message); toast('تم تغيير الوظيفة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(all.find((x) => x.id === b.dataset.ed), () => teamV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم إنشاء الحساب</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمهما للموظف الآن.</p><button class="ams-btn" data-close="1">تم</button>`);
 if ($('#impgo')) $('#impgo').onclick = async () => { const f = $('#impfile').files[0]; if (!f) return toast('اختار ملف الأول'); $('#impgo').disabled = true; try { await openImport({ file: f, sites: S.sites, staff: S.staff, modal, toast, onDone: async () => { await loadAll(); teamV(v); } }); } catch (e) { toast('تعذر قراءة الملف: ' + e.message); } finally { const b = $('#impgo'); if (b) b.disabled = false; } };
 if ($('#na')) $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { show(await call({ action: 'create', role: $('#nr').value, full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() })); await loadAll(); teamV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

function staffV(v) {
 const roles = MANAGES[S.me.role]; const f = S.siteSel; const mine = S.staff.filter((p) => roles.includes(p.role));
 const q = (S.staffQ || '').toLowerCase();
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = mine.filter((p) => (!f || p.site_id === f) && (!q || hitQ(q, ...hay(p))));
 v.innerHTML = `<h2 class="ams-h">الفريق (${mine.length})</h2><div class="ams-card"><h3>إضافة فرد جديد</h3><div class="ams-form2">${roles.length > 1 ? `<label>الوظيفة<select id="nr">${roles.map((r) => `<option value="${r}">${ROLE[r]}</option>`).join('')}</select></label>` : ''}<label>الاسم<input id="nn" placeholder="اسم الفرد"></label><label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label><label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label><label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label><label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><button class="ams-btn" id="na">إنشاء حساب</button></div><p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور تظهران مرة واحدة بعد الإنشاء، سلمهما للفرد.</p></div>
 <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="fl"><option value="">كل البريمات</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><input id="sq" placeholder="بحث بالاسم أو الهاتف أو الرقم القومي" value="${esc(S.staffQ || '')}"></div>
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name)} <span class="ams-code">${esc(p.username)}</span></b><span class="muted">${ROLE[p.role]}</span></div>${staffLine(p)}<p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}</p><div class="ams-row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:200px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">إعادة تعيين كلمة المرور</button></div></div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم هاتف أو رقم قومي.', '<button class="ams-btn sm ghost" id="sclear">مسح البحث</button>') : emptyCard('مفيش أفراد لسه', 'ضيف أول فرد من الخانة اللي فوق، واختار له بريمة.'))}</div>`;
 $('#fl').onchange = (e) => { S.siteSel = e.target.value; staffV(v); };
 const sgo = debounce((val, pos) => { S.staffQ = val; staffV(v); const n = $('#sq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#sq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#sbusy'); if (b) b.textContent = 'بيدور...'; sgo(val, pos); };
 if ($('#sclear')) $('#sclear').onclick = () => { S.staffQ = ''; staffV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم نقل الفرد'); await loadAll(); staffV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(mine.find((x) => x.id === b.dataset.ed), () => staffV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم بنجاح</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمها للفرد الآن. لن تظهر مرة أخرى.</p><button class="ams-btn" data-close="1">تم</button>`);
 $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { const j = await call({ action: 'create', role: $('#nr') ? $('#nr').value : roles[0], full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() }); show(j); await loadAll(); staffV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

const vName = (id) => (S.vehicles.find((x) => x.id === id) || {}).name || '';
const TA = 'width:100%;font:inherit;padding:10px;border:1px solid #c8d5ea;border-radius:10px;margin-top:6px;box-sizing:border-box';
const caseField = (k, x) => `<p class="muted" style="margin:4px 0"><b>${k}:</b> ${esc(x)}</p>`;
function caseDetailHTML(c) {
 const f = [caseField('اسم الحالة', c.case_name)];
 if (c.national_id) f.push(caseField('الرقم القومي', c.national_id));
 if (c.phone) f.push(caseField('رقم الجوال', c.phone));
 if (c.age) f.push(caseField('السن', c.age));
 if (c.sex) f.push(caseField('النوع', c.sex === 'male' ? 'ذكر' : c.sex === 'female' ? 'أنثى' : c.sex));
 if (c.description) f.push(caseField('وصف الحالة', c.description));
 if (c.diagnosis) f.push(caseField('التشخيص', c.diagnosis));
 if (c.meds) f.push(caseField('الأدوية المصروفة', c.meds));
 if (c.final_report) f.push(caseField('التقرير النهائي', c.final_report));
 f.push(caseField('التاريخ', new Date(c.created_at).toLocaleString('ar-EG')));
 f.push(caseField('البريمة', siteName(c.site_id)));
 if (c.vehicle_id) f.push(caseField('السيارة', vName(c.vehicle_id)));
 return f.join('');
}
const unreadCases = () => (S.cases || []).filter((c) => !(S.reads || new Set()).has(c.id));
async function markCaseRead(id) {
 if (!id) return;
 S.reads = S.reads || new Set();
 if (S.reads.has(id)) return;
 S.reads.add(id);
 const { error } = await sb.from('case_reads').insert({ profile_id: S.me.id, case_id: id });
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعار: ' + error.message);
}
async function markAllCasesRead() {
 const list = unreadCases();
 if (!list.length) return;
 S.reads = S.reads || new Set();
 list.forEach((c) => S.reads.add(c.id));
 const { error } = await sb.from('case_reads').insert(list.map((c) => ({ profile_id: S.me.id, case_id: c.id })));
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعارات: ' + error.message);
}

const VAPID_PUB = 'BGFtSUtI_oFKU7Rq70XnUxupf9ZHQRgaEQpsvSFSjrTxdAG6jm-48M0hcwTwhgwLCMgv6obeoPptMxMUxim0074';
const pushSupported = () => ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const b64ToU8 = (s) => { const pad = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
async function pushReg() { try { return await navigator.serviceWorker.ready; } catch (e) { return null; } }
async function pushState() {
 if (!pushSupported()) return 'unsupported';
 if (Notification.permission === 'denied') return 'denied';
 const reg = await pushReg(); if (!reg) return 'unsupported';
 const sub = await reg.pushManager.getSubscription();
 return (Notification.permission === 'granted' && sub) ? 'on' : 'off';
}
async function enablePush() {
 if (!pushSupported()) return toast('المتصفح ده مش بيدعم الإشعارات');
 const perm = await Notification.requestPermission();
 if (perm !== 'granted') return toast('لازم تسمح بالإشعارات من إعدادات المتصفح');
 const reg = await pushReg(); if (!reg) return toast('الإشعارات مش متاحة دلوقتي');
 let sub = await reg.pushManager.getSubscription();
 if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUB) });
 const j = sub.toJSON();
 const { error } = await sb.from('push_subscriptions').upsert({ profile_id: S.me.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: (navigator.userAgent || '').slice(0, 200) }, { onConflict: 'endpoint' });
 if (error) return toast('تعذر تفعيل الإشعارات: ' + error.message);
 S.pushSt = 'on'; toast('تم تفعيل الإشعارات على الجهاز ده'); render();
}
async function disablePush() {
 const reg = await pushReg(); if (!reg) return;
 const sub = await reg.pushManager.getSubscription();
 if (sub) { const ep = sub.endpoint; await sb.from('push_subscriptions').delete().eq('endpoint', ep); await sub.unsubscribe(); }
 S.pushSt = 'off'; toast('تم إيقاف الإشعارات على الجهاز ده'); render();
}
function pushCard() {
 const st = S.pushSt || 'off';
 if (st === 'on') return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات مفعّلة</h3><button class="ams-btn sm ghost" id="pushoff">إيقاف</button></div><p class="muted">هيوصلك إشعار على الجهاز ده أول ما تتحفظ حالة جديدة.</p></div>`;
 if (st === 'unsupported') return `<div class="ams-card push-card"><h3>🔔 الإشعارات</h3><p class="muted">المتصفح ده مش بيدعم الإشعارات. افتح التطبيق من كروم أو سفاري على الموبايل.</p></div>`;
 if (st === 'denied') return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات</h3><button class="ams-btn sm" id="pushon">تفعيل الإشعارات</button></div><p class="muted">لو الإشعارات مش بتوصل: افتح إعدادات الموقع في المتصفح واسمح بالإشعارات، وبعدها اضغط «تفعيل الإشعارات».</p></div>`;
 if (isIOS() && !isStandalone()) return `<div class="ams-card push-card"><h3>🔔 الإشعارات على الآيفون</h3><p class="muted">لازم تضيف التطبيق للشاشة الرئيسية الأول: من سفاري اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من الأيقونة الجديدة واضغط «تفعيل الإشعارات».</p></div>`;
 return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات</h3><button class="ams-btn sm" id="pushon">تفعيل الإشعارات</button></div><p class="muted">فعّل الإشعارات عشان يوصلك تنبيه بصوت على الموبايل أول ما تتحفظ حالة جديدة، حتى لو التطبيق مقفول. الإشعار مافيهوش بيانات مريض.</p></div>`;
}
function bindPush(v) {
 const on = v.querySelector('#pushon'); if (on) on.onclick = () => { on.disabled = true; enablePush().finally(() => { on.disabled = false; }); };
 const off = v.querySelector('#pushoff'); if (off) off.onclick = () => { off.disabled = true; disablePush().finally(() => { off.disabled = false; }); };
}
async function notifyCase(id) { try { await sb.functions.invoke('send-push', { body: { case_id: id } }); } catch (e) { } }
function notifCard() {
 const list = unreadCases();
 if (!list.length) return '';
 const rows = list.slice(0, 8).map((c) => `<div class="notif-row"><div class="notif-main"><b>حالة جديدة #${esc(c.case_no)}</b><span class="muted">📍 ${esc(siteName(c.site_id || (S.vehicles.find((v) => v.id === c.vehicle_id) || {}).site_id))}${c.vehicle_id ? ' · 🚑 ' + esc(vName(c.vehicle_id)) : ''}</span><small class="muted">${fmt(c.created_at)}${c.created_by ? ' · سجّلها ' + esc(staffName(c.created_by) || 'موظف') : ''}</small></div><button class="ams-btn sm" data-nc="${c.id}">عرض</button></div>`).join('');
 return `<div class="ams-card notif-card"><div class="ams-row"><h3>🔔 إشعارات <span class="notif-badge">${list.length}</span></h3><button class="ams-btn sm ghost" id="nreadall">تحديد الكل كمقروء</button></div><p class="muted">فيه ${list.length} حالة جديدة محتاجة مراجعتك. الإشعار مافيهوش بيانات مريض، افتح الحالة عشان تشوف التفاصيل.</p>${rows}${list.length > 8 ? `<p class="muted">وفيه ${list.length - 8} كمان في تبويب الحالات</p>` : ''}</div>`;
}
function bindNotif(v) {
 v.querySelectorAll('[data-nc]').forEach((b) => b.onclick = async () => { const c = (S.cases || []).find((x) => x.id === b.dataset.nc); if (!c) return; await markCaseRead(c.id); openCase(c); render(); });
 const all = v.querySelector('#nreadall');
 if (all) all.onclick = async () => { await markAllCasesRead(); toast('تم تحديد الإشعارات كمقروءة'); render(); };
}
function openCase(c) {
 markCaseRead(c.id);
 const canClose = c.status === 'open' && (['gm', 'ceo'].includes(S.me.role) || c.created_by === S.me.id);
 const m = modal(`<h3>حالة #${c.case_no}</h3><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span>${caseDetailHTML(c)}${canClose ? `<label>التقرير النهائي<textarea id="fr" rows="4" style="${TA}"></textarea></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="closec">إغلاق الحالة</button></div>` : ''}<div id="phg"></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
 photoGalleryInto(m.querySelector('#phg'), 'case', c.id);
 if (canClose) m.querySelector('#closec').onclick = async () => {
  const fr = m.querySelector('#fr').value.trim();
  if (!fr) return toast('اكتب التقرير النهائي');
  const b = m.querySelector('#closec'); b.disabled = true;
  const { error } = await sb.from('cases').update({ status: 'closed', final_report: fr, closed_at: new Date().toISOString() }).eq('id', c.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  m.remove(); toast('تم إغلاق الحالة'); await loadAll(); render();
 };
}
function newCase() {
 const mySite = S.me.site_id || '';
 const canPick = ['gm', 'ceo'].includes(S.me.role);
 const vehOf = (siteId) => S.vehicles.filter((x) => !siteId || x.site_id === siteId);
 const vopts = (siteId) => vehOf(siteId).map((x) => `<option value="${x.id}">${esc(x.name)}${x.plate ? ' - ' + esc(x.plate) : ''}</option>`).join('');
 const m = modal(`<h3>حالة جديدة</h3><div class="ams-form2">
  <label>اسم الحالة<input id="cn"></label>
  <label>الرقم القومي<input id="cid" inputmode="numeric"></label>
  <label>رقم الجوال<input id="cph" inputmode="tel"></label>
  <label>السن<input id="ca" type="number" min="0" max="130"></label>
  <label>النوع<select id="cs"><option value="">غير محدد</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
  ${canPick ? `<label>البريمة<select id="csite"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${mySite === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
  <label>السيارة<select id="cv"><option value="">بدون</option>${vopts(mySite)}</select></label>
 </div>
 <label>وصف الحالة<textarea id="cd" rows="3" style="${TA}"></textarea></label>
 <label>التشخيص أثناء النقل<textarea id="cdx" rows="2" style="${TA}"></textarea></label>
 <label>الأدوية المصروفة<textarea id="cm" rows="2" style="${TA}"></textarea></label>
 <p class="muted">الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة ومديري البريمة والمدير العام، ومش بيظهروا في التقارير.</p>
 ${photoPicker()}
 <div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="csave">حفظ الحالة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 if (canPick && m.querySelector('#csite')) m.querySelector('#csite').onchange = (e) => { const cv = m.querySelector('#cv'); cv.innerHTML = '<option value="">بدون</option>' + vopts(e.target.value); };
 const ph = []; photoBind(m, ph);
 m.querySelector('#csave').onclick = async () => {
  const name = m.querySelector('#cn').value.trim();
  if (!name) return toast('اكتب اسم الحالة');
  const age = m.querySelector('#ca').value, b = m.querySelector('#csave'); b.disabled = true;
  const site = canPick ? (m.querySelector('#csite') ? m.querySelector('#csite').value : mySite) : mySite;
  const row = { case_name: name, national_id: m.querySelector('#cid').value.trim() || null, phone: m.querySelector('#cph').value.trim() || null, age: age ? Number(age) : null, sex: m.querySelector('#cs').value || null, vehicle_id: m.querySelector('#cv').value || null, description: m.querySelector('#cd').value.trim() || null, diagnosis: m.querySelector('#cdx').value.trim() || null, meds: m.querySelector('#cm').value.trim() || null, site_id: site || null, created_by: S.me.id };
  const { data: ins, error } = await sb.from('cases').insert(row).select().single();
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  notifyCase(ins.id);
  if (ph.length) { b.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('case', ins.id, ph); toast(n ? `تم تسجيل الحالة ورفع ${n} صورة` : 'تم تسجيل الحالة، لكن الصور لم ترفع'); } else toast('تم تسجيل الحالة');
  m.remove(); await loadAll(); render();
 };
}

function casesV(v) {
 const q = S.caseQ || '', fl = S.caseFilter || 'all', all = S.cases || [];
 const list = all.filter((c) => (fl === 'all' || c.status === fl) && (!q || hitQ(q, c.case_name, c.national_id, c.phone, c.case_no)));
 const canAdd = ['nurse', 'doctor', 'gm', 'ceo'].includes(S.me.role);
 const open = all.filter((c) => c.status === 'open').length;
 const now = new Date(), ym = now.toISOString().slice(0, 7), ys = String(now.getFullYear());
 const monthN = all.filter((c) => String(c.created_at || '').slice(0, 7) === ym).length;
 const yearN = all.filter((c) => String(c.created_at || '').slice(0, 4) === ys).length;
 const years = Array.from(new Set(all.map((c) => String(c.created_at || '').slice(0, 4)).filter((x) => x.length === 4)));
 if (!years.includes(ys)) years.push(ys);
 const yr = String(S.caseYear || ys);
 const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const rows = months.map((mn, i) => {
  const mm = String(i + 1).padStart(2, '0'), inM = all.filter((c) => String(c.created_at || '').slice(0, 7) === yr + '-' + mm);
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${mn}</span><span><b>${inM.length}</b> حالة · ${inM.filter((c) => c.status === 'closed').length} مغلقة</span></div>`;
 }).join('');
 const yearTotal = all.filter((c) => String(c.created_at || '').slice(0, 4) === yr).length;
 v.innerHTML = `<h2 class="ams-h">الحالات (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">🩺 الإجمالي <b>${all.length}</b></div>
  <div class="team-chip">🔓 مفتوحة <b>${open}</b></div>
  <div class="team-chip">✅ مغلقة <b>${all.length - open}</b></div>
  <div class="team-chip">📅 هذا الشهر <b>${monthN}</b></div>
 </div>
 <div class="ams-filters" style="grid-template-columns:2fr 1fr auto"><input id="cq" placeholder="بحث بالاسم أو رقم الحالة أو الرقم القومي" value="${esc(S.caseQ || '')}"><span id="cbusy" class="muted" style="font-size:12px"></span><select id="cf"><option value="all" ${fl === 'all' ? 'selected' : ''}>كل الحالات</option><option value="open" ${fl === 'open' ? 'selected' : ''}>مفتوحة</option><option value="closed" ${fl === 'closed' ? 'selected' : ''}>مغلقة</option></select>${canAdd ? '<button class="ams-btn" id="cnew">+ حالة جديدة</button>' : '<span></span>'}</div>
 ${list.length ? list.map((c) => `<div class="ams-card"><div class="ams-row"><b>#${c.case_no} · ${esc(c.case_name)}</b><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span></div><p class="muted">${fmt(c.created_at)} · ${esc(siteName(c.site_id))}${c.vehicle_id ? ' · ' + esc(vName(c.vehicle_id)) : ''}${c.created_by ? ' · بواسطة ' + esc(staffName(c.created_by) || '—') : ''}</p><div class="ams-row" style="margin-top:8px"><button class="ams-btn sm" data-oc="${c.id}">عرض الحالة</button></div></div>`).join('') : '<div class="ams-card muted">لا توجد حالات مطابقة</div>'}
 ${repCard(yr, years, ys)}`;
 const cgo = debounce((val, pos) => { S.caseQ = val; casesV(v); const n = $('#cq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 if ($('#cq')) $('#cq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#cbusy'); if (b) b.textContent = 'بيدور...'; cgo(val, pos); };
 if ($('#cf')) $('#cf').onchange = (e) => { S.caseFilter = e.target.value; casesV(v); };
 if ($('#cy')) $('#cy').onchange = (e) => { S.caseYear = e.target.value; S.repMonth = 'all'; casesV(v); };
 if ($('#cm')) $('#cm').onchange = (e) => { S.repMonth = e.target.value; casesV(v); };
 if ($('#cnew')) $('#cnew').onclick = () => newCase();
 v.querySelectorAll('[data-oc]').forEach((b) => b.onclick = () => { const c = all.find((x) => x.id === b.dataset.oc); if (c) openCase(c); });
}

function repCard(yr, years, ys) {
 const mgr = ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(S.me.role);
 const all = S.cases || [], flt = S.faults || [], ins = S.insp || [], veh = S.vehicles || [], sites = S.sites || [];
 const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const sel = S.repMonth || 'all';
 const siteOf = (vid) => { const v = veh.find((x) => x.id === vid); return v ? v.site_id : null; };
 const cSite = (c) => c.site_id || siteOf(c.vehicle_id);
 const inP = (iso, p) => !!iso && String(iso).slice(0, p.length) === p;
 const cnt = (arr, get, p) => arr.filter((x) => inP(get(x), p)).length;
 const mrow = MON.map((mn, i) => {
  const p = yr + '-' + String(i + 1).padStart(2, '0'), on = sel === p;
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0;${on ? 'background:#eef4ff;border-radius:8px' : ''}"><span><b>${mn}</b></span><span style="font-size:12px">حالات <b>${cnt(all, (c) => c.created_at, p)}</b> · مغلقة <b>${cnt(all, (c) => c.closed_at, p)}</b>${mgr ? ` · أعطال <b>${cnt(flt, (f) => f.created_at, p)}</b> · إصلاح <b>${cnt(flt, (f) => f.resolved_at, p)}</b> · فحوصات <b>${cnt(ins, (i) => i.created_at, p)}</b>` : ''}</span></div>`;
 }).join('');
 const per = sel === 'all' ? yr : sel;
 const rowsSite = sites.map((s) => {
  const cs = all.filter((c) => cSite(c) === s.id && inP(c.created_at, per));
  const fs = flt.filter((f) => siteOf(f.vehicle_id) === s.id && inP(f.created_at, per));
  const is = ins.filter((i) => siteOf(i.vehicle_id) === s.id && inP(i.created_at, per));
  const vs = veh.filter((v) => v.site_id === s.id);
  return { n: s.name, cs: cs.length, cc: cs.filter((c) => c.status === 'closed').length, fs: fs.length, fr: fs.filter((f) => f.status === 'resolved').length, is: is.length, vr: vs.filter((v) => v.status === 'READY').length, vt: vs.length };
 });
 const tot = rowsSite.reduce((a, r) => ({ cs: a.cs + r.cs, cc: a.cc + r.cc, fs: a.fs + r.fs, fr: a.fr + r.fr, is: a.is + r.is, vr: a.vr + r.vr, vt: a.vt + r.vt }), { cs: 0, cc: 0, fs: 0, fr: 0, is: 0, vr: 0, vt: 0 });
 const line = (t, r, bold) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${bold ? '<b>' + t + '</b>' : t}</span><span style="font-size:12px">حالات <b>${r.cs}</b> (${r.cc} مغلقة) · أعطال <b>${r.fs}</b> (${r.fr} تم إصلاحها) · فحوصات <b>${r.is}</b> · جاهزية <b>${r.vt ? Math.round(r.vr / r.vt * 100) : 0}%</b></span></div>`;
 const perName = sel === 'all' ? 'سنة ' + yr : MON[Number(sel.slice(5, 7)) - 1] + ' ' + yr;
 return `<div class="ams-card"><h3>التقرير الشهري والسنوي</h3>
  <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="cy">${years.sort().reverse().map((y) => `<option value="${y}" ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select><select id="cm"><option value="all" ${sel === 'all' ? 'selected' : ''}>كل سنة ${yr}</option>${MON.map((mn, i) => { const p = yr + '-' + String(i + 1).padStart(2, '0'); return `<option value="${p}" ${sel === p ? 'selected' : ''}>${mn} ${yr}</option>`; }).join('')}</select></div>
  <div style="margin-top:10px">${mrow}</div>
  ${mgr ? `<h3 style="margin-top:14px">تفصيل ${perName} حسب البريمة</h3>${rowsSite.map((r) => line(esc(r.n), r)).join('')}${line('الإجمالي', tot, true)}
   <p class="muted" style="margin-top:8px">من غير أي بيانات مرضى: أسماء وأرقام المرضى مش بتظهر في التقرير خالص.</p>
   <p class="muted" style="margin-top:4px">الجاهزية محسوبة على حالة السيارات دلوقتي، مش على آخر يوم في الفترة.</p>` : ''}
  <p class="muted" style="margin-top:8px">إجمالي ${yr}: <b>${cnt(all, (c) => c.created_at, yr)}</b> حالة · إجمالي ${ys}: <b>${cnt(all, (c) => c.created_at, ys)}</b> حالة</p></div>`;
}

function crewV(v) {
 const veh = S.vehicles, f = S.crewRig || '';
 const list = veh.filter((x) => !f || (f === 'none' ? !x.site_id : x.site_id === f));
 const miss = veh.filter((x) => !crewFull(x)).length;
 const rigSum = [...S.sites.map((s2) => ({ id: s2.id, name: s2.name })), { id: '', name: 'بدون بريمة' }].map((rg) => {
  const vs2 = veh.filter((x) => (rg.id ? x.site_id === rg.id : !x.site_id));
  if (!vs2.length) return '';
  const names = (k) => [...new Set(vs2.map((x) => staffName(x[k + '_id'])).filter(Boolean))].join('، ') || '—';
  return '<div style="border-top:1px solid #eef3fa;padding:6px 0"><b>' + esc(rg.name) + '</b> <span class="muted">(' + vs2.length + ' سيارة)</span><p class="muted">💉 ' + esc(names('nurse')) + '<br>👨‍⚕️ ' + esc(names('doctor')) + '<br>🚑 ' + esc(names('driver')) + '</p></div>';
 }).join('');
 const state = (x) => crewFull(x) ? '✅ الطاقم كامل' : '⚠️ ناقص: ' + CREW_KEYS.filter((k) => !x[k + '_id']).map((k) => CREW_AR[k]).join(' · ');
 v.innerHTML = `<h2 class="ams-h">طواقم السيارات (${veh.length})</h2>
 <div class="ams-filters" style="grid-template-columns:1fr"><select id="cr"><option value="">كل البريمات</option><option value="none" ${f === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
 <div class="ams-card"><h3>كيف تحدد الطاقم</h3><p class="muted">لكل سيارة اختار الممرض والطبيب والسائق من القوائم. الحفظ بيحصل لوحده أول ما تختار، مفيش زرار حفظ. الأسماء اللي على نفس بريمة السيارة بتظهر الأول.</p><p class="${miss ? 'crew-warn' : 'crew-ok'}">${miss ? `⚠️ ${miss} سيارة طاقمها لسه ناقص` : '✅ كل السيارات طاقمها مكتمل'}</p></div>
 <div class="ams-card"><h3>الطاقم على كل بريمة</h3>${rigSum || '<p class="muted">لا بيانات</p>'}</div>
 <div class="crew-list">${list.map((x) => `<div class="ams-card crew-card"><div class="ams-row"><b>${esc(x.name)}</b><span class="muted">${esc(siteName(x.site_id))}</span></div><div class="ams-form2" style="margin-top:10px">${crewSel('nurse', x.nurse_id, 'n_' + x.id, x.site_id)}${crewSel('doctor', x.doctor_id, 'd_' + x.id, x.site_id)}${crewSel('driver', x.driver_id, 'r_' + x.id, x.site_id)}</div><p class="crew-state" data-st="${x.id}">${state(x)}</p></div>`).join('') || '<div class="ams-card muted">لا سيارات في هذا البريمة</div>'}</div>`;
 $('#cr').onchange = (e) => { S.crewRig = e.target.value; crewV(v); };
 const save = async (x, patch) => {
  const { error } = await sb.from('vehicles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', x.id);
  if (error) return toast('تعذر الحفظ: ' + error.message);
  Object.assign(x, patch);
  const st = v.querySelector(`[data-st="${x.id}"]`); if (st) st.textContent = state(x);
  toast('تم الحفظ');
 };
 list.forEach((x) => { [['nurse', 'n_'], ['doctor', 'd_'], ['driver', 'r_']].forEach(([k, pre]) => { const el = v.querySelector('#' + pre + x.id); if (el) el.onchange = () => save(x, { [k + '_id']: el.value || null }); }); });
}

function guideV(v) {
 const r = S.me.role, mgr = ['gm', 'ceo'].includes(r);
 const card = (ic, t, who, steps, go, label) => `<div class="ams-card guide-card"><div class="ghead"><span class="gic">${ic}</span><div><b>${t}</b><small>${who}</small></div></div><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol>${go ? `<button class="ams-btn sm ghost" data-go="${go}">${label || 'افتح الشاشة'}</button>` : ''}</div>`;
 const c = [];
 c.push(card('🚑', 'تسجيل رقم لوحة السيارة', 'المدير العام ومدير عام الشركة ومدير الصيانة والحركة', ['افتح تبويب «السيارات»', 'اضغط على السيارة المطلوبة', 'اكتب رقم اللوحة في خانة «رقم اللوحة»، واختار البريمة، واكتب الموديل لو حبيت', 'اضغط «حفظ»'], 'vehicles', 'افتح السيارات'));
 if (mgr) c.push(card('🧑‍🤝‍🧑', 'تحديد طاقم السيارة', 'المدير العام ومدير عام الشركة', ['افتح تبويب «الطواقم»', 'اختار البريمة من فوق لو عايز تقلل القائمة', 'لكل سيارة اختار الممرض والطبيب والسائق من الثلاث قوائم', 'الحفظ تلقائي، والسطر تحت بيقول لك الطاقم كامل ولا ناقص'], 'crew', 'افتح الطواقم'));
 c.push(card('👤', 'إضافة موظف (طبيب / ممرض / سائق)', mgr ? 'المدير العام ومدير عام الشركة، وكل مدير يضيف فريقه' : 'مدير التمريض والأطباء والحركة', ['افتح تبويب «الموظفون» (أو «الفريق» لو انت مدير قسم)', 'من «إضافة مستخدم جديد» اختار الوظيفة واكتب الاسم', 'اكتب الرقم الوظيفي (أرقام إنجليزية، وهو اللي الموظف بيدخل بيه)', 'اختار البريمة بتاعه واضغط «إنشاء الحساب»', 'كلمة المرور تظهر مرة واحدة بس، سلّمها للموظف على طول'], mgr ? 'team' : 'staff', mgr ? 'افتح الموظفون' : 'افتح الفريق'));
 if (mgr) c.push(card('📍', 'إضافة بريمة (موقع)', 'المدير العام ومدير عام الشركة', ['افتح تبويب «البريمات»', 'اكتب اسم البريمة واضغط «إضافة بريمة»', 'لتغيير اسم بريمة موجود اضغط «تعديل الاسم»'], 'sites', 'افتح البريمات'));
 if (['nurse', 'doctor', 'gm', 'ceo'].includes(r)) c.push(card('🩺', 'تسجيل حالة مريض', 'الممرض والطبيب والمدير العام ومدير عام الشركة', ['افتح تبويب «الحالات»', 'اضغط «+ حالة جديدة»', 'اكتب اسم الحالة والرقم القومي ورقم الجوال والسن', 'اختار السيارة (والبريمة لو انت مدير عام)', 'اكتب وصف الحالة والتشخيص والأدوية', 'اضغط «حفظ الحالة»'], 'cases', 'افتح الحالات'));
 c.push(card('🔒', 'مين يشوف بيانات الحالة', 'معلومة للكل', ['الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة، ومديري التمريض والأطباء بتاعين نفس البريمة، والمدير العام ومدير عام الشركة', 'مش بيظهروا خالص في التقرير الشهري أو السنوي', 'إغلاق الحالة بيكتب التقرير النهائي ومحدش غير اللي أنشأها أو المدير العام يقدر يغلقها'], null, null));
 c.push(card('🛠️', 'تسجيل عطل', 'كل الفريق', ['افتح تبويب «السيارات» واختار السيارة', 'اضغط «⚠️ تسجيل عطل»', 'اكتب وصف العطل واختار الخطورة', 'مدير الصيانة بيشوف الأعطال من تبويب «الأعطال» ويقفلها بعد الإصلاح'], 'vehicles', 'افتح السيارات'));
 if (KIND[r] || r === 'gm') c.push(card('✅', 'عمل فحص للسيارة', 'الممرض والطبيب ومدير الصيانة والحركة', ['افتح تبويب «الفحص»', 'اختار السيارة ونوع الفحص', 'جاوب على البنود واضغط حفظ', 'النظام بيحسب حالة السيارة لوحده من نتيجة الفحص'], 'inspect', 'افتح الفحص'));
 c.push(card('📱', 'على الموبايل', 'الكل', ['نزّل التطبيق من قائمة المتصفح «إضافة إلى الشاشة الرئيسية»', 'شريط التنقل تحت، ولو الشاشة صغيرة اسحب الشريط بالعرض تشوف باقي الصفحات', 'نفس الحساب ونفس البيانات على الكمبيوتر والموبايل'], null, null));
 v.innerHTML = `<h2 class="ams-h">دليل الاستخدام</h2><div class="ams-card"><h3>ابدأ من هنا</h3><p class="muted">كل خطوة في التطبيق مشروحة تحت بالترتيب. اضغط الزرار اللي تحت أي خطوة يوديك على الشاشة نفسها.</p></div><div class="guide-grid">${c.join('')}</div>`;
 v.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { S.page = b.dataset.go; S.vid = null; render(); });
}

async function bkApi(body) {
 const { data } = await sb.auth.getSession();
 const tok = (data && data.session && data.session.access_token) || KEY;
 const r = await fetch(URL_ + '/functions/v1/backup', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + tok }, body: JSON.stringify(body || {}) });
 return await r.json();
}
function bkAgo(day) {
 const n = Math.floor((Date.now() - new Date(day + 'T00:00:00Z').getTime()) / 86400000);
 return n <= 0 ? 'النهاردة' : n === 1 ? 'منذ يوم' : 'منذ ' + n + ' يوم';
}
async function bkLast(el) {
 try {
  const d = await bkApi({ action: 'list' });
  const f = (d.files || [])[0];
  el.textContent = f ? 'آخر نسخة احتياطية: ' + bkAgo(f.day) + ' (' + f.day + ')' : 'آخر نسخة احتياطية: مفيش نسخة محفوظة لسه';
 } catch (e) { el.textContent = 'آخر نسخة احتياطية: تعذر قراءة السجل'; }
}
function bkTime(p) {
 const ms = Number(String(p).split('-').pop().replace('.json', ''));
 if (!ms) return '';
 return new Date(ms).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}
async function bkRender() {
 const box = $('#bklist'); if (!box) return;
 try {
  const d = await bkApi({ action: 'list' });
  if (d.error) throw new Error(d.error);
  const f = d.files || [];
  if (!f.length) { box.innerHTML = '<p class="muted">مفيش نسخ محفوظة لسه.</p>'; return; }
  box.innerHTML = f.map((x, i) => `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid #eef2f7"><div><b>${esc(x.day)}</b> <span class="muted" style="font-size:12px">${bkTime(x.path)}</span><div class="muted" style="font-size:12px">${x.size ? Math.round(x.size / 1024) + ' كيلوبايت' : ''}</div></div><button class="ams-btn" data-sign="${i}" style="padding:6px 10px">رابط تحميل</button></div>`).join('');
  box.querySelectorAll('[data-sign]').forEach((b) => b.onclick = async () => {
   const t0 = b.textContent; b.disabled = true; b.textContent = 'بيجهز...';
   try {
    const s = await bkApi({ action: 'sign', path: f[Number(b.dataset.sign)].path });
    if (s.error) throw new Error(s.error);
    const a = document.createElement('a'); a.className = 'ams-btn'; a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'تحميل (١٠ دقايق)';
    b.replaceWith(a);
   } catch (e) { b.disabled = false; b.textContent = t0; toast('تعذر الرابط: ' + e.message); }
  });
 } catch (e) { box.innerHTML = '<p class="muted">تعذر تحميل القائمة: ' + esc(e.message) + '</p>'; }
}
function bkV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">النسخ الاحتياطية</h2>
 <div class="ams-card"><h3>نسخة أسبوعية تلقائية</h3><p class="muted">النظام بيعمل نسخة كاملة كل يوم سبت الساعة ٢:١٥ صباحًا، ويحفظ آخر ٨ أسابيع، والأقدم بيتشال لوحده.</p><p class="muted" style="color:#b45309">⚠️ الملف فيه بيانات مرضى. رابط التحميل بيقفل بعد ١٠ دقايق، ومتشاركوش مع حد.</p><button class="ams-btn" id="bknew">اعمل نسخة دلوقتي</button> <span id="bkmsg" class="muted" style="font-size:13px"></span></div>
 <div class="ams-card"><h3>النسخ المحفوظة</h3><div id="bklist"><p class="muted">بيتحمّل...</p></div></div>`;
 const msg = $('#bkmsg');
 $('#bknew').onclick = async (e) => {
  const b = e.target; b.disabled = true; msg.textContent = 'بينفذ النسخة...';
  try { const d = await bkApi({ action: 'dump' }); if (d.error) throw new Error(d.error); msg.textContent = 'تمت (' + (d.rows || 0) + ' سجل)'; await bkRender(); }
  catch (er) { msg.textContent = 'تعذر: ' + er.message; }
  finally { b.disabled = false; }
 };
 bkRender();
}

const ARCH_KIND = { vehicle: 'vehicles', staff: 'profiles', item: 'catalog_items', site: 'sites' };
const ARCH_NAME = { vehicle: 'السيارة', staff: 'الموظف', item: 'الصنف', site: 'البريمة' };
const ARCH_LINKS = {
 vehicle: [['cases', 'vehicle_id'], ['faults', 'vehicle_id'], ['inspections', 'vehicle_id'], ['vehicle_items', 'vehicle_id'], ['vehicle_crew_log', 'vehicle_id']],
 staff: [['cases', 'created_by'], ['faults', 'reported_by'], ['inspections', 'inspector'], ['vehicle_crew_log', 'profile_id']],
 item: [['vehicle_items', 'catalog_id']],
 site: [['vehicles', 'site_id'], ['profiles', 'site_id'], ['cases', 'site_id']]
};
async function logAct(action, detail) {
 try { await sb.from('activity_log').insert({ actor: S.me.id, action, detail }); } catch (e) {}
}
async function archRec(kind, id) {
 if (!['gm', 'ceo'].includes(S.me.role)) return toast('الإيقاف للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const m = modal(`<h3>إيقاف ${ARCH_NAME[kind]}</h3><p class="muted">الحاجة الموقوفة بتختفي من كل القوايم والاختيارات، وبتفضل في قاعدة البيانات. تقدر ترجّعها من شاشة «الموقوفة».</p><label>السبب (مطلوب)<input id="arq" placeholder="مثال: تسجيل مكرر بالغلط"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn red" id="arok">إيقاف</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#arok').onclick = async () => {
  const r = m.querySelector('#arq').value.trim();
  if (!r) return toast('اكتب سبب الإيقاف');
  const { error } = await sb.from(t).update({ archived_at: new Date().toISOString(), archived_by: S.me.id, archive_reason: r }).eq('id', id);
  if (error) return toast('تعذر الإيقاف: ' + error.message);
  await logAct('archive_' + kind, ARCH_NAME[kind] + ' ' + id + ' — ' + r);
  m.remove(); toast('تم الإيقاف'); await loadAll(); render();
 };
}
async function restRec(kind, id) {
 const t = ARCH_KIND[kind]; if (!t) return;
 const { error } = await sb.from(t).update({ archived_at: null, archived_by: null, archive_reason: null }).eq('id', id);
 if (error) return toast('تعذر الاسترجاع: ' + error.message);
 await logAct('restore_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الاسترجاع'); await loadAll(); render();
}
async function delRec(kind, id) {
 if (S.me.role !== 'gm') return toast('الحذف النهائي للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const busy = [];
 for (const [tbl, col] of (ARCH_LINKS[kind] || [])) {
  const { count } = await sb.from(tbl).select('id', { count: 'exact', head: true }).eq(col, id);
  if (count) busy.push(tbl);
 }
 if (busy.length) return toast('مينفعش يتحذف نهائي: في بيانات مربوطة بيه (' + busy.join(', ') + '). استخدم الإيقاف.');
 if (!confirm('حذف نهائي؟ مفيش رجوع بعد كده.')) return;
 const { error } = await sb.from(t).delete().eq('id', id);
 if (error) return toast('تعذر الحذف: ' + error.message);
 await logAct('delete_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الحذف'); await loadAll(); render();
}
async function archV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">الموقوفة</h2><p class="muted">كل حاجة موقوفة مع سبب الإيقاف ومين وقفه. الاسترجاع بيرجّعها زي ما كانت. الحذف النهائي للمدير العام وبس، ولو في أي بيانات مربوطة بالحاجة النظام بيرفض.</p><div id="archbox"><p class="muted">بيتحمّل...</p></div>`;
 const box = v.querySelector('#archbox');
 const defs = [['vehicles', 'vehicle', 'السيارات', 'name'], ['profiles', 'staff', 'الموظفون', 'full_name'], ['catalog_items', 'item', 'الأصناف', 'name'], ['sites', 'site', 'البريمات', 'name']];
 let html = '';
 for (const [tbl, kind, label, col] of defs) {
  const { data } = await sb.from(tbl).select('*').not('archived_at', 'is', null).order('archived_at', { ascending: false });
  const rows = data || [];
  html += `<div class="ams-card"><h3>${label} (${rows.length})</h3>${rows.length ? rows.map((r) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:8px 0;align-items:center"><div><b>${esc(r[col] || '')}</b><div class="muted" style="font-size:12px">${esc(r.archive_reason || 'بدون سبب')} · ${fmt(r.archived_at)}</div></div><div class="ams-row" style="gap:6px"><button class="ams-btn sm" data-rest="${kind}" data-id="${r.id}">استرجاع</button><button class="ams-btn sm ghost" data-del="${kind}" data-id="${r.id}">حذف نهائي</button></div></div>`).join('') : '<p class="muted">مفيش حاجة موقوفة</p>'}</div>`;
 }
 box.innerHTML = html;
 box.querySelectorAll('[data-rest]').forEach((b) => b.onclick = () => restRec(b.dataset.rest, b.dataset.id));
 box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => delRec(b.dataset.del, b.dataset.id));
}
document.addEventListener('click', (e) => {
 const b = e.target.closest ? e.target.closest('[data-arch]') : null;
 if (!b) return;
 e.preventDefault();
 archRec(b.dataset.arch, b.dataset.id);
});


if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
boot();
 S.sites = (s.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.vehicles = (v.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.faults = f.data || []; S.insp = i.data || [];
 { const sp = (a) => [(a || []).filter((x) => !x.archived_at), (a || []).filter((x) => x.archived_at)]; let q1 = sp(S.vehicles); S.vehicles = q1[0]; S.vehArch = q1[1]; q1 = sp(S.sites); S.sites = q1[0]; S.sitesArch = q1[1]; }
 { const c = await sb.from('catalog_items').select('*').order('ord'); S.cat = (c.data || []).filter((x) => !x.archived_at); S.catArch = (c.data || []).filter((x) => x.archived_at); const s2 = await sb.from('v_vehicle_inv').select('*'); S.invSum = {}; (s2.data || []).forEach((q) => { S.invSum[q.vehicle_id] = q; }); }
 if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(S.me.role)) { const c = await sb.from('cases').select('*').order('created_at', { ascending: false }).limit(1000); S.cases = c.data || []; const rd = await sb.from('case_reads').select('case_id'); S.reads = new Set((rd.data || []).map((r) => r.case_id)); } else { S.cases = []; S.reads = new Set(); }
 if (['gm', 'ceo'].includes(S.me.role)) { const p = await sb.from('profiles').select('*').order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 else if ((MANAGES[S.me.role] || []).length) { const p = await sb.from('profiles').select('*').in('role', MANAGES[S.me.role]).order('username'); S.staff = (p.data || []).filter((x) => !x.archived_at).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 if (['gm', 'ceo'].includes(S.me.role) || (MANAGES[S.me.role] || []).length) { const pv = await sb.from('staff_private').select('*'); S.priv = {}; (pv.data || []).forEach((r) => { S.priv[r.profile_id] = r; }); } else { S.priv = {}; }
}
async function boot() {
 if (!S.authHook) { S.authHook = 1; sb.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_OUT' && S.me) { S.me = null; S.page = 'dash'; S.vid = null; loginView('انتهت الجلسة. سجّل الدخول تاني عشان تكمل.'); } }); }
 const { data } = await sb.auth.getSession();
 if (!data.session) return loginView();
 const { data: p } = await sb.from('profiles').select('*').eq('id', data.session.user.id).single();
 if (!p) { await sb.auth.signOut(); return loginView('الحساب غير مرتبط بدور. تواصل مع المدير العام.'); }
 S.me = p; S.siteSel = p.site_id || ''; await loadAll(); render();
}
function loginView(err = '', keep = '') {
 $('#app').innerHTML = `<div class="ams-login"><div class="ams-lbox"><div class="ams-logo"><img src="logo.png" alt="Advance Medico"></div><h1>AMS</h1><p class="muted">نظام إدارة الإسعاف - Advance Medico</p>
 <form class="ams-form1" id="lf" autocomplete="off" novalidate><label>الرقم الوظيفي أو اسم المستخدم<input id="u" value="${esc(keep)}" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: 1001" required></label>
 <label>كلمة المرور<span class="pw-wrap"><input id="p" type="password" autocomplete="current-password" required><button type="button" class="pw-eye" id="eye" aria-label="إظهار كلمة المرور" title="إظهار كلمة المرور">👁</button></span></label>
 ${err ? `<div class="ams-err">${esc(err)}</div>` : ''}<button class="ams-btn" id="lb">دخول</button></form>
 <p class="muted ams-lnote">لو مش عندك رقم وظيفي أو نسيت كلمة المرور، كلّم مديرك.</p></div></div>`;
 const eye = $('#eye'), pw = $('#p');
 eye.onclick = () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; eye.textContent = show ? '🙈' : '👁'; eye.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); };
 $('#lf').onsubmit = async (e) => {
  e.preventDefault();
  const u = $('#u').value.trim().toLowerCase(), pass = pw.value;
  if (!u || !pass) return loginView('اكتب الرقم الوظيفي وكلمة المرور الأول.', u);
  const b = $('#lb'); b.disabled = true; b.textContent = 'جارٍ الدخول…';
  const { error } = await sb.auth.signInWithPassword({ email: u.includes('@') ? u : u + '@ams.local', password: pass });
  if (error) return loginView('الرقم الوظيفي أو كلمة المرور غير صحيحة. راجع الرقم وحاول تاني، ولو المشكلة مستمرة كلّم مديرك.', u);
  boot();
 };
}
function askLogout() {
 const m = modal(`<h3>تسجيل الخروج</h3><p class="muted">هتخرج من حسابك على الجهاز ده، ومحتاج تسجل الدخول تاني في المرة الجاية.</p><div class="ams-row" style="gap:8px;margin-top:6px"><button class="ams-btn red" id="okout">خروج</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#okout').onclick = async () => { m.remove(); S.me = null; S.page = 'dash'; S.vid = null; await sb.auth.signOut(); loginView('تم تسجيل الخروج. اتمسح الحساب من الجهاز ده.'); };
}
const NAV = () => { const r = S.me.role; const n = [['dash', '📊', 'الرئيسية'], ['vehicles', '🚑', 'السيارات']]; if (['gm', 'ceo'].includes(r)) n.push(['crew', '🧑‍🤝‍🧑', 'الطواقم']); n.push(['sites', '📍', 'البريمات']); if (KIND[r] || r === 'gm') n.push(['inspect', '✅', 'الفحص']); n.push(['faults', '🛠️', 'الأعطال']); n.push(['inv', '📦', 'العهدة']); if (r === 'gm') n.push(['cat', '📋', 'كتالوج الأصناف']); if (['gm', 'ceo'].includes(r)) n.push(['bk', '💾', 'النسخ الاحتياطية']); if (['gm', 'ceo'].includes(r)) n.push(['arch', '🗄️', 'الموقوفة']); if (MANAGES[r]) n.push(['staff', '👥', 'الفريق']); if (['gm', 'ceo'].includes(r)) n.push(['team', '👤', 'الموظفون']); if (['gm', 'ceo', 'doctors', 'nursing', 'nurse', 'doctor'].includes(r)) n.push(['cases', '🩺', 'الحالات']); n.push(['guide', '📖', 'الدليل']); return n; };
const NAV_PRIORITY = ['dash', 'vehicles', 'inspect', 'inv', 'cases', 'faults', 'sites', 'crew', 'staff', 'team', 'guide'];
function navPrimary(nav) { const keys = NAV_PRIORITY.filter((k) => nav.some(([x]) => x === k)); const pick = keys.slice(0, 4); return nav.filter(([k]) => pick.includes(k)).sort((a, b) => pick.indexOf(a[0]) - pick.indexOf(b[0])); }
function moreSheet(items) {
 const m = modal(`<h3>المزيد</h3><div class="ams-more">${items.map(([k, i, t]) => `<button class="ams-morebtn ${S.page === k ? 'on' : ''}" data-go2="${k}"><span>${i}</span>${t}</button>`).join('')}</div>`);
 m.querySelectorAll('[data-go2]').forEach((b) => b.onclick = () => { S.page = b.dataset.go2; S.vid = null; m.remove(); render(); });
}
function render() {
 const nav = NAV(); const m = S.me; const prim = navPrimary(nav); const rest = nav.filter(([k]) => !prim.some(([p]) => p === k));
 $('#app').innerHTML = `<div class="ams-app"><aside class="ams-side"><div class="ams-logo"><img src="logo.png"></div><div class="ams-sys">AMS<small>نظام إدارة الإسعاف</small></div><nav>${nav.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}">${i} ${t}${k === 'dash' && unreadCases().length ? ` <span class="notif-dot">${unreadCases().length}</span>` : ''}</button>`).join('')}</nav>
 <div class="ams-user"><b>${esc(m.full_name || m.username)}</b><small>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</small><button id="out">خروج</button></div></aside>
 <main class="ams-main"><div class="ams-top"><img class="ams-toplogo" src="logo.png"><div><h1>AMS</h1><p>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</p></div><button class="ams-out" id="out2">خروج</button></div><div id="view"></div></main>
 <nav class="ams-tabs">${prim.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}"><span>${i}</span>${t}</button>`).join('')}${rest.length ? `<button data-more="1" class="${rest.some(([k]) => k === S.page) ? 'on' : ''}"><span>⋯</span>المزيد</button>` : ''}</nav></div>`;
 document.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { S.page = b.dataset.p; S.vid = null; render(); });
 document.querySelectorAll('[data-more]').forEach((b) => b.onclick = () => moreSheet(rest));
 $('#out').onclick = askLogout; $('#out2').onclick = askLogout;
 const v = $('#view'); ({ dash, vehicles: vehiclesV, crew: crewV, sites: sitesV, faults: faultsV, inv: invV, cat: catV, inspect: inspectV, staff: staffV, team: teamV, cases: casesV, guide: guideV, bk: bkV, arch: archV }[S.page])(v);
 if (!S.pushChecked) { S.pushChecked = 1; pushState().then((st) => { if (S.pushSt !== st) { S.pushSt = st; render(); } }).catch(() => {}); }
}
function dash(v) {
 if (['gm', 'ceo'].includes(S.me.role)) return execDash(v);
 const c = {}; Object.keys(ST).forEach((k) => c[k] = S.vehicles.filter((x) => x.status === k).length);
 const open = S.faults.filter((f) => f.status !== 'resolved'); const unas = S.vehicles.filter((x) => !x.site_id).length;
 v.innerHTML = `<h2 class="ams-h">لوحة التحكم</h2>${notifCard()}${pushCard()}<div class="ams-kpis"><div class="kpi k-navy"><b>${S.vehicles.length}</b><span>إجمالي السيارات</span></div><div class="kpi k-green"><b>${c['READY']}</b><span>جاهزة</span></div><div class="kpi k-orange"><b>${c['PENDING'] + c['WARNING']}</b><span>قيد الاستكمال / تحذير</span></div><div class="kpi k-red"><b>${c['NOT READY'] + c['UNDER MAINTENANCE']}</b><span>غير جاهزة / صيانة</span></div></div>
 <div class="ams-grid2"><div class="ams-card"><h3>حالة الأسطول</h3><ul class="ams-legend">${Object.entries(ST).map(([k, [t]]) => `<li>${badge(k)}<b>${c[k]}</b></li>`).join('')}</ul></div>
 <div class="ams-card"><h3>أعطال مفتوحة (${open.length})</h3>${open.slice(0, 6).map((f) => `<p>🛠️ <b>${esc(S.vehicles.find((x) => x.id === f.vehicle_id)?.name)}</b> - ${esc(f.description)} <span class="muted">(${SEV[f.severity]})</span></p>`).join('') || '<p class="muted">لا توجد أعطال مفتوحة</p>'}</div></div>
 <div class="ams-card"><h3>البريمات</h3>${S.sites.map((s) => `<p>📍 ${esc(s.name)}: ${S.vehicles.filter((x) => x.site_id === s.id).length} سيارة</p>`).join('') || '<p class="muted">لم تضف بريمات بعد</p>'}<p class="muted">سيارات بدون بريمة: ${unas}</p></div>`;
 bindNotif(v);
 bindPush(v);
}
function daysSince(d) { return Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 86400000)); }
function execDash(v) {
 const veh = S.vehicles, c = {}; Object.keys(ST).forEach((k) => c[k] = veh.filter((x) => x.status === k).length);
 const total = veh.length, ready = c['READY'] || 0, down = (c['NOT READY'] || 0) + (c['UNDER MAINTENANCE'] || 0), soft = (c['PENDING'] || 0) + (c['WARNING'] || 0);
 const pct = total ? Math.round((ready / total) * 100) : 0;
 const openF = S.faults.filter((f) => f.status !== 'resolved'), majors = openF.filter((f) => f.severity === 'major').length;
 const staff = S.staff || [], cnt = (r) => staff.filter((p) => p.role === r).length;
 const unassigned = veh.filter((x) => !x.site_id).length, noPlate = veh.filter((x) => !x.plate).length;
 const lastInsp = {}; S.insp.forEach((i) => { const t = new Date(i.created_at).getTime(); if (!lastInsp[i.vehicle_id] || t > lastInsp[i.vehicle_id]) lastInsp[i.vehicle_id] = t; });
 const stale = veh.filter((x) => x.site_id && (!lastInsp[x.id] || Date.now() - lastInsp[x.id] > 30 * 86400000)).length;
 const rows = S.sites.map((s) => { const vs = veh.filter((x) => x.site_id === s.id), ids = new Set(vs.map((x) => x.id));
  return { s, n: vs.length, r: vs.filter((x) => x.status === 'READY').length, d: vs.filter((x) => ['NOT READY', 'UNDER MAINTENANCE'].includes(x.status)).length, of: openF.filter((f) => ids.has(f.vehicle_id)).length,
   nurse: staff.filter((p) => p.site_id === s.id && p.role === 'nurse').length, doctor: staff.filter((p) => p.site_id === s.id && p.role === 'doctor').length, driver: staff.filter((p) => p.site_id === s.id && p.role === 'driver').length }; });
 const tot = rows.reduce((a, b) => ({ n: a.n + b.n, r: a.r + b.r, d: a.d + b.d, of: a.of + b.of, nurse: a.nurse + b.nurse, doctor: a.doctor + b.doctor, driver: a.driver + b.driver }), { n: 0, r: 0, d: 0, of: 0, nurse: 0, doctor: 0, driver: 0 });
 const today = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
 const bar = (a, b, cls) => `<div class="pbar ${cls || ''}"><i style="width:${b ? Math.max(2, Math.round(a / b * 100)) : 0}%"></i></div>`;
 const alerts = [];
 if (unassigned) alerts.push(['🚫', `<b>${unassigned}</b> سيارة غير موزعة على بريمة`]);
 if (noPlate) alerts.push(['🔖', `<b>${noPlate}</b> سيارة بدون لوحة مسجلة`]);
 if (stale) alerts.push(['📝', `<b>${stale}</b> سيارة على بريمة بدون فحص خلال 30 يوم`]);
 if (majors) alerts.push(['⛔', `<b>${majors}</b> عطل جسيم مفتوح`]);
 const emptyRigs = rows.filter((r) => !r.n).length; if (emptyRigs) alerts.push(['📍', `<b>${emptyRigs}</b> بريمة بدون سيارات`]);
 const noTeam = rows.filter((r) => !r.nurse && !r.doctor && !r.driver).length; if (noTeam) alerts.push(['👥', `<b>${noTeam}</b> بريمة بدون فريق مسجل`]);
 const noCrew = veh.filter((x) => !crewFull(x)).length; if (noCrew) alerts.push(['🧑‍🤝‍🧑', `<b>${noCrew}</b> سيارة بدون طاقم كامل (ممرض + طبيب + سائق)`]);
 const maxRole = Math.max(1, cnt('nurse'), cnt('doctor'), cnt('driver'));
 v.innerHTML = `
 <div class="exec-hero"><div><h2>لوحة ${ROLE[S.me.role]}</h2><p>${today}</p></div><div class="exec-score"><b>${pct}%</b><small>جاهزية الأسطول</small></div></div>
 ${notifCard()}${pushCard()}
 <div class="ams-card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:space-between">
  <div style="flex:1;min-width:240px"><b style="font-size:15px;color:#0b2c66">💾 نسخة احتياطية كاملة</b><p class="muted" style="margin:6px 0 0">ملف واحد فيه كل بيانات التطبيق: البريمات، السيارات، الموظفون مع الهاتف والرقم القومي، الأعطال، الفحوصات، والحالات مع بيانات المرضى. بينزل على جهازك انت.</p><p class="muted" style="margin:4px 0 0;color:#b45309">⚠️ الملف فيه بيانات مرضى، احفظه في مكان آمن ومتشاركوش.</p><p id="bklast" style="margin:8px 0 0;font-weight:700;color:#0b2c66">آخر نسخة احتياطية: بيتحسب...</p></div>
  <button class="ams-btn" id="bkexp">تنزيل النسخة الاحتياطية</button>
 </div>
 <div class="exec-kpis">
  <div class="kpi k-navy"><b>${total}</b><span>إجمالي السيارات</span></div>
  <div class="kpi k-green"><b>${ready}</b><span>جاهزة للتشغيل</span></div>
  <div class="kpi k-orange"><b>${soft}</b><span>تحتاج استكمال / تحذير</span></div>
  <div class="kpi k-red"><b>${down}</b><span>غير جاهزة / صيانة</span></div>
  <div class="kpi k-blue"><b>${openF.length}</b><span>أعطال مفتوحة</span></div>
  <div class="kpi k-grey"><b>${staff.length}</b><span>الموظفون المسجلون</span></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>حالة الأسطول</h3><div class="ams-donut-wrap"><div class="ams-donut" style="background:conic-gradient(#16a34a 0 ${pct}%,#e2e8f0 ${pct}% 100%)"><div><b>${pct}%</b><small>جاهزة</small></div></div><ul class="ams-legend">${Object.entries(ST).map(([k, t]) => `<li>${badge(k)}<b>${c[k] || 0}</b></li>`).join('')}</ul></div></div>
  <div class="ams-card"><h3>توزيع الأسطول على البريمات</h3>${rows.length ? rows.map((r) => `<div class="exec-bar-row"><span>${esc(r.s.name)}</span>${bar(r.n, total)}<b>${r.n}</b></div>`).join('') : '<p class="exec-empty">لم تضف بريمات بعد</p>'}${unassigned ? `<div class="exec-bar-row"><span>بدون بريمة</span>${bar(unassigned, total, 'warn')}<b>${unassigned}</b></div>` : ''}</div>
 </div>
 <div class="ams-card"><h3>البريمات</h3><div class="exec-tbl-wrap"><table class="exec-tbl"><thead><tr><th>البريمة</th><th>السيارات</th><th>جاهزة</th><th>غير جاهزة</th><th>أعطال</th><th>ممرضين</th><th>أطباء</th><th>سائقين</th><th>الجاهزية</th></tr></thead><tbody>
 ${rows.map((r) => `<tr><td><b>${esc(r.s.name)}</b></td><td>${r.n}</td><td>${r.r}</td><td>${r.d}</td><td>${r.of}</td><td>${r.nurse}</td><td>${r.doctor}</td><td>${r.driver}</td><td>${bar(r.r, r.n, r.n && r.r / r.n < 0.5 ? 'bad' : '')}</td></tr>`).join('')}
 </tbody><tfoot><tr><td>الإجمالي</td><td>${tot.n}</td><td>${tot.r}</td><td>${tot.d}</td><td>${tot.of}</td><td>${tot.nurse}</td><td>${tot.doctor}</td><td>${tot.driver}</td><td>${bar(tot.r, tot.n)}</td></tr></tfoot></table></div>${unassigned ? `<p class="exec-empty">+ ${unassigned} سيارة بدون بريمة</p>` : ''}</div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>أعطال مفتوحة (${openF.length})</h3><ul class="exec-list">${openF.slice(0, 7).map((f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<li><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span><b>${esc(x ? x.name : '')}</b><span class="muted">${esc(siteName(x ? x.site_id : null))}</span><small>${FST[f.status]} · منذ ${daysSince(f.created_at)} يوم</small></li>`; }).join('') || '<li class="muted">لا توجد أعطال مفتوحة</li>'}</ul></div>
  <div class="ams-card"><h3>أحدث الفحوصات</h3><ul class="exec-list">${S.insp.slice(0, 7).map((i) => { const x = S.vehicles.find((a) => a.id === i.vehicle_id); return `<li><b>${esc(x ? x.name : '')}</b><span class="muted">فحص ${KIND_AR[i.kind] || ''}</span>${badge(i.result)}<small>${fmt(i.created_at)}</small></li>`; }).join('') || '<li class="muted">لا توجد فحوصات مسجلة</li>'}</ul></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>التغطية البشرية</h3><div class="exec-role">
  ${[['nurse', 'ممرضين'], ['doctor', 'أطباء'], ['driver', 'سائقين']].map(([r, t]) => `<div class="row"><span>${t}</span>${bar(cnt(r), maxRole)}<b>${cnt(r)}</b></div>`).join('')}
  </div><p class="exec-mgr">الإدارة: ${['gm', 'ceo', 'nursing', 'doctors', 'movement', 'maint'].map((r) => `${ROLE[r]} ${cnt(r)}`).join(' · ')}</p><p class="muted">فريق بدون بريمة: ${staff.filter((p) => ['nurse', 'doctor', 'driver'].includes(p.role) && !p.site_id).length}</p></div>
  <div class="ams-card"><h3>تنبيهات تحتاج قرار</h3><ul class="exec-list">${alerts.map(([ic, tx]) => `<li><span class="ai">${ic}</span><span class="at">${tx}</span></li>`).join('') || '<li class="muted">كل حاجة مظبوطة</li>'}</ul></div>
 </div>`;
 bindNotif(v);
 bindPush(v);
 const bl = $('#bklast');
 if (bl) bkLast(bl);
 const bk = $('#bkexp');
 if (bk) bk.onclick = async () => { const label = bk.textContent; bk.disabled = true; bk.textContent = 'جاري تجهيز الملف...'; try { const r = await buildBackup(S.me); saveCsv(r.csv, r.name); toast('تم تنزيل ' + r.name); } catch (e) { toast('تعذر التصدير: ' + e.message); } finally { bk.disabled = false; bk.textContent = label; } };
}

function vehiclesV(v) {
 if (S.vid) return vehicleV(v);
 const f = S.f; if (!f.site && S.me.site_id && !f._set) { f.site = S.me.site_id; f._set = 1; }
 const list = S.vehicles.filter((x) => (!f.q || hitQ(f.q, x.name, x.plate)) && (!f.site || (f.site === 'none' ? !x.site_id : x.site_id === f.site)) && (!f.st || x.status === f.st));
 v.innerHTML = `<h2 class="ams-h">السيارات (${list.length})</h2><div class="ams-filters"><input id="q" placeholder="بحث بالاسم أو رقم اللوحة" value="${esc(f.q)}"><span id="vbusy" class="muted" style="font-size:12px"></span><select id="fs"><option value="">كل البريمات</option><option value="none" ${f.site === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f.site === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select id="fst"><option value="">كل الحالات</option>${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${f.st === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
 <div class="ams-cards">${list.map((x) => `<button class="ams-card ams-vcard" data-v="${x.id}"><div class="ams-row"><b>${esc(x.name)}</b>${badge(x.status)}</div><p class="muted">اللوحة: ${esc(x.plate || 'لم تسجل بعد')}</p><p class="muted">📍 ${esc(siteName(x.site_id))}</p><p class="muted">👥 ${esc(crewShort(x) || 'بدون طاقم')}</p></button>`).join('')}</div>`;
 const vgo = debounce((val, pos) => { f.q = val; vehiclesV(v); const q2 = $('#q'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } });
 $('#q').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#vbusy'); if (b) b.textContent = 'بيدور...'; vgo(val, pos); };
 $('#fs').onchange = (e) => { f.site = e.target.value; vehiclesV(v); }; $('#fst').onchange = (e) => { f.st = e.target.value; vehiclesV(v); };
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.vid = b.dataset.v; render(); });
}
const CREW_AR = { nurse: 'الممرض', doctor: 'الطبيب', driver: 'السائق' };
const CREW_KEYS = ['nurse', 'doctor', 'driver'];
const staffName = (id) => { const p = (S.staff || []).find((a) => a.id === id); return p ? (p.full_name || p.username) : ''; };
const crewFull = (x) => !!(x.nurse_id && x.doctor_id && x.driver_id);
const crewShort = (x) => CREW_KEYS.map((k) => staffName(x[k + '_id'])).filter(Boolean).join(' · ');
const crewOf = (p) => { const x = (S.vehicles || []).find((v) => v.nurse_id === p.id || v.doctor_id === p.id || v.driver_id === p.id); return x ? x.name : ''; };
function crewChips(x) {
 return CREW_KEYS.map((k) => { const n = staffName(x[k + '_id']); return `<span class="crew-chip ${n ? 'on' : ''}">${CREW_AR[k]}: ${n ? esc(n) : 'غير محدد'}</span>`; }).join('');
}
function crewSel(kind, cur, id, siteId) {
 const list = (S.staff || []).filter((p) => p.role === kind);
 const same = list.filter((p) => p.site_id && p.site_id === siteId), other = list.filter((p) => !(p.site_id && p.site_id === siteId));
 const opt = (p) => `<option value="${p.id}" ${cur === p.id ? 'selected' : ''}>${esc(p.full_name || p.username)} (${esc(p.username)})</option>`;
 return `<label>${CREW_AR[kind]}<select id="${id}"><option value="">بدون</option>${same.length ? `<optgroup label="على نفس البريمة">${same.map(opt).join('')}</optgroup>` : ''}${other.length ? `<optgroup label="باقي الفريق">${other.map(opt).join('')}</optgroup>` : ''}</select></label>`;
}
async function vehicleV(v) {
 const x = S.vehicles.find((a) => a.id === S.vid); const r = S.me.role; const canEdit = EDIT_V.includes(r); const crewEdit = ['gm', 'ceo'].includes(r); const mine = (S.me.site_id && S.me.site_id === x.site_id);
 const canFault = FAULT_ROLES.includes(r) && (['gm', 'maint', 'movement', 'doctors', 'nursing'].includes(r) || mine);
 const fl = S.faults.filter((f) => f.vehicle_id === x.id), il = S.insp.filter((i) => i.vehicle_id === x.id);
 const insIds = il.map((i) => i.id), phN = {};
 if (insIds.length) { const { data: phd } = await sb.from('record_photos').select('entity_id').eq('entity_type', 'inspection').in('entity_id', insIds); (phd || []).forEach((p) => { phN[p.entity_id] = (phN[p.entity_id] || 0) + 1; }); }
 const sm = S.invSum[x.id] || { total: 0, ok: 0, missing: '' };
 v.innerHTML = `<div class="ams-backbar"><button class="ams-back" id="bk">→ رجوع</button></div><div class="ams-card"><div class="ams-vhead"><h2>${esc(x.name)}</h2>${badge(x.status)}</div>
 ${canEdit ? `<div class="ams-form2" style="margin-top:12px"><label>رقم اللوحة<input id="pl" value="${esc(x.plate || '')}" placeholder="الرقم المكتوب على السيارة"></label><label>البريمة<select id="st"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${x.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label>الموديل<input id="md" value="${esc(x.model || '')}"></label>${['gm', 'ceo', 'maint'].includes(r) ? `<label>الحالة<select id="sx">${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}<button class="ams-btn" id="sv">حفظ</button></div>`
 : `<dl class="ams-facts"><div><dt>رقم اللوحة</dt><dd>${esc(x.plate || 'لم تسجل بعد')}</dd></div><div><dt>البريمة</dt><dd>${esc(siteName(x.site_id))}</dd></div><div><dt>الموديل</dt><dd>${esc(x.model || '-')}</dd></div></dl>`}
 <div class="ams-card"><div class="ams-row"><h3>طاقم السيارة</h3>${crewEdit ? '<span class="muted">اختار الاسم وبيتحفظ على طول</span>' : ''}</div>
  ${crewEdit ? `<div class="ams-form2" style="margin-top:8px">${crewSel('nurse', x.nurse_id, 'cn', x.site_id)}${crewSel('doctor', x.doctor_id, 'cd', x.site_id)}${crewSel('driver', x.driver_id, 'cv', x.site_id)}</div>` : `<div class="crew-chips">${crewChips(x)}</div>`}
  <div id="clogbox" style="margin-top:8px"><p class="muted">جاري تحميل سجل الطاقم...</p></div></div>
 ${canFault ? '<button class="ams-btn red" id="fa" style="margin-top:12px">⚠️ تسجيل عطل</button>' : ''}${['gm', 'ceo'].includes(S.me.role) ? '<button class="ams-btn ghost" data-arch="vehicle" data-id="' + x.id + '" style="margin-top:12px">🗄️ إيقاف السيارة</button>' : ''}</div>
 <div class="ams-card"><div class="ams-row"><h3>العهدة (${sm.ok} من ${sm.total})</h3><button class="ams-btn sm ghost" id="invgo">فتح العهدة</button></div><p class="muted">الأصناف الناقصة: ${esc(sm.missing ? String(sm.missing).split('، ').slice(0, 6).join('، ') : 'لا شيء')}</p>${Number(sm.expired) ? `<p class="ams-exp">⚠️ ${sm.expired} صنف منتهي الصلاحية</p>` : ''}${Number(sm.soon_exp) ? `<p class="ams-soon">⏳ ${sm.soon_exp} صنف قرب انتهاء الصلاحية</p>` : ''}</div>
 <div class="ams-card"><h3>الأعطال (${fl.length})</h3>${fl.map((f) => `<p>${f.status === 'resolved' ? '✅' : '🛠️'} ${esc(f.description)} <span class="muted">- ${SEV[f.severity]} - ${FST[f.status]} - ${fmt(f.created_at)}</span></p>`).join('') || '<p class="muted">لا أعطال</p>'}</div>
 <div class="ams-card"><h3>سجل الفحوصات (${il.length})</h3><ul class="ams-hist">${il.map((i) => `<li><div class="ams-row"><b>فحص ${KIND_AR[i.kind]}</b>${badge(i.result)}</div><p class="muted">${fmt(i.created_at)}${i.inspector ? ' · ' + esc(staffName(i.inspector) || '') : ''} ${i.notes ? '- ' + esc(i.notes) : ''}</p>${phN[i.id] ? `<button class="ams-btn sm ghost" data-pi="${i.id}">🖼️ الصور (${phN[i.id]})</button>` : ''}</li>`).join('') || '<li class="muted">لا فحوصات بعد</li>'}</ul></div>`;
 $('#bk').onclick = () => { S.vid = null; render(); };
 $('#invgo').onclick = () => { S.page = 'inv'; S.ivid = x.id; render(); };
 v.querySelectorAll('[data-pi]').forEach((b) => b.onclick = async () => {
  const m = modal(`<h3>صور الفحص</h3><div id="phg"><p class="muted">جاري التحميل...</p></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
  photoGalleryInto(m.querySelector('#phg'), 'inspection', b.dataset.pi);
 });
 if (crewEdit) {
  [['nurse', 'cn'], ['doctor', 'cd'], ['driver', 'cv']].forEach(([k, id]) => {
   const el = $('#' + id); if (!el) return;
   el.onchange = async () => {
    const val = el.value || null;
    const { error } = await sb.from('vehicles').update({ [k + '_id']: val, updated_at: new Date().toISOString() }).eq('id', x.id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    toast('تم تحديث الطاقم'); await loadAll(); render();
   };
  });
 }
 const clogBox = v.querySelector('#clogbox');
 if (clogBox) {
  const { data: lg } = await sb.from('vehicle_crew_log').select('*').eq('vehicle_id', x.id).order('created_at', { ascending: false }).limit(15);
  const lgRows = lg || [];
  clogBox.innerHTML = '<h4 style="margin:6px 0 4px">سجل الطاقم</h4>' + (lgRows.length ? `<ul class="ams-hist">${lgRows.map((r0) => `<li><b>${CREW_AR[r0.role] || r0.role}:</b> ${esc(staffName(r0.profile_id) || 'بدون')} <span class="muted">(بدل ${esc(staffName(r0.prev_profile_id) || 'بدون')}) · ${fmt(r0.created_at)}${r0.by_id ? ' · بواسطة ' + esc(staffName(r0.by_id) || '—') : ''}</span></li>`).join('')}</ul>` : '<p class="muted">مفيش تغييرات مسجلة بعد</p>');
 }
 if (canEdit) $('#sv').onclick = async () => {
  const upd = { plate: $('#pl').value.trim() || null, site_id: $('#st').value || null, model: $('#md').value.trim() || null, updated_at: new Date().toISOString() }; if ($('#sx')) upd.status = $('#sx').value;
  const { error } = await sb.from('vehicles').update(upd).eq('id', x.id); if (error) return toast(error.message.includes('duplicate') ? 'رقم اللوحة مسجل لسيارة أخرى' : 'تعذر الحفظ: ' + error.message);
  toast('تم الحفظ'); await loadAll(); render(); };
 if (canFault) $('#fa').onclick = () => faultModal(x);
}

const CAT_AR = ['جهاز', 'مستهلك', 'دواء', 'محلول'];
const today = () => new Date().toISOString().slice(0, 10);

// ===== صور الحالات والفحوصات =====
const PHOTO_BUCKET = 'record-photos';
const PHOTO_MAX = 5;
const PHOTO_DIM = 1600;
const PHOTO_TARGET = 450 * 1024;
async function compressPhoto(file) {
 try {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, PHOTO_DIM / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  let q = 0.8, blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q));
  while (blob && blob.size > PHOTO_TARGET && q > 0.45) { q = Math.round((q - 0.15) * 100) / 100; blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q)); }
  if (!blob) return { blob: file, width: 0, height: 0 };
  return { blob, width: w, height: h };
 } catch (e) { return { blob: file, width: 0, height: 0 }; }
}
function photoPicker() {
 return `<div class="ams-card"><h3>صور</h3><p class="muted">تقدر تصور من الكاميرا أو تختار من المعرض، لحد ${PHOTO_MAX} صور. الصور بتتصغر تلقائي قبل الرفع، ومحدش بيشوفها غير اللي ليه حق يشوف الحالة نفسها.</p><label class="ams-btn ghost" style="display:inline-block;cursor:pointer;margin-top:6px">📷 اختيار صور<input type="file" id="phin" accept="image/*" multiple style="display:none"></label><div class="ph-grid" id="phprev"></div></div>`;
}
function photoBind(root, store) {
 const inp = root.querySelector('#phin'), box = root.querySelector('#phprev');
 if (!inp || !box) return;
 const draw = () => {
  box.innerHTML = store.map((p, i) => `<div class="ph-item"><img src="${p.url}" alt=""><button type="button" data-phx="${i}" class="ph-x" aria-label="حذف الصورة">×</button><span>${Math.round((p.blob.size || 0) / 1024)} ك.ب</span></div>`).join('');
  box.querySelectorAll('[data-phx]').forEach((b) => b.onclick = () => { const k = Number(b.dataset.phx); URL.revokeObjectURL(store[k].url); store.splice(k, 1); draw(); });
 };
 inp.onchange = async (e) => {
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  for (const f of files) {
   if (store.length >= PHOTO_MAX) { toast(`أقصى عدد ${PHOTO_MAX} صور`); break; }
   if (!/^image\//.test(f.type || '')) continue;
   const c = await compressPhoto(f);
   store.push({ blob: c.blob, width: c.width, height: c.height, url: URL.createObjectURL(c.blob) });
  }
  e.target.value = ''; draw();
 };
 draw();
}
async function uploadPhotos(kind, id, store) {
 if (!store.length) return 0;
 let n = 0;
 for (let i = 0; i < store.length; i++) {
  const p = store[i];
  const path = `${kind}/${id}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await sb.storage.from(PHOTO_BUCKET).upload(path, p.blob, { contentType: 'image/jpeg' });
  if (error) { toast(`تعذر رفع صورة ${i + 1}: ${error.message}`); continue; }
  const { error: e2 } = await sb.from('record_photos').insert({ entity_type: kind, entity_id: id, storage_path: path, mime: 'image/jpeg', bytes: p.blob.size, width: p.width || null, height: p.height || null, uploaded_by: S.me.id });
  if (e2) { toast('تعذر حفظ بيانات صورة: ' + e2.message); continue; }
  n++;
 }
 store.forEach((p) => URL.revokeObjectURL(p.url));
 return n;
}
async function photoGalleryHTML(kind, id) {
 const { data, error } = await sb.from('record_photos').select('*').eq('entity_type', kind).eq('entity_id', id).order('created_at');
 if (error || !data || !data.length) return '';
 const { data: sg } = await sb.storage.from(PHOTO_BUCKET).createSignedUrls(data.map((p) => p.storage_path), 600);
 const m = {}; (sg || []).forEach((s) => { if (s.signedUrl) m[s.path] = s.signedUrl; });
 return `<div class="ams-card"><h3>الصور (${data.length})</h3><div class="ph-grid">${data.map((p) => { const u = m[p.storage_path]; return `<a class="ph-item" href="${u || '#'}" target="_blank" rel="noopener">${u ? `<img src="${u}" alt="" loading="lazy">` : '<span class="muted">تعذر فتح الصورة</span>'}<span>${esc(staffName(p.uploaded_by) || 'غير معروف')} · ${fmt(p.created_at)}</span></a>`; }).join('')}</div><p class="muted">الصور محفوظة بشكل خاص، والرابط بيفضل شغال ١٠ دقايق بس.</p></div>`;
}
async function photoGalleryInto(el, kind, id) { if (!el) return; const h = await photoGalleryHTML(kind, id); if (h) el.innerHTML = h; }

const fmtD = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
const dayDiff = (d) => Math.round((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
const expInfo = (d) => { if (!d) return null; const n = dayDiff(d); if (n < 0) return { cls: 'ams-exp', txt: 'منتهي من ' + Math.abs(n) + ' يوم' }; if (n <= 30) return { cls: 'ams-soon', txt: n === 0 ? 'ينتهي اليوم' : 'قرب الانتهاء (' + n + ' يوم)' }; return null; };
const isOk = (s) => s === 'موجود' || s === 'يعمل';
const onCrew = (x, id) => !!(id && (x.nurse_id === id || x.doctor_id === id || x.driver_id === id));
const myVehicles = () => {
  const r = S.me.role;
  if (['nurse', 'doctor'].includes(r)) return S.vehicles.filter((x) => onCrew(x, S.me.id));
  return S.vehicles;
};
const canEditInv = (x) => {
  const r = S.me.role;
  if (['gm', 'ceo'].includes(r)) return true;
  return ['nurse', 'doctor'].includes(r) && onCrew(x, S.me.id);
};
const catOf = (id) => S.cat.find((c) => c.id === id) || {};
const itemName = (r) => (r.is_custom ? (r.custom_name || 'صنف مضاف') : (catOf(r.catalog_id).name || 'صنف'));
const itemCat = (r) => (r.is_custom ? (r.cat || 'مستهلك') : (catOf(r.catalog_id).category || 'مستهلك'));
const itemOrd = (r) => (r.is_custom ? 900 : (catOf(r.catalog_id).ord ?? 800));
const stOpts = (r) => (itemCat(r) === 'جهاز' ? ['يعمل', 'لا يعمل'] : ['موجود', 'غير موجود']);
const stateBadge = (st) => `<span class="ams-badge ${isOk(st) ? 'ams-ready' : 'ams-notready'}">${esc(st)}</span>`;

async function loadVi(vid) {
  const { data, error } = await sb.from('vehicle_items').select('*').eq('vehicle_id', vid);
  if (error) { S.vi = []; toast('تعذر تحميل العهدة: ' + error.message); return []; }
  S.vi = (data || []).sort((a, b) => itemOrd(a) - itemOrd(b) || itemName(a).localeCompare(itemName(b), 'ar'));
  return S.vi;
}

function invRow(r, editable) {
  const e = expInfo(r.expiry);
  const nm = `${r.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${itemOrd(r) < 800 ? itemOrd(r) + '. ' : ''}${esc(itemName(r))}`;
  return `<button class="ams-item ${isOk(r.state) ? 'on' : 'off'}" ${editable ? `data-vi="${r.id}"` : 'disabled'}>
      <b>${nm}</b>
      <span>${stateBadge(r.state)}${r.qty != null ? ` <span class="ams-code">×${r.qty}${r.unit ? ' ' + esc(r.unit) : ''}</span>` : ''}</span>
      <span class="ams-dates">${r.expiry ? `<span class="${e ? e.cls : 'muted'}">صلاحية: ${esc(fmtD(r.expiry))}${e ? ' - ' + e.txt : ''}</span>` : '<span class="muted">بدون صلاحية مسجلة</span>'}${r.checked_on ? ` · <span class="muted">آخر جرد: ${esc(fmtD(r.checked_on))}</span>` : ''}</span>
    </button>`;
}

function invTable(rows, editable) {
  if (!rows.length) return '<p class="muted">لا أصناف بعد.</p>';
  const byCat = {};
  rows.forEach((r) => { const k = itemCat(r); (byCat[k] ||= []).push(r); });
  return ['جهاز', 'مستهلك', 'دواء', 'محلول', 'مضافة'].filter((k) => byCat[k]).map((k) => `<h4 style="margin:14px 0 6px">${k === 'مضافة' ? 'أصناف مضافة' : k} (${byCat[k].length})</h4>
    <div class="ams-items">${byCat[k].map((r) => invRow(r, editable)).join('')}</div>`).join('');
}

async function invV(v) {
  const vs = myVehicles();
  if (!S.ivid || !vs.some((a) => a.id === S.ivid)) S.ivid = vs[0]?.id || null;
  const x = vs.find((a) => a.id === S.ivid);
  const editable = !!x && canEditInv(x);
  v.innerHTML = `<h2 class="ams-h">العهدة - Ambulance Check List</h2>
    ${vs.length > 12 ? `<label class="ams-mv">السيارة<select id="ivsel">${vs.map((a) => `<option value="${a.id}" ${a.id === S.ivid ? 'selected' : ''}>${esc(a.name)}${a.site_id ? ' - ' + esc(siteName(a.site_id)) : ''}</option>`).join('')}</select></label>` : `<div class="ams-chips" style="margin-bottom:10px">${vs.map((a) => `<button class="ams-code" data-sel="${a.id}" style="${a.id === S.ivid ? 'background:#12326b;color:#fff' : ''}">${esc(a.name)}</button>`).join('') || '<span class="muted">لا سيارات</span>'}</div>`}
    ${x ? '<div class="ams-card" id="invcard"><p class="muted">جاري تحميل العهدة...</p></div>' : '<div class="ams-card muted">لا سيارات متاحة لحسابك</div>'}`;
  v.querySelectorAll('[data-sel]').forEach((b) => b.onclick = () => { S.ivid = b.dataset.sel; render(); });
  const ivsel = v.querySelector('#ivsel'); if (ivsel) ivsel.onchange = () => { S.ivid = ivsel.value; render(); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const card = v.querySelector('#invcard'); if (!card) return;
  const ok = rows.filter((r) => isOk(r.state)).length;
  const exp = rows.filter((r) => r.expiry && dayDiff(r.expiry) < 0).length;
  const soon = rows.filter((r) => r.expiry && dayDiff(r.expiry) >= 0 && dayDiff(r.expiry) <= 30).length;
  card.innerHTML = `<div class="ams-row"><h3>${esc(x.name)} <span class="muted">${esc(siteName(x.site_id))}</span></h3><span class="ams-code">${ok} من ${rows.length}</span></div>
    ${exp ? `<p class="ams-exp">⚠️ ${exp} صنف منتهي الصلاحية</p>` : ''}${soon ? `<p class="ams-soon">⏳ ${soon} صنف قرب انتهاء الصلاحية</p>` : ''}
    <p class="muted">اضغط على أي صنف لتسجيل حالته وكميته وتاريخ صلاحيته.</p>
    <div class="ams-filters" style="grid-template-columns:1fr"><input id="iq" placeholder="بحث باسم الصنف" value="${esc(S.invQ || '')}"><span id="ibusy" class="muted" style="font-size:12px"></span></div>
    ${editable ? '<div class="ams-row" style="gap:8px;margin:6px 0 10px"><button class="ams-btn sm" id="invadd">+ إضافة صنف للسيارة</button><button class="ams-btn sm ghost" id="invall">تحديد الكل موجود</button></div>' : ''}
    ${invTable(rows.filter((r) => !S.invQ || hitQ(S.invQ, itemName(r))), editable)}`;
  const igo = debounce((val, pos) => { S.invQ = val; invV(v); const n2 = document.querySelector('#iq'); if (n2) { n2.focus(); n2.setSelectionRange(pos, pos); } });
  card.querySelector('#iq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = card.querySelector('#ibusy'); if (b) b.textContent = 'بيدور...'; igo(val, pos); };
  if (!editable) return;
  card.querySelector('#invadd').onclick = () => addItemModal(x);
  card.querySelector('#invall').onclick = async () => {
    const bad = rows.filter((r) => !isOk(r.state));
    if (!bad.length) return toast('كل الأصناف مسجلة موجودة');
    const now = new Date().toISOString();
    const dev = bad.filter((r) => stOpts(r)[0] === 'يعمل').map((r) => r.id);
    const oth = bad.filter((r) => stOpts(r)[0] === 'موجود').map((r) => r.id);
    if (dev.length) { const { error } = await sb.from('vehicle_items').update({ state: 'يعمل', checked_on: today(), updated_at: now }).in('id', dev); if (error) return toast('تعذر الحفظ: ' + error.message); }
    if (oth.length) { const { error } = await sb.from('vehicle_items').update({ state: 'موجود', checked_on: today(), updated_at: now }).in('id', oth); if (error) return toast('تعذر الحفظ: ' + error.message); }
    toast('تم تحديد ' + bad.length + ' صنف كموجود'); await loadAll(); render();
  };
  card.querySelectorAll('[data-vi]').forEach((b) => b.onclick = () => itemModal(b.dataset.vi, x));
}

function itemModal(viId, veh) {
  const r0 = S.vi.find((a) => a.id === viId); if (!r0) return;
  const opts = stOpts(r0);
  const m = modal(`<h3>${esc(itemName(r0))} - ${esc(veh.name)}</h3>
    <label>الحالة<select id="is">${opts.map((o) => `<option ${r0.state === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    ${r0.is_custom ? `<label>اسم الصنف<input id="ix" value="${esc(r0.custom_name || '')}"></label><label>النوع<select id="icat">${CAT_AR.map((k) => `<option ${itemCat(r0) === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>` : ''}
    <div class="ams-form2"><label>الكمية<input id="iq" type="number" min="0" value="${r0.qty ?? ''}"></label><label>الوحدة<input id="iu" value="${esc(r0.unit || '')}" placeholder="عدد / علبة / أمبول"></label></div>
    <div class="ams-form2"><label>تاريخ الصلاحية<input id="ie" type="date" value="${r0.expiry || ''}"></label><label>تاريخ آخر جرد<input id="ick" type="date" value="${r0.checked_on || today()}"></label></div>
    <label>ملاحظات<input id="in" value="${esc(r0.notes || '')}"></label>
    <div class="ams-row" style="gap:8px;margin-top:8px"><button class="ams-btn" id="iok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>
    ${r0.is_custom ? '<button class="ams-btn red" id="idel" style="margin-top:8px">حذف الصنف المضاف</button>' : ''}`);
  m.querySelector('#iok').onclick = async () => {
    const upd = { state: m.querySelector('#is').value, qty: m.querySelector('#iq').value === '' ? null : Number(m.querySelector('#iq').value), unit: m.querySelector('#iu').value.trim() || null, expiry: m.querySelector('#ie').value || null, checked_on: m.querySelector('#ick').value || null, notes: m.querySelector('#in').value.trim() || null, updated_at: new Date().toISOString() };
    if (r0.is_custom) { upd.custom_name = m.querySelector('#ix').value.trim() || r0.custom_name; upd.cat = m.querySelector('#icat').value; }
    const { error } = await sb.from('vehicle_items').update(upd).eq('id', viId);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    m.remove(); toast('تم الحفظ'); await loadAll(); render();
  };
  if (r0.is_custom) m.querySelector('#idel').onclick = async () => {
    const b = m.querySelector('#idel');
    if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'متأكد؟ اضغط تاني للحذف'; return; }
    const { error } = await sb.from('vehicle_items').delete().eq('id', viId);
    if (error) return toast('تعذر الحذف: ' + error.message);
    m.remove(); toast('تم حذف الصنف'); await loadAll(); render();
  };
}

function addItemModal(veh) {
  const m = modal(`<h3>إضافة صنف - ${esc(veh.name)}</h3>
    <label>اسم الصنف<input id="an" placeholder="مثال: أمبول أتروبين"></label>
    <div class="ams-form2"><label>الكمية<input id="aq" type="number" min="0" value="1"></label><label>الوحدة<input id="au" placeholder="عدد / علبة / أمبول"></label></div>
    <label>النوع<select id="ac">${CAT_AR.map((k) => `<option ${k === 'مستهلك' ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label>تاريخ الصلاحية (اختياري)<input id="ae" type="date"></label>
    <p class="muted">الصنف المضاف يخص هذه السيارة لوحدها، ومش بيغيّر كتالوج الأصناف.</p>
    <div class="ams-row" style="gap:8px"><button class="ams-btn" id="aok">إضافة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
  m.querySelector('#aok').onclick = async () => {
    const name = m.querySelector('#an').value.trim(); if (!name) return toast('اكتب اسم الصنف');
    const cat = m.querySelector('#ac').value;
    const { error } = await sb.from('vehicle_items').insert({ vehicle_id: veh.id, catalog_id: null, is_custom: true, custom_name: name, cat, unit: m.querySelector('#au').value.trim() || null, qty: m.querySelector('#aq').value === '' ? null : Number(m.querySelector('#aq').value), expiry: m.querySelector('#ae').value || null, state: cat === 'جهاز' ? 'يعمل' : 'موجود', checked_on: today() });
    if (error) return toast('تعذر الإضافة: ' + error.message);
    m.remove(); toast('تمت الإضافة'); await loadAll(); render();
  };
}

function catV(v) {
  const r = S.me.role;
  if (r !== 'gm' && r !== 'ceo') return invV(v);
  v.innerHTML = `<h2 class="ams-h">كتالوج الأصناف (${S.cat.length})</h2>
    <p class="muted">الكمية القياسية لكل صنف. كل سيارة تبدأ بها وتقدر تختلف بعد كده.</p>
    <div class="ams-card"><div style="max-height:520px;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead><tr style="background:#f4f8ff;position:sticky;top:0"><th style="padding:6px">#</th><th style="padding:6px;text-align:right">الصنف</th><th style="padding:6px">النوع</th><th style="padding:6px">الكمية القياسية</th><th style="padding:6px">نشط</th><th style="padding:6px"></th></tr></thead>
      <tbody>${S.cat.map((c) => `<tr style="border-top:1px solid #eef3fa"><td style="padding:5px">${c.ord}</td>
        <td style="padding:5px"><input data-n="${c.id}" value="${esc(c.name)}" style="width:100%;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><select data-c="${c.id}" style="font:inherit;padding:4px">${CAT_AR.map((k) => `<option ${c.category === k ? 'selected' : ''}>${k}</option>`).join('')}</select></td>
        <td style="padding:5px"><input data-q="${c.id}" type="number" min="0" value="${c.std_qty}" style="width:70px;font:inherit;padding:4px;border:1px solid #dbe4f2;border-radius:8px"></td>
        <td style="padding:5px"><input data-a="${c.id}" type="checkbox" ${c.active ? 'checked' : ''}></td><td style="padding:5px"><button class="ams-btn sm ghost" data-arch="item" data-id="${c.id}">🗄️</button></td></tr>`).join('')}</tbody></table></div>
      <button class="ams-btn" id="csave" style="margin-top:10px">حفظ التعديلات</button></div>`;
  v.querySelector('#csave').onclick = async () => {
    const btn = v.querySelector('#csave'); btn.disabled = true;
    let n = 0;
    for (const c of S.cat) {
      const name = v.querySelector(`[data-n="${c.id}"]`).value.trim() || c.name;
      const category = v.querySelector(`[data-c="${c.id}"]`).value;
      const std_qty = Number(v.querySelector(`[data-q="${c.id}"]`).value || 0);
      const active = v.querySelector(`[data-a="${c.id}"]`).checked;
      if (name === c.name && category === c.category && std_qty === c.std_qty && active === c.active) continue;
      const { error } = await sb.from('catalog_items').update({ name, category, std_qty, active }).eq('id', c.id);
      if (error) { toast('تعذر حفظ ' + c.name + ': ' + error.message); btn.disabled = false; return; }
      n++;
    }
    toast(n ? 'تم حفظ ' + n + ' تعديل' : 'مفيش تعديلات');
    await loadAll(); render();
  };
}

function faultModal(x) {
 const m = modal(`<h3>تسجيل عطل - ${esc(x.name)}</h3><label>وصف العطل<textarea id="fd" rows="3" placeholder="مثال: الفرامل لا تعمل"></textarea></label><label>الخطورة<select id="fv"><option value="major">جسيم (السيارة غير جاهزة)</option><option value="minor">بسيط</option></select></label><button class="ams-btn red" id="fok">تسجيل العطل</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
 m.querySelector('#fok').onclick = async () => { const d = m.querySelector('#fd').value.trim(); if (!d) return toast('اكتب وصف العطل');
  const { error } = await sb.from('faults').insert({ vehicle_id: x.id, description: d, severity: m.querySelector('#fv').value }); if (error) return toast('تعذر التسجيل: ' + error.message);
  m.remove(); toast('تم تسجيل العطل'); await loadAll(); render(); };
}
function sitesV(v) {
 const canManage = ['gm', 'ceo'].includes(S.me.role);
 const vsOf = (id) => S.vehicles.filter((x) => x.site_id === id);
 v.innerHTML = `<h2 class="ams-h">البريمات (${S.sites.length})</h2>${canManage ? '<div class="ams-card"><h3>إضافة بريمة جديدة</h3><div class="ams-form2"><label>اسم البريمة<input id="ns" placeholder="مثال: بريمة 2"></label><button class="ams-btn" id="ad">إضافة بريمة</button></div><p class="muted">بعد إضافة البريمة تقدر تنقل لها السيارات من تبويب السيارات، وتضيف له الفريق من تبويب الموظفون.</p></div>' : ''}
 <div class="ams-cards">${S.sites.map((s) => { const vs = vsOf(s.id); const withCrew = vs.filter((x) => crewFull(x)).length; return `<div class="ams-card"><div class="ams-row"><b>📍 ${esc(s.name)}</b><span class="ams-code">${vs.length} سيارة</span></div><p class="muted">👥 طواقم كاملة: ${withCrew} من ${vs.length}</p><div class="ams-chips">${vs.map((x) => `<span class="ams-code" style="cursor:pointer" data-v="${x.id}">${esc(x.name)}</span>`).join('') || '<span class="muted">لا سيارات</span>'}</div>${canManage ? `<div class="ams-row" style="margin-top:10px"><button class="ams-btn sm ghost" data-rn="${s.id}">تعديل الاسم</button><button class="ams-btn sm ghost" data-arch="site" data-id="${s.id}">🗄️ إيقاف</button></div>` : ''}</div>`; }).join('') || '<div class="ams-card muted">لم تضف بريمات بعد</div>'}</div>`;
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.page = 'vehicles'; S.vid = b.dataset.v; render(); });
 if (canManage) {
  $('#ad').onclick = async () => { const n = $('#ns').value.trim(); if (!n) return toast('اكتب اسم البريمة'); const b = $('#ad'); b.disabled = true; const { error } = await sb.from('sites').insert({ name: n }); if (error) { b.disabled = false; return toast('تعذر الإضافة: ' + error.message); } toast('تمت إضافة البريمة'); await loadAll(); render(); };
  v.querySelectorAll('[data-rn]').forEach((b) => b.onclick = () => {
   const st = S.sites.find((x) => x.id === b.dataset.rn);
   const m = modal(`<h3>تعديل اسم البريمة</h3><label>الاسم<input id="rn2" value="${esc(st.name)}"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="rok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
   m.querySelector('#rok').onclick = async () => { const n = m.querySelector('#rn2').value.trim(); if (!n) return toast('اكتب الاسم'); const { error } = await sb.from('sites').update({ name: n }).eq('id', st.id); if (error) return toast('تعذر الحفظ: ' + error.message); m.remove(); toast('تم تعديل الاسم'); await loadAll(); render(); };
  });
 }
}

function faultsV(v) {
 const r = S.me.role, mgr = ['gm', 'maint'].includes(r); const open = S.faults.filter((f) => f.status !== 'resolved'), done = S.faults.filter((f) => f.status === 'resolved');
 const row = (f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<div class="ams-card"><div class="ams-row"><b>${esc(x?.name)} <span class="muted">${esc(siteName(x?.site_id))}</span></b><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span></div><p>${esc(f.description)}</p><p class="muted">${FST[f.status]} - ${fmt(f.created_at)} - بلغ: ${esc(staffName(f.reported_by) || ROLE[f.reporter_role] || '-')}</p>${mgr && f.status !== 'resolved' ? `<div class="ams-row"><button class="ams-btn sm ghost" data-ip="${f.id}">جاري الإصلاح</button><button class="ams-btn sm" data-rs="${f.id}">تم الإصلاح</button></div>` : ''}</div>`; };
 v.innerHTML = `<h2 class="ams-h">${mgr ? 'قائمة الصيانة' : 'الأعطال'} (${open.length} مفتوح)</h2>${open.map(row).join('') || '<div class="ams-card muted">لا توجد أعطال مفتوحة</div>'}${done.length ? `<h3>تم إصلاحها</h3>${done.slice(0, 20).map(row).join('')}` : ''}`;
 v.querySelectorAll('[data-ip]').forEach((b) => b.onclick = async () => { await sb.from('faults').update({ status: 'in_progress' }).eq('id', b.dataset.ip); const f = S.faults.find((a) => a.id === b.dataset.ip); await sb.from('vehicles').update({ status: 'UNDER MAINTENANCE' }).eq('id', f.vehicle_id); await loadAll(); render(); });
 v.querySelectorAll('[data-rs]').forEach((b) => b.onclick = () => { const f = S.faults.find((a) => a.id === b.dataset.rs); const x = S.vehicles.find((a) => a.id === f.vehicle_id);
  const m = modal(`<h3>إغلاق العطل - ${esc(x.name)}</h3><label>ملاحظة الإصلاح<textarea id="rn" rows="2"></textarea></label><label>حالة السيارة بعد الإصلاح<select id="rs"><option value="READY">جاهزة للتشغيل</option><option value="PENDING">قيد الاستكمال (تحتاج إعادة فحص)</option></select></label><button class="ams-btn" id="ok">تأكيد</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
  m.querySelector('#ok').onclick = async () => { await sb.from('faults').update({ status: 'resolved', resolution: m.querySelector('#rn').value, resolved_at: new Date().toISOString() }).eq('id', f.id);
   const still = S.faults.some((a) => a.vehicle_id === f.vehicle_id && a.id !== f.id && a.status !== 'resolved' && a.severity === 'major');
   await sb.from('vehicles').update({ status: still ? 'NOT READY' : m.querySelector('#rs').value, updated_at: new Date().toISOString() }).eq('id', f.vehicle_id); m.remove(); toast('تم إغلاق العطل'); await loadAll(); render(); }; });
}
function inspCalc(ans, shortages) {
  const why = []; let crit = 0, warn = 0;
  INSP7.forEach((i) => { if (i.jard) return; if (ans[i.id] === 'لا') { why.push(i.t); if (i.crit) crit++; else warn++; } });
  if (shortages > 0) { why.push('نواقص في الجرد: ' + shortages + ' صنف'); crit++; }
  return { status: crit ? 'PENDING' : warn ? 'WARNING' : 'READY', why };
}

async function inspectV(v) {
  const r = S.me.role;
  let vs = S.vehicles;
  if (['nurse', 'doctor'].includes(r)) vs = vs.filter((x) => onCrew(x, S.me.id));
  if (['nurse', 'doctor'].includes(r) && !vs.length) { v.innerHTML = '<h2 class="ams-h">الفحص</h2><div class="ams-card">مش متعين على سيارة لسه. لما المدير يحطك على سيارة هتلاقيها هنا.</div>'; return; }
  const ans = S.ans || (S.ans = {});
  const x = vs.find((a) => a.id === S.ivSel);
  v.innerHTML = `<h2 class="ams-h">فحص التسليم والتسلّم</h2>
    <label class="ams-mv">السيارة${['nurse', 'doctor'].includes(r) ? ' (سيارات بريمتك فقط)' : ''}<select id="iv"><option value="">اختر السيارة</option>${vs.map((a) => `<option value="${a.id}" ${S.ivSel === a.id ? 'selected' : ''}>${esc(a.name)} - ${esc(siteName(a.site_id))}</option>`).join('')}</select></label>
    <div id="ck">${x ? '<div class="ams-card muted">جاري تحميل العهدة...</div>' : '<div class="ams-card muted">اختر السيارة عشان تبدأ الفحص.</div>'}</div>`;
  $('#iv').onchange = (e) => { S.ivSel = e.target.value; S.ans = {}; S.jopen = 0; inspectV(v); };
  if (!x) return;
  const rows = await loadVi(x.id);
  const ck = v.querySelector('#ck'); if (!ck) return;
  const shorts = () => S.vi.filter((q) => !isOk(q.state)).length;
  const jRow = (q) => {
    const o = stOpts(q);
    return `<div class="ams-jrow" data-jr="${q.id}"><span class="jn">${q.is_custom ? '<span class="ams-cust">مضاف</span> ' : ''}${esc(itemName(q))}${q.qty != null ? ` <span class="ams-code">×${q.qty}</span>` : ''}</span>
      <span class="yn"><button data-js="${q.id}" data-v="${o[0]}" class="${isOk(q.state) ? 'ony' : ''}">${o[0]}</button><button data-js="${q.id}" data-v="${o[1]}" class="${isOk(q.state) ? '' : 'onn'}">${o[1]}</button></span>
      <input type="date" data-je="${q.id}" value="${q.expiry || ''}" aria-label="تاريخ الصلاحية"></div>`;
  };
  ck.innerHTML = `<div class="ams-card"><h3>بنود النموذج</h3>
      ${INSP7.map((i) => {
        if (i.jard) return `<div class="ams-item"><span>${esc(i.t)}<em>*</em></span><span class="yn" id="jans"></span></div>`;
        const a = ans[i.id] || 'نعم';
        return `<div class="ams-item"><span>${esc(i.t)}${i.crit ? '<em>*</em>' : ''}</span><span class="yn"><button data-y="${i.id}" class="${a === 'نعم' ? 'ony' : ''}">نعم</button><button data-n="${i.id}" class="${a === 'لا' ? 'onn' : ''}">لا</button></span></div>`;
      }).join('')}</div>
    <div class="ams-card"><div class="ams-row"><h3>الجرد <span id="jcnt"></span></h3><button class="ams-btn sm ghost" id="jtog">${S.jopen ? 'إغلاق الجرد' : 'فتح الجرد'}</button></div>
      <p class="muted" id="jshort"></p>
      ${S.jopen ? `<div class="ams-jlist">${S.vi.map(jRow).join('')}</div>` : ''}</div>
    <div class="ams-card ams-result" id="rs"></div>
    <label class="ams-mv" style="max-width:none">ملاحظات<textarea id="nt" rows="2"></textarea></label>
    ${photoPicker()}
    <button class="ams-btn big" id="sub">حفظ الفحص</button>`;
  const ph = []; photoBind(ck, ph);
  const counts = () => {
    const sh = shorts();
    ck.querySelector('#jcnt').textContent = `(${S.vi.length - sh} من ${S.vi.length})`;
    ck.querySelector('#jshort').textContent = sh ? 'النواقص: ' + S.vi.filter((q) => !isOk(q.state)).map((q) => itemName(q)).slice(0, 10).join('، ') : 'مفيش نواقص';
    ck.querySelector('#jans').innerHTML = stateBadge(sh ? 'غير موجود' : 'موجود');
    const c = inspCalc(ans, sh);
    ck.querySelector('#rs').innerHTML = `<h3>النتيجة المتوقعة: ${badge(c.status)}</h3>${c.why.length ? `<ul>${c.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="muted">كل البنود نعم</p>'}`;
  };
  counts();
  ck.querySelectorAll('[data-y]').forEach((b) => b.onclick = () => { ans[b.dataset.y] = 'نعم'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.y ? 'ony' : ''); counts(); });
  ck.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { ans[b.dataset.n] = 'لا'; const row = b.closest('.yn'); row.querySelectorAll('button').forEach((x2) => x2.className = x2.dataset.n ? 'onn' : ''); counts(); });
  ck.querySelector('#jtog').onclick = () => { S.jopen = S.jopen ? 0 : 1; inspectV(v); };
  ck.querySelectorAll('[data-js]').forEach((b) => b.onclick = async () => {
    const id = b.dataset.js, val = b.dataset.v;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ state: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر الحفظ: ' + error.message);
    row.state = val; row.checked_on = today();
    const jr = ck.querySelector(`[data-jr="${id}"]`);
    jr.querySelectorAll('[data-js]').forEach((bb) => { bb.className = bb.dataset.v === val ? (isOk(val) ? 'ony' : 'onn') : ''; });
    counts();
  });
  ck.querySelectorAll('[data-je]').forEach((inp) => inp.onchange = async () => {
    const id = inp.dataset.je, val = inp.value || null;
    const row = S.vi.find((q) => q.id === id); if (!row) return;
    const { error } = await sb.from('vehicle_items').update({ expiry: val, checked_on: today(), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast('تعذر حفظ الصلاحية: ' + error.message);
    row.expiry = val; row.checked_on = today(); toast('تم حفظ تاريخ الصلاحية');
  });
  ck.querySelector('#sub').onclick = async () => {
    const sh = shorts(); const c = inspCalc(ans, sh);
    const btn = ck.querySelector('#sub'); btn.disabled = true;
    const itemsAns = {};
    INSP7.forEach((i) => { itemsAns[i.id] = i.jard ? (sh ? 'لا' : 'نعم') : (ans[i.id] || 'نعم'); });
    const snap = S.vi.map((q) => ({ name: itemName(q), state: q.state, qty: q.qty, expiry: q.expiry }));
    const notes = (ck.querySelector('#nt').value || '').trim();
    const { data: ins, error } = await sb.from('inspections').insert({ vehicle_id: x.id, kind: 'handover', inspector: S.me.id, items: itemsAns, result: c.status, notes: notes + (sh ? (notes ? ' | ' : '') + 'نواقص: ' + sh + ' صنف' : ''), jard: snap }).select().single();
    if (error) { btn.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
    if (ph.length) { btn.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('inspection', ins.id, ph); toast(n ? `تم حفظ الفحص ورفع ${n} صورة` : 'تم حفظ الفحص، لكن الصور لم ترفع'); } else toast('تم حفظ الفحص');
    S.ans = {}; S.ivSel = ''; S.jopen = 0; await loadAll(); S.page = 'vehicles'; render();
  };
}

const emptyCard = (t, sub, act) => `<div class="ams-card empty-card"><div class="eic">🔍</div><b>${t}</b><p class="muted">${sub}</p>${act || ''}</div>`;
function editStaff(p, after) {
 const pv = privOf(p.id); const canRole = ['gm', 'ceo'].includes(S.me.role);
 const m = modal(`<h3>تعديل بيانات ${esc(p.full_name || p.username)}</h3><div class="ams-form2">
  <label>الاسم<input id="ef" value="${esc(p.full_name || '')}"></label>
  <label>رقم الهاتف<input id="ep" value="${esc(pv.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></label>
  <label>الرقم القومي<input id="ei" value="${esc(pv.national_id || '')}" inputmode="numeric" placeholder="14 رقم"></label>
  ${canRole ? `<label>الوظيفة<select id="er">${['nurse', 'doctor', 'driver'].map((r) => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label>` : ''}
  <label>البريمة<select id="es"><option value="">بدون بريمة</option>${S.sites.map((x) => `<option value="${x.id}" ${p.site_id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
 </div><p class="muted">رقم الهاتف والرقم القومي بيشوفهم المدير العام ومدير عام الشركة ومدير قسم الموظف بس.</p>
 <div class="ams-row" style="margin-top:12px"><button class="ams-btn" id="eok">حفظ</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#eok').onclick = async () => {
  const name = m.querySelector('#ef').value.trim(); if (!name) return toast('اكتب الاسم');
  const b = m.querySelector('#eok'); b.disabled = true;
  const up = { full_name: name, site_id: m.querySelector('#es').value || null }; if (canRole) up.role = m.querySelector('#er').value;
  const { error } = await sb.from('profiles').update(up).eq('id', p.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  const { error: e2 } = await sb.from('staff_private').upsert({ profile_id: p.id, phone: m.querySelector('#ep').value.trim() || null, national_id: m.querySelector('#ei').value.trim() || null, updated_at: new Date().toISOString() });
  if (e2) { b.disabled = false; return toast('تعذر حفظ الهاتف والرقم القومي: ' + e2.message); }
  m.remove(); toast('تم الحفظ'); await loadAll(); after();
 };
}
const staffLine = (p) => `<p class="muted">📞 ${esc(privOf(p.id).phone || 'غير مسجل')} · 🆔 ${esc(privOf(p.id).national_id || 'غير مسجل')}</p>`;

function teamV(v) {
 const all = S.staff || [];
 const isMgr = (p) => ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(p.role);
 const cur = S.teamTab || 'all', q = S.teamQ || '';
 const cnt = (r) => all.filter((p) => p.role === r).length;
 const canEdit = ['gm', 'ceo'].includes(S.me.role);
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = all.filter((p) => {
  if (cur === 'mgr') { if (!isMgr(p)) return false; } else if (cur !== 'all' && p.role !== cur) return false;
  return !q || hitQ(q, ...hay(p));
 }).sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || ''), 'ar'));
 const tabs = [['all', 'الكل'], ['doctor', 'الأطباء'], ['nurse', 'التمريض'], ['driver', 'السائقين'], ['mgr', 'الإدارة']];
 v.innerHTML = `<h2 class="ams-h">الموظفون (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">👨‍⚕️ الأطباء <b>${cnt('doctor')}</b></div>
  <div class="team-chip">💉 التمريض <b>${cnt('nurse')}</b></div>
  <div class="team-chip">🚑 السائقون <b>${cnt('driver')}</b></div>
  <div class="team-chip">🗂️ الإدارة <b>${all.filter(isMgr).length}</b></div>
 </div>
 <div class="team-tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${cur === k ? 'on' : ''}">${t}</button>`).join('')}</div>
 <div class="ams-filters" style="grid-template-columns:1fr"><input id="tq" placeholder="بحث بالاسم أو الرقم الوظيفي أو الهاتف أو الرقم القومي" value="${esc(S.teamQ || '')}"><span id="tbusy" class="muted" style="font-size:12px"></span></div>
 ${canEdit ? `<div class="ams-card"><h3>إضافة مستخدم جديد</h3><div class="ams-form2">
   <label>الوظيفة<select id="nr"><option value="doctor">طبيب</option><option value="nurse">ممرض</option><option value="driver">سائق</option></select></label>
   <label>الاسم<input id="nn" placeholder="اسم الموظف"></label>
   <label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label>
   <label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label>
   <label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label>
   <label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
   <button class="ams-btn" id="na">إنشاء الحساب</button></div>
   <p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور يظهران مرة واحدة بعد الإنشاء، سلمهما للموظف.</p></div>
   <div class="ams-card"><h3>استيراد الموظفين من ملف</h3><p class="muted">ارفع ملف Excel أو CSV فيه الأسماء والوظائف (وكمان الهاتف والرقم القومي والبريمة لو موجودين). هتشوف مراجعة لكل صف قبل إنشاء أي حساب، والصفوف اللي فيها مشكلة مش هتتنشئ. والبريمة اللي مش موجودة بتتعمل تلقائي.</p><div class="ams-form2"><label>الملف<input type="file" id="impfile" accept=".xlsx,.xls,.csv"></label><button class="ams-btn" id="impgo">مراجعة الملف</button></div><p class="muted">بعد الإنشاء هينزل ملف فيه الرقم الوظيفي وكلمة المرور لكل واحد، وكلمات المرور مش هتظهر على الشاشة.</p></div>` : ''}
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name || p.username)}</b><span class="ams-badge ams-pend">${ROLE[p.role] || p.role}</span></div>
   <p class="muted">الرقم الوظيفي (للدخول): <span class="ams-code">${esc(p.username || '')}</span></p>
   ${staffLine(p)}
   <p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}${crewOf(p) ? ' · 🚑 ' + esc(crewOf(p)) : ''}</p>
   ${canEdit && !isMgr(p) ? `<div class="ams-row" style="margin-top:6px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:170px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select data-pr="${p.id}" style="max-width:130px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="nurse" ${p.role === 'nurse' ? 'selected' : ''}>ممرض</option><option value="doctor" ${p.role === 'doctor' ? 'selected' : ''}>طبيب</option><option value="driver" ${p.role === 'driver' ? 'selected' : ''}>سائق</option></select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">كلمة مرور جديدة</button><button class="ams-btn sm ghost" data-arch="staff" data-id="${p.id}">🗄️ إيقاف</button></div>` : ''}
 </div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم وظيفي أو رقم هاتف.', '<button class="ams-btn sm ghost" id="tclear">مسح البحث</button>') : emptyCard('مفيش حد في القسم ده', 'اختار قسم تاني من فوق، أو ضيف موظف جديد من الخانة اللي فوق.'))}</div>`;
 v.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.teamTab = b.dataset.t; teamV(v); });
 const tgo = debounce((val, pos) => { S.teamQ = val; teamV(v); const n = $('#tq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#tq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#tbusy'); if (b) b.textContent = 'بيدور...'; tgo(val, pos); };
 if ($('#tclear')) $('#tclear').onclick = () => { S.teamQ = ''; teamV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم تحديث البريمة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-pr]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ role: s.value }).eq('id', s.dataset.pr); if (error) return toast('تعذر تغيير الوظيفة: ' + error.message); toast('تم تغيير الوظيفة'); await loadAll(); teamV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(all.find((x) => x.id === b.dataset.ed), () => teamV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم إنشاء الحساب</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمهما للموظف الآن.</p><button class="ams-btn" data-close="1">تم</button>`);
 if ($('#impgo')) $('#impgo').onclick = async () => { const f = $('#impfile').files[0]; if (!f) return toast('اختار ملف الأول'); $('#impgo').disabled = true; try { await openImport({ file: f, sites: S.sites, staff: S.staff, modal, toast, onDone: async () => { await loadAll(); teamV(v); } }); } catch (e) { toast('تعذر قراءة الملف: ' + e.message); } finally { const b = $('#impgo'); if (b) b.disabled = false; } };
 if ($('#na')) $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { show(await call({ action: 'create', role: $('#nr').value, full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() })); await loadAll(); teamV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

function staffV(v) {
 const roles = MANAGES[S.me.role]; const f = S.siteSel; const mine = S.staff.filter((p) => roles.includes(p.role));
 const q = (S.staffQ || '').toLowerCase();
 const hay = (p) => [p.full_name, p.username, privOf(p.id).phone, privOf(p.id).national_id];
 const list = mine.filter((p) => (!f || p.site_id === f) && (!q || hitQ(q, ...hay(p))));
 v.innerHTML = `<h2 class="ams-h">الفريق (${mine.length})</h2><div class="ams-card"><h3>إضافة فرد جديد</h3><div class="ams-form2">${roles.length > 1 ? `<label>الوظيفة<select id="nr">${roles.map((r) => `<option value="${r}">${ROLE[r]}</option>`).join('')}</select></label>` : ''}<label>الاسم<input id="nn" placeholder="اسم الفرد"></label><label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label><label>رقم الهاتف<input id="np" inputmode="tel" placeholder="01xxxxxxxxx"></label><label>الرقم القومي<input id="ni" inputmode="numeric" placeholder="14 رقم"></label><label>البريمة<select id="ns"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><button class="ams-btn" id="na">إنشاء حساب</button></div><p class="muted">الاسم والرقم الوظيفي والهاتف والرقم القومي بيتسجلوا مع بعض. الرقم الوظيفي وكلمة المرور تظهران مرة واحدة بعد الإنشاء، سلمهما للفرد.</p></div>
 <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="fl"><option value="">كل البريمات</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><input id="sq" placeholder="بحث بالاسم أو الهاتف أو الرقم القومي" value="${esc(S.staffQ || '')}"></div>
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name)} <span class="ams-code">${esc(p.username)}</span></b><span class="muted">${ROLE[p.role]}</span></div>${staffLine(p)}<p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون بريمة')}</p><div class="ams-row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><select data-pa="${p.id}" style="max-width:200px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button class="ams-btn sm ghost" data-ed="${p.id}">تعديل البيانات</button><button class="ams-btn sm ghost" data-rp="${p.id}">إعادة تعيين كلمة المرور</button></div></div>`).join('') || (q ? emptyCard('مفيش نتائج للبحث', 'جرّب اسم تاني أو رقم هاتف أو رقم قومي.', '<button class="ams-btn sm ghost" id="sclear">مسح البحث</button>') : emptyCard('مفيش أفراد لسه', 'ضيف أول فرد من الخانة اللي فوق، واختار له بريمة.'))}</div>`;
 $('#fl').onchange = (e) => { S.siteSel = e.target.value; staffV(v); };
 const sgo = debounce((val, pos) => { S.staffQ = val; staffV(v); const n = $('#sq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 $('#sq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#sbusy'); if (b) b.textContent = 'بيدور...'; sgo(val, pos); };
 if ($('#sclear')) $('#sclear').onclick = () => { S.staffQ = ''; staffV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم نقل الفرد'); await loadAll(); staffV(v); });
 v.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => editStaff(mine.find((x) => x.id === b.dataset.ed), () => staffV(v)));
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم بنجاح</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمها للفرد الآن. لن تظهر مرة أخرى.</p><button class="ams-btn" data-close="1">تم</button>`);
 $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { const j = await call({ action: 'create', role: $('#nr') ? $('#nr').value : roles[0], full_name: n, site_id: $('#ns').value || null, username: emp, phone: $('#np').value.trim(), national_id: $('#ni').value.trim() }); show(j); await loadAll(); staffV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

const vName = (id) => (S.vehicles.find((x) => x.id === id) || {}).name || '';
const TA = 'width:100%;font:inherit;padding:10px;border:1px solid #c8d5ea;border-radius:10px;margin-top:6px;box-sizing:border-box';
const caseField = (k, x) => `<p class="muted" style="margin:4px 0"><b>${k}:</b> ${esc(x)}</p>`;
function caseDetailHTML(c) {
 const f = [caseField('اسم الحالة', c.case_name)];
 if (c.national_id) f.push(caseField('الرقم القومي', c.national_id));
 if (c.phone) f.push(caseField('رقم الجوال', c.phone));
 if (c.age) f.push(caseField('السن', c.age));
 if (c.sex) f.push(caseField('النوع', c.sex === 'male' ? 'ذكر' : c.sex === 'female' ? 'أنثى' : c.sex));
 if (c.description) f.push(caseField('وصف الحالة', c.description));
 if (c.diagnosis) f.push(caseField('التشخيص', c.diagnosis));
 if (c.meds) f.push(caseField('الأدوية المصروفة', c.meds));
 if (c.final_report) f.push(caseField('التقرير النهائي', c.final_report));
 f.push(caseField('التاريخ', new Date(c.created_at).toLocaleString('ar-EG')));
 f.push(caseField('البريمة', siteName(c.site_id)));
 if (c.vehicle_id) f.push(caseField('السيارة', vName(c.vehicle_id)));
 return f.join('');
}
const unreadCases = () => (S.cases || []).filter((c) => !(S.reads || new Set()).has(c.id));
async function markCaseRead(id) {
 if (!id) return;
 S.reads = S.reads || new Set();
 if (S.reads.has(id)) return;
 S.reads.add(id);
 const { error } = await sb.from('case_reads').insert({ profile_id: S.me.id, case_id: id });
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعار: ' + error.message);
}
async function markAllCasesRead() {
 const list = unreadCases();
 if (!list.length) return;
 S.reads = S.reads || new Set();
 list.forEach((c) => S.reads.add(c.id));
 const { error } = await sb.from('case_reads').insert(list.map((c) => ({ profile_id: S.me.id, case_id: c.id })));
 if (error && !/duplicate|unique/i.test(error.message || '')) toast('تعذر تحديث الإشعارات: ' + error.message);
}

const VAPID_PUB = 'BLsLHMWYLLuQ3n3lBMeILLp63zNnst2LsC_Nup5oV0OmIbDVtveL9vnXuYRuEIOAb37xeawedk9LgmOToRLgT8E';
const pushSupported = () => ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const b64ToU8 = (s) => { const pad = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
async function pushReg() { try { return await navigator.serviceWorker.ready; } catch (e) { return null; } }
async function pushState() {
 if (!pushSupported()) return 'unsupported';
 if (Notification.permission === 'denied') return 'denied';
 const reg = await pushReg(); if (!reg) return 'unsupported';
 const sub = await reg.pushManager.getSubscription();
 return (Notification.permission === 'granted' && sub) ? 'on' : 'off';
}
async function enablePush() {
 if (!pushSupported()) return toast('المتصفح ده مش بيدعم الإشعارات');
 const perm = await Notification.requestPermission();
 if (perm !== 'granted') return toast('لازم تسمح بالإشعارات من إعدادات المتصفح');
 const reg = await pushReg(); if (!reg) return toast('الإشعارات مش متاحة دلوقتي');
 let sub = await reg.pushManager.getSubscription();
 if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUB) });
 const j = sub.toJSON();
 const { error } = await sb.from('push_subscriptions').upsert({ profile_id: S.me.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: (navigator.userAgent || '').slice(0, 200) }, { onConflict: 'endpoint' });
 if (error) return toast('تعذر تفعيل الإشعارات: ' + error.message);
 S.pushSt = 'on'; toast('تم تفعيل الإشعارات على الجهاز ده'); render();
}
async function disablePush() {
 const reg = await pushReg(); if (!reg) return;
 const sub = await reg.pushManager.getSubscription();
 if (sub) { const ep = sub.endpoint; await sb.from('push_subscriptions').delete().eq('endpoint', ep); await sub.unsubscribe(); }
 S.pushSt = 'off'; toast('تم إيقاف الإشعارات على الجهاز ده'); render();
}
function pushCard() {
 const st = S.pushSt || 'off';
 if (st === 'on') return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات مفعّلة</h3><button class="ams-btn sm ghost" id="pushoff">إيقاف</button></div><p class="muted">هيوصلك إشعار على الجهاز ده أول ما تتحفظ حالة جديدة.</p></div>`;
 if (st === 'unsupported') return `<div class="ams-card push-card"><h3>🔔 الإشعارات</h3><p class="muted">المتصفح ده مش بيدعم الإشعارات. افتح التطبيق من كروم أو سفاري على الموبايل.</p></div>`;
 if (st === 'denied') return `<div class="ams-card push-card"><h3>🔔 الإشعارات مقفولة</h3><p class="muted">انت رفضت الإشعارات قبل كده. افتح إعدادات الموقع في المتصفح واسمح بالإشعارات، وبعدها ارجع هنا.</p></div>`;
 if (isIOS() && !isStandalone()) return `<div class="ams-card push-card"><h3>🔔 الإشعارات على الآيفون</h3><p class="muted">لازم تضيف التطبيق للشاشة الرئيسية الأول: من سفاري اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من الأيقونة الجديدة واضغط «تفعيل الإشعارات».</p></div>`;
 return `<div class="ams-card push-card"><div class="ams-row"><h3>🔔 الإشعارات</h3><button class="ams-btn sm" id="pushon">تفعيل الإشعارات</button></div><p class="muted">فعّل الإشعارات عشان يوصلك تنبيه بصوت على الموبايل أول ما تتحفظ حالة جديدة، حتى لو التطبيق مقفول. الإشعار مافيهوش بيانات مريض.</p></div>`;
}
function bindPush(v) {
 const on = v.querySelector('#pushon'); if (on) on.onclick = () => { on.disabled = true; enablePush().finally(() => { on.disabled = false; }); };
 const off = v.querySelector('#pushoff'); if (off) off.onclick = () => { off.disabled = true; disablePush().finally(() => { off.disabled = false; }); };
}
async function notifyCase(id) { try { await sb.functions.invoke('send-push', { body: { case_id: id } }); } catch (e) { } }
function notifCard() {
 const list = unreadCases();
 if (!list.length) return '';
 const rows = list.slice(0, 8).map((c) => `<div class="notif-row"><div class="notif-main"><b>حالة جديدة #${esc(c.case_no)}</b><span class="muted">📍 ${esc(siteName(c.site_id || (S.vehicles.find((v) => v.id === c.vehicle_id) || {}).site_id))}${c.vehicle_id ? ' · 🚑 ' + esc(vName(c.vehicle_id)) : ''}</span><small class="muted">${fmt(c.created_at)}${c.created_by ? ' · سجّلها ' + esc(staffName(c.created_by) || 'موظف') : ''}</small></div><button class="ams-btn sm" data-nc="${c.id}">عرض</button></div>`).join('');
 return `<div class="ams-card notif-card"><div class="ams-row"><h3>🔔 إشعارات <span class="notif-badge">${list.length}</span></h3><button class="ams-btn sm ghost" id="nreadall">تحديد الكل كمقروء</button></div><p class="muted">فيه ${list.length} حالة جديدة محتاجة مراجعتك. الإشعار مافيهوش بيانات مريض، افتح الحالة عشان تشوف التفاصيل.</p>${rows}${list.length > 8 ? `<p class="muted">وفيه ${list.length - 8} كمان في تبويب الحالات</p>` : ''}</div>`;
}
function bindNotif(v) {
 v.querySelectorAll('[data-nc]').forEach((b) => b.onclick = async () => { const c = (S.cases || []).find((x) => x.id === b.dataset.nc); if (!c) return; await markCaseRead(c.id); openCase(c); render(); });
 const all = v.querySelector('#nreadall');
 if (all) all.onclick = async () => { await markAllCasesRead(); toast('تم تحديد الإشعارات كمقروءة'); render(); };
}
function openCase(c) {
 markCaseRead(c.id);
 const canClose = c.status === 'open' && (['gm', 'ceo'].includes(S.me.role) || c.created_by === S.me.id);
 const m = modal(`<h3>حالة #${c.case_no}</h3><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span>${caseDetailHTML(c)}${canClose ? `<label>التقرير النهائي<textarea id="fr" rows="4" style="${TA}"></textarea></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="closec">إغلاق الحالة</button></div>` : ''}<div id="phg"></div><div class="ams-row" style="margin-top:10px"><button class="ams-btn ghost" data-close="1">إغلاق النافذة</button></div>`);
 photoGalleryInto(m.querySelector('#phg'), 'case', c.id);
 if (canClose) m.querySelector('#closec').onclick = async () => {
  const fr = m.querySelector('#fr').value.trim();
  if (!fr) return toast('اكتب التقرير النهائي');
  const b = m.querySelector('#closec'); b.disabled = true;
  const { error } = await sb.from('cases').update({ status: 'closed', final_report: fr, closed_at: new Date().toISOString() }).eq('id', c.id);
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  m.remove(); toast('تم إغلاق الحالة'); await loadAll(); render();
 };
}
function newCase() {
 const mySite = S.me.site_id || '';
 const canPick = ['gm', 'ceo'].includes(S.me.role);
 const vehOf = (siteId) => S.vehicles.filter((x) => !siteId || x.site_id === siteId);
 const vopts = (siteId) => vehOf(siteId).map((x) => `<option value="${x.id}">${esc(x.name)}${x.plate ? ' - ' + esc(x.plate) : ''}</option>`).join('');
 const m = modal(`<h3>حالة جديدة</h3><div class="ams-form2">
  <label>اسم الحالة<input id="cn"></label>
  <label>الرقم القومي<input id="cid" inputmode="numeric"></label>
  <label>رقم الجوال<input id="cph" inputmode="tel"></label>
  <label>السن<input id="ca" type="number" min="0" max="130"></label>
  <label>النوع<select id="cs"><option value="">غير محدد</option><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
  ${canPick ? `<label>البريمة<select id="csite"><option value="">بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${mySite === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
  <label>السيارة<select id="cv"><option value="">بدون</option>${vopts(mySite)}</select></label>
 </div>
 <label>وصف الحالة<textarea id="cd" rows="3" style="${TA}"></textarea></label>
 <label>التشخيص أثناء النقل<textarea id="cdx" rows="2" style="${TA}"></textarea></label>
 <label>الأدوية المصروفة<textarea id="cm" rows="2" style="${TA}"></textarea></label>
 <p class="muted">الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة ومديري البريمة والمدير العام، ومش بيظهروا في التقارير.</p>
 ${photoPicker()}
 <div class="ams-row" style="margin-top:10px"><button class="ams-btn" id="csave">حفظ الحالة</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 if (canPick && m.querySelector('#csite')) m.querySelector('#csite').onchange = (e) => { const cv = m.querySelector('#cv'); cv.innerHTML = '<option value="">بدون</option>' + vopts(e.target.value); };
 const ph = []; photoBind(m, ph);
 m.querySelector('#csave').onclick = async () => {
  const name = m.querySelector('#cn').value.trim();
  if (!name) return toast('اكتب اسم الحالة');
  const age = m.querySelector('#ca').value, b = m.querySelector('#csave'); b.disabled = true;
  const site = canPick ? (m.querySelector('#csite') ? m.querySelector('#csite').value : mySite) : mySite;
  const row = { case_name: name, national_id: m.querySelector('#cid').value.trim() || null, phone: m.querySelector('#cph').value.trim() || null, age: age ? Number(age) : null, sex: m.querySelector('#cs').value || null, vehicle_id: m.querySelector('#cv').value || null, description: m.querySelector('#cd').value.trim() || null, diagnosis: m.querySelector('#cdx').value.trim() || null, meds: m.querySelector('#cm').value.trim() || null, site_id: site || null, created_by: S.me.id };
  const { data: ins, error } = await sb.from('cases').insert(row).select().single();
  if (error) { b.disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  notifyCase(ins.id);
  if (ph.length) { b.textContent = 'جاري رفع الصور...'; const n = await uploadPhotos('case', ins.id, ph); toast(n ? `تم تسجيل الحالة ورفع ${n} صورة` : 'تم تسجيل الحالة، لكن الصور لم ترفع'); } else toast('تم تسجيل الحالة');
  m.remove(); await loadAll(); render();
 };
}

function casesV(v) {
 const q = S.caseQ || '', fl = S.caseFilter || 'all', all = S.cases || [];
 const list = all.filter((c) => (fl === 'all' || c.status === fl) && (!q || hitQ(q, c.case_name, c.national_id, c.phone, c.case_no)));
 const canAdd = ['nurse', 'doctor', 'gm', 'ceo'].includes(S.me.role);
 const open = all.filter((c) => c.status === 'open').length;
 const now = new Date(), ym = now.toISOString().slice(0, 7), ys = String(now.getFullYear());
 const monthN = all.filter((c) => String(c.created_at || '').slice(0, 7) === ym).length;
 const yearN = all.filter((c) => String(c.created_at || '').slice(0, 4) === ys).length;
 const years = Array.from(new Set(all.map((c) => String(c.created_at || '').slice(0, 4)).filter((x) => x.length === 4)));
 if (!years.includes(ys)) years.push(ys);
 const yr = String(S.caseYear || ys);
 const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const rows = months.map((mn, i) => {
  const mm = String(i + 1).padStart(2, '0'), inM = all.filter((c) => String(c.created_at || '').slice(0, 7) === yr + '-' + mm);
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${mn}</span><span><b>${inM.length}</b> حالة · ${inM.filter((c) => c.status === 'closed').length} مغلقة</span></div>`;
 }).join('');
 const yearTotal = all.filter((c) => String(c.created_at || '').slice(0, 4) === yr).length;
 v.innerHTML = `<h2 class="ams-h">الحالات (${all.length})</h2>
 <div class="team-chips">
  <div class="team-chip">🩺 الإجمالي <b>${all.length}</b></div>
  <div class="team-chip">🔓 مفتوحة <b>${open}</b></div>
  <div class="team-chip">✅ مغلقة <b>${all.length - open}</b></div>
  <div class="team-chip">📅 هذا الشهر <b>${monthN}</b></div>
 </div>
 <div class="ams-filters" style="grid-template-columns:2fr 1fr auto"><input id="cq" placeholder="بحث بالاسم أو رقم الحالة أو الرقم القومي" value="${esc(S.caseQ || '')}"><span id="cbusy" class="muted" style="font-size:12px"></span><select id="cf"><option value="all" ${fl === 'all' ? 'selected' : ''}>كل الحالات</option><option value="open" ${fl === 'open' ? 'selected' : ''}>مفتوحة</option><option value="closed" ${fl === 'closed' ? 'selected' : ''}>مغلقة</option></select>${canAdd ? '<button class="ams-btn" id="cnew">+ حالة جديدة</button>' : '<span></span>'}</div>
 ${list.length ? list.map((c) => `<div class="ams-card"><div class="ams-row"><b>#${c.case_no} · ${esc(c.case_name)}</b><span class="ams-badge ${c.status === 'closed' ? 'ams-ready' : 'ams-warn'}">${c.status === 'closed' ? 'مغلقة' : 'مفتوحة'}</span></div><p class="muted">${fmt(c.created_at)} · ${esc(siteName(c.site_id))}${c.vehicle_id ? ' · ' + esc(vName(c.vehicle_id)) : ''}${c.created_by ? ' · بواسطة ' + esc(staffName(c.created_by) || '—') : ''}</p><div class="ams-row" style="margin-top:8px"><button class="ams-btn sm" data-oc="${c.id}">عرض الحالة</button></div></div>`).join('') : '<div class="ams-card muted">لا توجد حالات مطابقة</div>'}
 ${repCard(yr, years, ys)}`;
 const cgo = debounce((val, pos) => { S.caseQ = val; casesV(v); const n = $('#cq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
 if ($('#cq')) $('#cq').oninput = (e) => { const val = e.target.value, pos = e.target.selectionStart; const b = $('#cbusy'); if (b) b.textContent = 'بيدور...'; cgo(val, pos); };
 if ($('#cf')) $('#cf').onchange = (e) => { S.caseFilter = e.target.value; casesV(v); };
 if ($('#cy')) $('#cy').onchange = (e) => { S.caseYear = e.target.value; S.repMonth = 'all'; casesV(v); };
 if ($('#cm')) $('#cm').onchange = (e) => { S.repMonth = e.target.value; casesV(v); };
 if ($('#cnew')) $('#cnew').onclick = () => newCase();
 v.querySelectorAll('[data-oc]').forEach((b) => b.onclick = () => { const c = all.find((x) => x.id === b.dataset.oc); if (c) openCase(c); });
}

function repCard(yr, years, ys) {
 const mgr = ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(S.me.role);
 const all = S.cases || [], flt = S.faults || [], ins = S.insp || [], veh = S.vehicles || [], sites = S.sites || [];
 const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const sel = S.repMonth || 'all';
 const siteOf = (vid) => { const v = veh.find((x) => x.id === vid); return v ? v.site_id : null; };
 const cSite = (c) => c.site_id || siteOf(c.vehicle_id);
 const inP = (iso, p) => !!iso && String(iso).slice(0, p.length) === p;
 const cnt = (arr, get, p) => arr.filter((x) => inP(get(x), p)).length;
 const mrow = MON.map((mn, i) => {
  const p = yr + '-' + String(i + 1).padStart(2, '0'), on = sel === p;
  return `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0;${on ? 'background:#eef4ff;border-radius:8px' : ''}"><span><b>${mn}</b></span><span style="font-size:12px">حالات <b>${cnt(all, (c) => c.created_at, p)}</b> · مغلقة <b>${cnt(all, (c) => c.closed_at, p)}</b>${mgr ? ` · أعطال <b>${cnt(flt, (f) => f.created_at, p)}</b> · إصلاح <b>${cnt(flt, (f) => f.resolved_at, p)}</b> · فحوصات <b>${cnt(ins, (i) => i.created_at, p)}</b>` : ''}</span></div>`;
 }).join('');
 const per = sel === 'all' ? yr : sel;
 const rowsSite = sites.map((s) => {
  const cs = all.filter((c) => cSite(c) === s.id && inP(c.created_at, per));
  const fs = flt.filter((f) => siteOf(f.vehicle_id) === s.id && inP(f.created_at, per));
  const is = ins.filter((i) => siteOf(i.vehicle_id) === s.id && inP(i.created_at, per));
  const vs = veh.filter((v) => v.site_id === s.id);
  return { n: s.name, cs: cs.length, cc: cs.filter((c) => c.status === 'closed').length, fs: fs.length, fr: fs.filter((f) => f.status === 'resolved').length, is: is.length, vr: vs.filter((v) => v.status === 'READY').length, vt: vs.length };
 });
 const tot = rowsSite.reduce((a, r) => ({ cs: a.cs + r.cs, cc: a.cc + r.cc, fs: a.fs + r.fs, fr: a.fr + r.fr, is: a.is + r.is, vr: a.vr + r.vr, vt: a.vt + r.vt }), { cs: 0, cc: 0, fs: 0, fr: 0, is: 0, vr: 0, vt: 0 });
 const line = (t, r, bold) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:6px 0"><span>${bold ? '<b>' + t + '</b>' : t}</span><span style="font-size:12px">حالات <b>${r.cs}</b> (${r.cc} مغلقة) · أعطال <b>${r.fs}</b> (${r.fr} تم إصلاحها) · فحوصات <b>${r.is}</b> · جاهزية <b>${r.vt ? Math.round(r.vr / r.vt * 100) : 0}%</b></span></div>`;
 const perName = sel === 'all' ? 'سنة ' + yr : MON[Number(sel.slice(5, 7)) - 1] + ' ' + yr;
 return `<div class="ams-card"><h3>التقرير الشهري والسنوي</h3>
  <div class="ams-filters" style="grid-template-columns:1fr 1fr"><select id="cy">${years.sort().reverse().map((y) => `<option value="${y}" ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select><select id="cm"><option value="all" ${sel === 'all' ? 'selected' : ''}>كل سنة ${yr}</option>${MON.map((mn, i) => { const p = yr + '-' + String(i + 1).padStart(2, '0'); return `<option value="${p}" ${sel === p ? 'selected' : ''}>${mn} ${yr}</option>`; }).join('')}</select></div>
  <div style="margin-top:10px">${mrow}</div>
  ${mgr ? `<h3 style="margin-top:14px">تفصيل ${perName} حسب البريمة</h3>${rowsSite.map((r) => line(esc(r.n), r)).join('')}${line('الإجمالي', tot, true)}
   <p class="muted" style="margin-top:8px">من غير أي بيانات مرضى: أسماء وأرقام المرضى مش بتظهر في التقرير خالص.</p>
   <p class="muted" style="margin-top:4px">الجاهزية محسوبة على حالة السيارات دلوقتي، مش على آخر يوم في الفترة.</p>` : ''}
  <p class="muted" style="margin-top:8px">إجمالي ${yr}: <b>${cnt(all, (c) => c.created_at, yr)}</b> حالة · إجمالي ${ys}: <b>${cnt(all, (c) => c.created_at, ys)}</b> حالة</p></div>`;
}

function crewV(v) {
 const veh = S.vehicles, f = S.crewRig || '';
 const list = veh.filter((x) => !f || (f === 'none' ? !x.site_id : x.site_id === f));
 const miss = veh.filter((x) => !crewFull(x)).length;
 const rigSum = [...S.sites.map((s2) => ({ id: s2.id, name: s2.name })), { id: '', name: 'بدون بريمة' }].map((rg) => {
  const vs2 = veh.filter((x) => (rg.id ? x.site_id === rg.id : !x.site_id));
  if (!vs2.length) return '';
  const names = (k) => [...new Set(vs2.map((x) => staffName(x[k + '_id'])).filter(Boolean))].join('، ') || '—';
  return '<div style="border-top:1px solid #eef3fa;padding:6px 0"><b>' + esc(rg.name) + '</b> <span class="muted">(' + vs2.length + ' سيارة)</span><p class="muted">💉 ' + esc(names('nurse')) + '<br>👨‍⚕️ ' + esc(names('doctor')) + '<br>🚑 ' + esc(names('driver')) + '</p></div>';
 }).join('');
 const state = (x) => crewFull(x) ? '✅ الطاقم كامل' : '⚠️ ناقص: ' + CREW_KEYS.filter((k) => !x[k + '_id']).map((k) => CREW_AR[k]).join(' · ');
 v.innerHTML = `<h2 class="ams-h">طواقم السيارات (${veh.length})</h2>
 <div class="ams-filters" style="grid-template-columns:1fr"><select id="cr"><option value="">كل البريمات</option><option value="none" ${f === 'none' ? 'selected' : ''}>بدون بريمة</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
 <div class="ams-card"><h3>كيف تحدد الطاقم</h3><p class="muted">لكل سيارة اختار الممرض والطبيب والسائق من القوائم. الحفظ بيحصل لوحده أول ما تختار، مفيش زرار حفظ. الأسماء اللي على نفس بريمة السيارة بتظهر الأول.</p><p class="${miss ? 'crew-warn' : 'crew-ok'}">${miss ? `⚠️ ${miss} سيارة طاقمها لسه ناقص` : '✅ كل السيارات طاقمها مكتمل'}</p></div>
 <div class="ams-card"><h3>الطاقم على كل بريمة</h3>${rigSum || '<p class="muted">لا بيانات</p>'}</div>
 <div class="crew-list">${list.map((x) => `<div class="ams-card crew-card"><div class="ams-row"><b>${esc(x.name)}</b><span class="muted">${esc(siteName(x.site_id))}</span></div><div class="ams-form2" style="margin-top:10px">${crewSel('nurse', x.nurse_id, 'n_' + x.id, x.site_id)}${crewSel('doctor', x.doctor_id, 'd_' + x.id, x.site_id)}${crewSel('driver', x.driver_id, 'r_' + x.id, x.site_id)}</div><p class="crew-state" data-st="${x.id}">${state(x)}</p></div>`).join('') || '<div class="ams-card muted">لا سيارات في هذا البريمة</div>'}</div>`;
 $('#cr').onchange = (e) => { S.crewRig = e.target.value; crewV(v); };
 const save = async (x, patch) => {
  const { error } = await sb.from('vehicles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', x.id);
  if (error) return toast('تعذر الحفظ: ' + error.message);
  Object.assign(x, patch);
  const st = v.querySelector(`[data-st="${x.id}"]`); if (st) st.textContent = state(x);
  toast('تم الحفظ');
 };
 list.forEach((x) => { [['nurse', 'n_'], ['doctor', 'd_'], ['driver', 'r_']].forEach(([k, pre]) => { const el = v.querySelector('#' + pre + x.id); if (el) el.onchange = () => save(x, { [k + '_id']: el.value || null }); }); });
}

function guideV(v) {
 const r = S.me.role, mgr = ['gm', 'ceo'].includes(r);
 const card = (ic, t, who, steps, go, label) => `<div class="ams-card guide-card"><div class="ghead"><span class="gic">${ic}</span><div><b>${t}</b><small>${who}</small></div></div><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol>${go ? `<button class="ams-btn sm ghost" data-go="${go}">${label || 'افتح الشاشة'}</button>` : ''}</div>`;
 const c = [];
 c.push(card('🚑', 'تسجيل رقم لوحة السيارة', 'المدير العام ومدير عام الشركة ومدير الصيانة والحركة', ['افتح تبويب «السيارات»', 'اضغط على السيارة المطلوبة', 'اكتب رقم اللوحة في خانة «رقم اللوحة»، واختار البريمة، واكتب الموديل لو حبيت', 'اضغط «حفظ»'], 'vehicles', 'افتح السيارات'));
 if (mgr) c.push(card('🧑‍🤝‍🧑', 'تحديد طاقم السيارة', 'المدير العام ومدير عام الشركة', ['افتح تبويب «الطواقم»', 'اختار البريمة من فوق لو عايز تقلل القائمة', 'لكل سيارة اختار الممرض والطبيب والسائق من الثلاث قوائم', 'الحفظ تلقائي، والسطر تحت بيقول لك الطاقم كامل ولا ناقص'], 'crew', 'افتح الطواقم'));
 c.push(card('👤', 'إضافة موظف (طبيب / ممرض / سائق)', mgr ? 'المدير العام ومدير عام الشركة، وكل مدير يضيف فريقه' : 'مدير التمريض والأطباء والحركة', ['افتح تبويب «الموظفون» (أو «الفريق» لو انت مدير قسم)', 'من «إضافة مستخدم جديد» اختار الوظيفة واكتب الاسم', 'اكتب الرقم الوظيفي (أرقام إنجليزية، وهو اللي الموظف بيدخل بيه)', 'اختار البريمة بتاعه واضغط «إنشاء الحساب»', 'كلمة المرور تظهر مرة واحدة بس، سلّمها للموظف على طول'], mgr ? 'team' : 'staff', mgr ? 'افتح الموظفون' : 'افتح الفريق'));
 if (mgr) c.push(card('📍', 'إضافة بريمة (موقع)', 'المدير العام ومدير عام الشركة', ['افتح تبويب «البريمات»', 'اكتب اسم البريمة واضغط «إضافة بريمة»', 'لتغيير اسم بريمة موجود اضغط «تعديل الاسم»'], 'sites', 'افتح البريمات'));
 if (['nurse', 'doctor', 'gm', 'ceo'].includes(r)) c.push(card('🩺', 'تسجيل حالة مريض', 'الممرض والطبيب والمدير العام ومدير عام الشركة', ['افتح تبويب «الحالات»', 'اضغط «+ حالة جديدة»', 'اكتب اسم الحالة والرقم القومي ورقم الجوال والسن', 'اختار السيارة (والبريمة لو انت مدير عام)', 'اكتب وصف الحالة والتشخيص والأدوية', 'اضغط «حفظ الحالة»'], 'cases', 'افتح الحالات'));
 c.push(card('🔒', 'مين يشوف بيانات الحالة', 'معلومة للكل', ['الرقم القومي ورقم الجوال بيظهروا بس للي أنشأ الحالة، ومديري التمريض والأطباء بتاعين نفس البريمة، والمدير العام ومدير عام الشركة', 'مش بيظهروا خالص في التقرير الشهري أو السنوي', 'إغلاق الحالة بيكتب التقرير النهائي ومحدش غير اللي أنشأها أو المدير العام يقدر يغلقها'], null, null));
 c.push(card('🛠️', 'تسجيل عطل', 'كل الفريق', ['افتح تبويب «السيارات» واختار السيارة', 'اضغط «⚠️ تسجيل عطل»', 'اكتب وصف العطل واختار الخطورة', 'مدير الصيانة بيشوف الأعطال من تبويب «الأعطال» ويقفلها بعد الإصلاح'], 'vehicles', 'افتح السيارات'));
 if (KIND[r] || r === 'gm') c.push(card('✅', 'عمل فحص للسيارة', 'الممرض والطبيب ومدير الصيانة والحركة', ['افتح تبويب «الفحص»', 'اختار السيارة ونوع الفحص', 'جاوب على البنود واضغط حفظ', 'النظام بيحسب حالة السيارة لوحده من نتيجة الفحص'], 'inspect', 'افتح الفحص'));
 c.push(card('📱', 'على الموبايل', 'الكل', ['نزّل التطبيق من قائمة المتصفح «إضافة إلى الشاشة الرئيسية»', 'شريط التنقل تحت، ولو الشاشة صغيرة اسحب الشريط بالعرض تشوف باقي الصفحات', 'نفس الحساب ونفس البيانات على الكمبيوتر والموبايل'], null, null));
 v.innerHTML = `<h2 class="ams-h">دليل الاستخدام</h2><div class="ams-card"><h3>ابدأ من هنا</h3><p class="muted">كل خطوة في التطبيق مشروحة تحت بالترتيب. اضغط الزرار اللي تحت أي خطوة يوديك على الشاشة نفسها.</p></div><div class="guide-grid">${c.join('')}</div>`;
 v.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { S.page = b.dataset.go; S.vid = null; render(); });
}

async function bkApi(body) {
 const { data } = await sb.auth.getSession();
 const tok = (data && data.session && data.session.access_token) || KEY;
 const r = await fetch(URL_ + '/functions/v1/backup', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + tok }, body: JSON.stringify(body || {}) });
 return await r.json();
}
function bkAgo(day) {
 const n = Math.floor((Date.now() - new Date(day + 'T00:00:00Z').getTime()) / 86400000);
 return n <= 0 ? 'النهاردة' : n === 1 ? 'منذ يوم' : 'منذ ' + n + ' يوم';
}
async function bkLast(el) {
 try {
  const d = await bkApi({ action: 'list' });
  const f = (d.files || [])[0];
  el.textContent = f ? 'آخر نسخة احتياطية: ' + bkAgo(f.day) + ' (' + f.day + ')' : 'آخر نسخة احتياطية: مفيش نسخة محفوظة لسه';
 } catch (e) { el.textContent = 'آخر نسخة احتياطية: تعذر قراءة السجل'; }
}
function bkTime(p) {
 const ms = Number(String(p).split('-').pop().replace('.json', ''));
 if (!ms) return '';
 return new Date(ms).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}
async function bkRender() {
 const box = $('#bklist'); if (!box) return;
 try {
  const d = await bkApi({ action: 'list' });
  if (d.error) throw new Error(d.error);
  const f = d.files || [];
  if (!f.length) { box.innerHTML = '<p class="muted">مفيش نسخ محفوظة لسه.</p>'; return; }
  box.innerHTML = f.map((x, i) => `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid #eef2f7"><div><b>${esc(x.day)}</b> <span class="muted" style="font-size:12px">${bkTime(x.path)}</span><div class="muted" style="font-size:12px">${x.size ? Math.round(x.size / 1024) + ' كيلوبايت' : ''}</div></div><button class="ams-btn" data-sign="${i}" style="padding:6px 10px">رابط تحميل</button></div>`).join('');
  box.querySelectorAll('[data-sign]').forEach((b) => b.onclick = async () => {
   const t0 = b.textContent; b.disabled = true; b.textContent = 'بيجهز...';
   try {
    const s = await bkApi({ action: 'sign', path: f[Number(b.dataset.sign)].path });
    if (s.error) throw new Error(s.error);
    const a = document.createElement('a'); a.className = 'ams-btn'; a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'تحميل (١٠ دقايق)';
    b.replaceWith(a);
   } catch (e) { b.disabled = false; b.textContent = t0; toast('تعذر الرابط: ' + e.message); }
  });
 } catch (e) { box.innerHTML = '<p class="muted">تعذر تحميل القائمة: ' + esc(e.message) + '</p>'; }
}
function bkV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">النسخ الاحتياطية</h2>
 <div class="ams-card"><h3>نسخة أسبوعية تلقائية</h3><p class="muted">النظام بيعمل نسخة كاملة كل يوم سبت الساعة ٢:١٥ صباحًا، ويحفظ آخر ٨ أسابيع، والأقدم بيتشال لوحده.</p><p class="muted" style="color:#b45309">⚠️ الملف فيه بيانات مرضى. رابط التحميل بيقفل بعد ١٠ دقايق، ومتشاركوش مع حد.</p><button class="ams-btn" id="bknew">اعمل نسخة دلوقتي</button> <span id="bkmsg" class="muted" style="font-size:13px"></span></div>
 <div class="ams-card"><h3>النسخ المحفوظة</h3><div id="bklist"><p class="muted">بيتحمّل...</p></div></div>`;
 const msg = $('#bkmsg');
 $('#bknew').onclick = async (e) => {
  const b = e.target; b.disabled = true; msg.textContent = 'بينفذ النسخة...';
  try { const d = await bkApi({ action: 'dump' }); if (d.error) throw new Error(d.error); msg.textContent = 'تمت (' + (d.rows || 0) + ' سجل)'; await bkRender(); }
  catch (er) { msg.textContent = 'تعذر: ' + er.message; }
  finally { b.disabled = false; }
 };
 bkRender();
}

const ARCH_KIND = { vehicle: 'vehicles', staff: 'profiles', item: 'catalog_items', site: 'sites' };
const ARCH_NAME = { vehicle: 'السيارة', staff: 'الموظف', item: 'الصنف', site: 'البريمة' };
const ARCH_LINKS = {
 vehicle: [['cases', 'vehicle_id'], ['faults', 'vehicle_id'], ['inspections', 'vehicle_id'], ['vehicle_items', 'vehicle_id'], ['vehicle_crew_log', 'vehicle_id']],
 staff: [['cases', 'created_by'], ['faults', 'reported_by'], ['inspections', 'inspector'], ['vehicle_crew_log', 'profile_id']],
 item: [['vehicle_items', 'catalog_id']],
 site: [['vehicles', 'site_id'], ['profiles', 'site_id'], ['cases', 'site_id']]
};
async function logAct(action, detail) {
 try { await sb.from('activity_log').insert({ actor: S.me.id, action, detail }); } catch (e) {}
}
async function archRec(kind, id) {
 if (!['gm', 'ceo'].includes(S.me.role)) return toast('الإيقاف للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const m = modal(`<h3>إيقاف ${ARCH_NAME[kind]}</h3><p class="muted">الحاجة الموقوفة بتختفي من كل القوايم والاختيارات، وبتفضل في قاعدة البيانات. تقدر ترجّعها من شاشة «الموقوفة».</p><label>السبب (مطلوب)<input id="arq" placeholder="مثال: تسجيل مكرر بالغلط"></label><div class="ams-row" style="margin-top:10px"><button class="ams-btn red" id="arok">إيقاف</button><button class="ams-btn ghost" data-close="1">إلغاء</button></div>`);
 m.querySelector('#arok').onclick = async () => {
  const r = m.querySelector('#arq').value.trim();
  if (!r) return toast('اكتب سبب الإيقاف');
  const { error } = await sb.from(t).update({ archived_at: new Date().toISOString(), archived_by: S.me.id, archive_reason: r }).eq('id', id);
  if (error) return toast('تعذر الإيقاف: ' + error.message);
  await logAct('archive_' + kind, ARCH_NAME[kind] + ' ' + id + ' — ' + r);
  m.remove(); toast('تم الإيقاف'); await loadAll(); render();
 };
}
async function restRec(kind, id) {
 const t = ARCH_KIND[kind]; if (!t) return;
 const { error } = await sb.from(t).update({ archived_at: null, archived_by: null, archive_reason: null }).eq('id', id);
 if (error) return toast('تعذر الاسترجاع: ' + error.message);
 await logAct('restore_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الاسترجاع'); await loadAll(); render();
}
async function delRec(kind, id) {
 if (S.me.role !== 'gm') return toast('الحذف النهائي للمدير العام بس');
 const t = ARCH_KIND[kind]; if (!t) return;
 const busy = [];
 for (const [tbl, col] of (ARCH_LINKS[kind] || [])) {
  const { count } = await sb.from(tbl).select('id', { count: 'exact', head: true }).eq(col, id);
  if (count) busy.push(tbl);
 }
 if (busy.length) return toast('مينفعش يتحذف نهائي: في بيانات مربوطة بيه (' + busy.join(', ') + '). استخدم الإيقاف.');
 if (!confirm('حذف نهائي؟ مفيش رجوع بعد كده.')) return;
 const { error } = await sb.from(t).delete().eq('id', id);
 if (error) return toast('تعذر الحذف: ' + error.message);
 await logAct('delete_' + kind, ARCH_NAME[kind] + ' ' + id);
 toast('تم الحذف'); await loadAll(); render();
}
async function archV(v) {
 if (!['gm', 'ceo'].includes(S.me.role)) { v.innerHTML = '<div class="ams-card"><p>الشاشة دي للمدير العام بس.</p></div>'; return; }
 v.innerHTML = `<h2 class="ams-h">الموقوفة</h2><p class="muted">كل حاجة موقوفة مع سبب الإيقاف ومين وقفه. الاسترجاع بيرجّعها زي ما كانت. الحذف النهائي للمدير العام وبس، ولو في أي بيانات مربوطة بالحاجة النظام بيرفض.</p><div id="archbox"><p class="muted">بيتحمّل...</p></div>`;
 const box = v.querySelector('#archbox');
 const defs = [['vehicles', 'vehicle', 'السيارات', 'name'], ['profiles', 'staff', 'الموظفون', 'full_name'], ['catalog_items', 'item', 'الأصناف', 'name'], ['sites', 'site', 'البريمات', 'name']];
 let html = '';
 for (const [tbl, kind, label, col] of defs) {
  const { data } = await sb.from(tbl).select('*').not('archived_at', 'is', null).order('archived_at', { ascending: false });
  const rows = data || [];
  html += `<div class="ams-card"><h3>${label} (${rows.length})</h3>${rows.length ? rows.map((r) => `<div class="ams-row" style="border-bottom:1px solid #e6edf7;padding:8px 0;align-items:center"><div><b>${esc(r[col] || '')}</b><div class="muted" style="font-size:12px">${esc(r.archive_reason || 'بدون سبب')} · ${fmt(r.archived_at)}</div></div><div class="ams-row" style="gap:6px"><button class="ams-btn sm" data-rest="${kind}" data-id="${r.id}">استرجاع</button><button class="ams-btn sm ghost" data-del="${kind}" data-id="${r.id}">حذف نهائي</button></div></div>`).join('') : '<p class="muted">مفيش حاجة موقوفة</p>'}</div>`;
 }
 box.innerHTML = html;
 box.querySelectorAll('[data-rest]').forEach((b) => b.onclick = () => restRec(b.dataset.rest, b.dataset.id));
 box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => delRec(b.dataset.del, b.dataset.id));
}
document.addEventListener('click', (e) => {
 const b = e.target.closest ? e.target.closest('[data-arch]') : null;
 if (!b) return;
 e.preventDefault();
 archRec(b.dataset.arch, b.dataset.id);
});


if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
boot();
