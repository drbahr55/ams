import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const URL_ = 'https://dvpfrxljzxqxlrivnsmq.supabase.co', KEY = 'sb_publishable_jFfySUHpXHr7q1Wl6S2ZFg_LX3Dzkip';
const sb = createClient(URL_, KEY);
const ST = { 'READY': ['جاهزة للتشغيل', 'ready'], 'WARNING': ['تحذير', 'warn'], 'PENDING': ['قيد الاستكمال', 'pend'], 'NOT READY': ['غير جاهزة', 'notready'], 'UNDER MAINTENANCE': ['تحت الصيانة', 'maint'] };
const ROLE = { gm: 'المدير العام', ceo: 'مدير عام الشركة', doctors: 'مدير الأطباء', nursing: 'مدير التمريض', maint: 'مدير الصيانة', movement: 'مدير الحركة', nurse: 'ممرض', doctor: 'طبيب', driver: 'سائق' };
const SEV = { minor: 'بسيط', major: 'جسيم' }, FST = { open: 'مفتوح', in_progress: 'جاري الإصلاح', resolved: 'تم الإصلاح' };
const STATES = ['سليم', 'ناقص', 'تالف', 'منتهي الصلاحية', 'يحتاج صيانة', 'غير متوفر'];
const it = (n, c = false) => ({ n, c });
const SECTIONS = [
 { id: 'meds', t: 'فحص الأدوية', i: '💊', items: [it('أدوية الطوارئ (أدرينالين، أتروبين)', 1), it('المسكنات وخافضات الحرارة'), it('محاليل الوريد'), it('تواريخ الصلاحية وحالة العبوات')] },
 { id: 'supplies', t: 'فحص المستلزمات الطبية', i: '🩹', items: [it('القفازات والكمامات'), it('الشاش والقطن والضمادات'), it('الكانيولات والسرنجات'), it('مستلزمات الإسعافات الأولية')] },
 { id: 'devices', t: 'فحص الأجهزة الطبية', i: '🩺', items: [it('جهاز الضغط والسكر والحرارة'), it('جهاز قياس الأكسجين'), it('أسطوانة الأكسجين والمنظم', 1), it('جهاز الشفط'), it('جهاز الصدمات (AED)', 1)] },
 { id: 'interior', t: 'فحص التجهيزات الداخلية', i: '🛏️', items: [it('سرير نقل المريض والنقالة', 1), it('أدوات التثبيت والنقل'), it('نظافة وترتيب السيارة')] },
 { id: 'tech', t: 'الفحص الفني للسيارة', i: '🔧', items: [it('المحرك', 1), it('الإطارات', 1), it('الفرامل', 1), it('الإضاءة والبطارية'), it('التكييف'), it('الإشارات التحذيرية وجهاز الإنذار', 1)] }];
const KIND = { nurse: ['nursing', ['meds', 'supplies', 'interior']], doctor: ['medical', ['devices', 'meds']], maint: ['maintenance', ['tech']], movement: ['movement', ['tech']] };
const KIND_AR = { nursing: 'تمريض', medical: 'طبي', maintenance: 'صيانة', movement: 'حركة' };
const MANAGES = { nursing: ['nurse'], doctors: ['doctor'], movement: ['driver'], gm: ['nurse', 'doctor', 'driver'] };
const EDIT_V = ['gm', 'maint', 'movement'], FAULT_ROLES = ['gm', 'maint', 'movement', 'doctors', 'nursing', 'nurse', 'doctor', 'driver'];
const S = { page: 'dash', me: null, sites: [], vehicles: [], faults: [], insp: [], staff: [], vid: null, f: { q: '', site: '', st: '' }, siteSel: '' };
const $ = (s) => document.querySelector(s), esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = (s) => `<span class="ams-badge ams-${ST[s]?.[1]}">${ST[s]?.[0] ?? s}</span>`;
const siteName = (id) => S.sites.find((s) => s.id === id)?.name ?? 'بدون موقع';
const fmt = (d) => new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }
function modal(html) { const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="box">${html}</div>`; d.addEventListener('click', (e) => { if (e.target === d || e.target.dataset.close) d.remove(); }); document.body.appendChild(d); return d; }

async function loadAll() {
 const [s, v, f, i] = await Promise.all([sb.from('sites').select('*').order('name'), sb.from('vehicles').select('*').order('name'), sb.from('faults').select('*').order('created_at', { ascending: false }), sb.from('inspections').select('*').order('created_at', { ascending: false }).limit(500)]);
 S.sites = (s.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.vehicles = (v.data || []).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
 S.faults = f.data || []; S.insp = i.data || [];
 if (['gm', 'ceo'].includes(S.me.role)) { const p = await sb.from('profiles').select('*').order('username'); S.staff = (p.data || []).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
 else if ((MANAGES[S.me.role] || []).length) { const p = await sb.from('profiles').select('*').in('role', MANAGES[S.me.role]).order('username'); S.staff = (p.data || []).sort((a, b) => a.username.localeCompare(b.username, 'en', { numeric: true })); }
}
async function boot() {
 const { data } = await sb.auth.getSession();
 if (!data.session) return loginView();
 const { data: p } = await sb.from('profiles').select('*').eq('id', data.session.user.id).single();
 if (!p) { await sb.auth.signOut(); return loginView('الحساب غير مرتبط بدور. تواصل مع المدير العام.'); }
 S.me = p; S.siteSel = p.site_id || ''; await loadAll(); render();
}
function loginView(err = '') {
 $('#app').innerHTML = `<div class="ams-login"><div class="ams-lbox"><div class="ams-logo"><img src="logo.png" alt="Advance Medico"></div><h1>AMS</h1><p class="muted">نظام إدارة الإسعاف - Advance Medico</p>
 <form class="ams-form1" id="lf"><label>اسم المستخدم<input id="u" autocomplete="username" autocapitalize="none" required></label><label>كلمة المرور<input id="p" type="password" autocomplete="current-password" required></label>${err ? `<div class="ams-err">${esc(err)}</div>` : ''}<button class="ams-btn" id="lb">دخول</button></form></div></div>`;
 $('#lf').onsubmit = async (e) => { e.preventDefault(); $('#lb').disabled = true; const u = $('#u').value.trim().toLowerCase(); const { error } = await sb.auth.signInWithPassword({ email: u.includes('@') ? u : u + '@ams.local', password: $('#p').value }); if (error) return loginView('اسم المستخدم أو كلمة المرور غير صحيحة'); boot(); };
}
const NAV = () => { const r = S.me.role; const n = [['dash', '📊', 'الرئيسية'], ['vehicles', '🚑', 'السيارات'], ['sites', '📍', 'الريجات'], ['faults', '🛠️', 'الأعطال']]; if (KIND[r] || r === 'gm') n.splice(3, 0, ['inspect', '✅', 'الفحص']); if (MANAGES[r]) n.push(['staff', '👥', 'الفريق']); if (['gm', 'ceo'].includes(r)) n.push(['team', '👤', 'الموظفون']); return n; };
function render() {
 const nav = NAV(); const m = S.me;
 $('#app').innerHTML = `<div class="ams-app"><aside class="ams-side"><div class="ams-logo"><img src="logo.png"></div><div class="ams-sys">AMS<small>نظام إدارة الإسعاف</small></div><nav>${nav.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}">${i} ${t}</button>`).join('')}</nav>
 <div class="ams-user"><b>${esc(m.full_name || m.username)}</b><small>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</small><button id="out">خروج</button></div></aside>
 <main class="ams-main"><div class="ams-top"><img class="ams-toplogo" src="logo.png"><div><h1>AMS</h1><p>${ROLE[m.role]}${m.site_id ? ' - ' + esc(siteName(m.site_id)) : ''}</p></div><button class="ams-out" id="out2">خروج</button></div><div id="view"></div></main>
 <nav class="ams-tabs">${nav.map(([k, i, t]) => `<button data-p="${k}" class="${S.page === k ? 'on' : ''}"><span>${i}</span>${t}</button>`).join('')}</nav></div>`;
 document.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { S.page = b.dataset.p; S.vid = null; render(); });
 const lo = async () => { await sb.auth.signOut(); S.me = null; loginView(); }; $('#out').onclick = lo; $('#out2').onclick = lo;
 const v = $('#view'); ({ dash, vehicles: vehiclesV, sites: sitesV, faults: faultsV, inspect: inspectV, staff: staffV, team: teamV }[S.page])(v);
}
function dash(v) {
 if (['gm', 'ceo'].includes(S.me.role)) return execDash(v);
 const c = {}; Object.keys(ST).forEach((k) => c[k] = S.vehicles.filter((x) => x.status === k).length);
 const open = S.faults.filter((f) => f.status !== 'resolved'); const unas = S.vehicles.filter((x) => !x.site_id).length;
 v.innerHTML = `<h2 class="ams-h">لوحة التحكم</h2><div class="ams-kpis"><div class="kpi k-navy"><b>${S.vehicles.length}</b><span>إجمالي السيارات</span></div><div class="kpi k-green"><b>${c['READY']}</b><span>جاهزة</span></div><div class="kpi k-orange"><b>${c['PENDING'] + c['WARNING']}</b><span>قيد الاستكمال / تحذير</span></div><div class="kpi k-red"><b>${c['NOT READY'] + c['UNDER MAINTENANCE']}</b><span>غير جاهزة / صيانة</span></div></div>
 <div class="ams-grid2"><div class="ams-card"><h3>حالة الأسطول</h3><ul class="ams-legend">${Object.entries(ST).map(([k, [t]]) => `<li>${badge(k)}<b>${c[k]}</b></li>`).join('')}</ul></div>
 <div class="ams-card"><h3>أعطال مفتوحة (${open.length})</h3>${open.slice(0, 6).map((f) => `<p>🛠️ <b>${esc(S.vehicles.find((x) => x.id === f.vehicle_id)?.name)}</b> - ${esc(f.description)} <span class="muted">(${SEV[f.severity]})</span></p>`).join('') || '<p class="muted">لا توجد أعطال مفتوحة</p>'}</div></div>
 <div class="ams-card"><h3>الريجات</h3>${S.sites.map((s) => `<p>📍 ${esc(s.name)}: ${S.vehicles.filter((x) => x.site_id === s.id).length} سيارة</p>`).join('') || '<p class="muted">لم تضف ريجات بعد</p>'}<p class="muted">سيارات بدون ريج: ${unas}</p></div>`;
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
 if (unassigned) alerts.push(['🚫', `<b>${unassigned}</b> سيارة غير موزعة على ريج`]);
 if (noPlate) alerts.push(['🔖', `<b>${noPlate}</b> سيارة بدون لوحة مسجلة`]);
 if (stale) alerts.push(['📝', `<b>${stale}</b> سيارة على ريج بدون فحص خلال 30 يوم`]);
 if (majors) alerts.push(['⛔', `<b>${majors}</b> عطل جسيم مفتوح`]);
 const emptyRigs = rows.filter((r) => !r.n).length; if (emptyRigs) alerts.push(['📍', `<b>${emptyRigs}</b> ريج بدون سيارات`]);
 const noTeam = rows.filter((r) => !r.nurse && !r.doctor && !r.driver).length; if (noTeam) alerts.push(['👥', `<b>${noTeam}</b> ريج بدون فريق مسجل`]);
 const maxRole = Math.max(1, cnt('nurse'), cnt('doctor'), cnt('driver'));
 v.innerHTML = `
 <div class="exec-hero"><div><h2>لوحة ${ROLE[S.me.role]}</h2><p>${today}</p></div><div class="exec-score"><b>${pct}%</b><small>جاهزية الأسطول</small></div></div>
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
  <div class="ams-card"><h3>توزيع الأسطول على الريجات</h3>${rows.length ? rows.map((r) => `<div class="exec-bar-row"><span>${esc(r.s.name)}</span>${bar(r.n, total)}<b>${r.n}</b></div>`).join('') : '<p class="exec-empty">لم تضف ريجات بعد</p>'}${unassigned ? `<div class="exec-bar-row"><span>بدون ريج</span>${bar(unassigned, total, 'warn')}<b>${unassigned}</b></div>` : ''}</div>
 </div>
 <div class="ams-card"><h3>الريجات</h3><div class="exec-tbl-wrap"><table class="exec-tbl"><thead><tr><th>الريج</th><th>السيارات</th><th>جاهزة</th><th>غير جاهزة</th><th>أعطال</th><th>ممرضين</th><th>أطباء</th><th>سائقين</th><th>الجاهزية</th></tr></thead><tbody>
 ${rows.map((r) => `<tr><td><b>${esc(r.s.name)}</b></td><td>${r.n}</td><td>${r.r}</td><td>${r.d}</td><td>${r.of}</td><td>${r.nurse}</td><td>${r.doctor}</td><td>${r.driver}</td><td>${bar(r.r, r.n, r.n && r.r / r.n < 0.5 ? 'bad' : '')}</td></tr>`).join('')}
 </tbody><tfoot><tr><td>الإجمالي</td><td>${tot.n}</td><td>${tot.r}</td><td>${tot.d}</td><td>${tot.of}</td><td>${tot.nurse}</td><td>${tot.doctor}</td><td>${tot.driver}</td><td>${bar(tot.r, tot.n)}</td></tr></tfoot></table></div>${unassigned ? `<p class="exec-empty">+ ${unassigned} سيارة بدون ريج</p>` : ''}</div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>أعطال مفتوحة (${openF.length})</h3><ul class="exec-list">${openF.slice(0, 7).map((f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<li><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span><b>${esc(x ? x.name : '')}</b><span class="muted">${esc(siteName(x ? x.site_id : null))}</span><small>${FST[f.status]} · منذ ${daysSince(f.created_at)} يوم</small></li>`; }).join('') || '<li class="muted">لا توجد أعطال مفتوحة</li>'}</ul></div>
  <div class="ams-card"><h3>أحدث الفحوصات</h3><ul class="exec-list">${S.insp.slice(0, 7).map((i) => { const x = S.vehicles.find((a) => a.id === i.vehicle_id); return `<li><b>${esc(x ? x.name : '')}</b><span class="muted">فحص ${KIND_AR[i.kind] || ''}</span>${badge(i.result)}<small>${fmt(i.created_at)}</small></li>`; }).join('') || '<li class="muted">لا توجد فحوصات مسجلة</li>'}</ul></div>
 </div>
 <div class="ams-grid2">
  <div class="ams-card"><h3>التغطية البشرية</h3><div class="exec-role">
  ${[['nurse', 'ممرضين'], ['doctor', 'أطباء'], ['driver', 'سائقين']].map(([r, t]) => `<div class="row"><span>${t}</span>${bar(cnt(r), maxRole)}<b>${cnt(r)}</b></div>`).join('')}
  </div><p class="exec-mgr">الإدارة: ${['gm', 'ceo', 'nursing', 'doctors', 'movement', 'maint'].map((r) => `${ROLE[r]} ${cnt(r)}`).join(' · ')}</p><p class="muted">فريق بدون ريج: ${staff.filter((p) => ['nurse', 'doctor', 'driver'].includes(p.role) && !p.site_id).length}</p></div>
  <div class="ams-card"><h3>تنبيهات تحتاج قرار</h3><ul class="exec-list">${alerts.map(([ic, tx]) => `<li><span class="ai">${ic}</span><span class="at">${tx}</span></li>`).join('') || '<li class="muted">كل حاجة مظبوطة</li>'}</ul></div>
 </div>`;
}

function vehiclesV(v) {
 if (S.vid) return vehicleV(v);
 const f = S.f; if (!f.site && S.me.site_id && !f._set) { f.site = S.me.site_id; f._set = 1; }
 const list = S.vehicles.filter((x) => (!f.q || (x.name + ' ' + (x.plate || '')).toLowerCase().includes(f.q.toLowerCase())) && (!f.site || (f.site === 'none' ? !x.site_id : x.site_id === f.site)) && (!f.st || x.status === f.st));
 v.innerHTML = `<h2 class="ams-h">السيارات (${list.length})</h2><div class="ams-filters"><input id="q" placeholder="بحث بالاسم أو رقم اللوحة" value="${esc(f.q)}"><select id="fs"><option value="">كل الريجات</option><option value="none" ${f.site === 'none' ? 'selected' : ''}>بدون ريج</option>${S.sites.map((s) => `<option value="${s.id}" ${f.site === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><select id="fst"><option value="">كل الحالات</option>${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${f.st === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
 <div class="ams-cards">${list.map((x) => `<button class="ams-card ams-vcard" data-v="${x.id}"><div class="ams-row"><b>${esc(x.name)}</b>${badge(x.status)}</div><p class="muted">اللوحة: ${esc(x.plate || 'لم تسجل بعد')}</p><p class="muted">📍 ${esc(siteName(x.site_id))}</p></button>`).join('')}</div>`;
 $('#q').oninput = (e) => { f.q = e.target.value; const p = e.target.selectionStart; vehiclesV(v); const q = $('#q'); q.focus(); q.setSelectionRange(p, p); };
 $('#fs').onchange = (e) => { f.site = e.target.value; vehiclesV(v); }; $('#fst').onchange = (e) => { f.st = e.target.value; vehiclesV(v); };
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.vid = b.dataset.v; render(); });
}
function vehicleV(v) {
 const x = S.vehicles.find((a) => a.id === S.vid); const r = S.me.role; const canEdit = EDIT_V.includes(r); const mine = (S.me.site_id && S.me.site_id === x.site_id);
 const canFault = FAULT_ROLES.includes(r) && (['gm', 'maint', 'movement', 'doctors', 'nursing'].includes(r) || mine);
 const fl = S.faults.filter((f) => f.vehicle_id === x.id), il = S.insp.filter((i) => i.vehicle_id === x.id);
 v.innerHTML = `<button class="ams-btn ghost" id="bk">→ رجوع</button><div class="ams-card"><div class="ams-vhead"><h2>${esc(x.name)}</h2>${badge(x.status)}</div>
 ${canEdit ? `<div class="ams-form2" style="margin-top:12px"><label>رقم اللوحة<input id="pl" value="${esc(x.plate || '')}" placeholder="الرقم المكتوب على السيارة"></label><label>الريج<select id="st"><option value="">بدون ريج</option>${S.sites.map((s) => `<option value="${s.id}" ${x.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label>الموديل<input id="md" value="${esc(x.model || '')}"></label>${['gm', 'maint'].includes(r) ? `<label>الحالة<select id="sx">${Object.entries(ST).map(([k, [t]]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}<button class="ams-btn" id="sv">حفظ</button></div>`
 : `<dl class="ams-facts"><div><dt>رقم اللوحة</dt><dd>${esc(x.plate || 'لم تسجل بعد')}</dd></div><div><dt>الريج</dt><dd>${esc(siteName(x.site_id))}</dd></div><div><dt>الموديل</dt><dd>${esc(x.model || '-')}</dd></div></dl>`}
 ${canFault ? '<button class="ams-btn red" id="fa" style="margin-top:12px">⚠️ تسجيل عطل</button>' : ''}</div>
 <div class="ams-card"><h3>الأعطال (${fl.length})</h3>${fl.map((f) => `<p>${f.status === 'resolved' ? '✅' : '🛠️'} ${esc(f.description)} <span class="muted">- ${SEV[f.severity]} - ${FST[f.status]} - ${fmt(f.created_at)}</span></p>`).join('') || '<p class="muted">لا أعطال</p>'}</div>
 <div class="ams-card"><h3>سجل الفحوصات (${il.length})</h3><ul class="ams-hist">${il.map((i) => `<li><div class="ams-row"><b>فحص ${KIND_AR[i.kind]}</b>${badge(i.result)}</div><p class="muted">${fmt(i.created_at)} ${i.notes ? '- ' + esc(i.notes) : ''}</p></li>`).join('') || '<li class="muted">لا فحوصات بعد</li>'}</ul></div>`;
 $('#bk').onclick = () => { S.vid = null; render(); };
 if (canEdit) $('#sv').onclick = async () => {
  const upd = { plate: $('#pl').value.trim() || null, site_id: $('#st').value || null, model: $('#md').value.trim() || null, updated_at: new Date().toISOString() }; if ($('#sx')) upd.status = $('#sx').value;
  const { error } = await sb.from('vehicles').update(upd).eq('id', x.id); if (error) return toast(error.message.includes('duplicate') ? 'رقم اللوحة مسجل لسيارة أخرى' : 'تعذر الحفظ: ' + error.message);
  toast('تم الحفظ'); await loadAll(); render(); };
 if (canFault) $('#fa').onclick = () => faultModal(x);
}
function faultModal(x) {
 const m = modal(`<h3>تسجيل عطل - ${esc(x.name)}</h3><label>وصف العطل<textarea id="fd" rows="3" placeholder="مثال: الفرامل لا تعمل"></textarea></label><label>الخطورة<select id="fv"><option value="major">جسيم (السيارة غير جاهزة)</option><option value="minor">بسيط</option></select></label><button class="ams-btn red" id="fok">تسجيل العطل</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
 m.querySelector('#fok').onclick = async () => { const d = m.querySelector('#fd').value.trim(); if (!d) return toast('اكتب وصف العطل');
  const { error } = await sb.from('faults').insert({ vehicle_id: x.id, description: d, severity: m.querySelector('#fv').value }); if (error) return toast('تعذر التسجيل: ' + error.message);
  m.remove(); toast('تم تسجيل العطل'); await loadAll(); render(); };
}
function sitesV(v) {
 v.innerHTML = `<h2 class="ams-h">الريجات (${S.sites.length})</h2>${S.me.role === 'gm' ? '<div class="ams-card"><div class="ams-form2"><label>اسم ريج جديد<input id="ns" placeholder="Rig 2"></label><button class="ams-btn" id="ad">إضافة ريج</button></div></div>' : ''}
 <div class="ams-cards">${S.sites.map((s) => { const vs = S.vehicles.filter((x) => x.site_id === s.id); return `<div class="ams-card"><div class="ams-row"><b>📍 ${esc(s.name)}</b><span class="ams-code">${vs.length} سيارة</span></div><div class="ams-chips">${vs.map((x) => `<span class="ams-code" style="cursor:pointer" data-v="${x.id}">${esc(x.name)}</span>`).join('') || '<span class="muted">لا سيارات</span>'}</div></div>`; }).join('')}</div>`;
 v.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.page = 'vehicles'; S.vid = b.dataset.v; render(); });
 if (S.me.role === 'gm') $('#ad').onclick = async () => { const n = $('#ns').value.trim(); if (!n) return; const { error } = await sb.from('sites').insert({ name: n }); if (error) return toast(error.message); toast('تمت الإضافة'); await loadAll(); render(); };
}
function faultsV(v) {
 const r = S.me.role, mgr = ['gm', 'maint'].includes(r); const open = S.faults.filter((f) => f.status !== 'resolved'), done = S.faults.filter((f) => f.status === 'resolved');
 const row = (f) => { const x = S.vehicles.find((a) => a.id === f.vehicle_id); return `<div class="ams-card"><div class="ams-row"><b>${esc(x?.name)} <span class="muted">${esc(siteName(x?.site_id))}</span></b><span class="ams-badge ${f.severity === 'major' ? 'ams-notready' : 'ams-warn'}">${SEV[f.severity]}</span></div><p>${esc(f.description)}</p><p class="muted">${FST[f.status]} - ${fmt(f.created_at)} - بلغ: ${ROLE[f.reporter_role] || '-'}</p>${mgr && f.status !== 'resolved' ? `<div class="ams-row"><button class="ams-btn sm ghost" data-ip="${f.id}">جاري الإصلاح</button><button class="ams-btn sm" data-rs="${f.id}">تم الإصلاح</button></div>` : ''}</div>`; };
 v.innerHTML = `<h2 class="ams-h">${mgr ? 'قائمة الصيانة' : 'الأعطال'} (${open.length} مفتوح)</h2>${open.map(row).join('') || '<div class="ams-card muted">لا توجد أعطال مفتوحة</div>'}${done.length ? `<h3>تم إصلاحها</h3>${done.slice(0, 20).map(row).join('')}` : ''}`;
 v.querySelectorAll('[data-ip]').forEach((b) => b.onclick = async () => { await sb.from('faults').update({ status: 'in_progress' }).eq('id', b.dataset.ip); const f = S.faults.find((a) => a.id === b.dataset.ip); await sb.from('vehicles').update({ status: 'UNDER MAINTENANCE' }).eq('id', f.vehicle_id); await loadAll(); render(); });
 v.querySelectorAll('[data-rs]').forEach((b) => b.onclick = () => { const f = S.faults.find((a) => a.id === b.dataset.rs); const x = S.vehicles.find((a) => a.id === f.vehicle_id);
  const m = modal(`<h3>إغلاق العطل - ${esc(x.name)}</h3><label>ملاحظة الإصلاح<textarea id="rn" rows="2"></textarea></label><label>حالة السيارة بعد الإصلاح<select id="rs"><option value="READY">جاهزة للتشغيل</option><option value="PENDING">قيد الاستكمال (تحتاج إعادة فحص)</option></select></label><button class="ams-btn" id="ok">تأكيد</button><button class="ams-btn ghost" data-close="1">إلغاء</button>`);
  m.querySelector('#ok').onclick = async () => { await sb.from('faults').update({ status: 'resolved', resolution: m.querySelector('#rn').value, resolved_at: new Date().toISOString() }).eq('id', f.id);
   const still = S.faults.some((a) => a.vehicle_id === f.vehicle_id && a.id !== f.id && a.status !== 'resolved' && a.severity === 'major');
   await sb.from('vehicles').update({ status: still ? 'NOT READY' : m.querySelector('#rs').value, updated_at: new Date().toISOString() }).eq('id', f.vehicle_id); m.remove(); toast('تم إغلاق العطل'); await loadAll(); render(); }; });
}
function compute(ans, secs) { let nr = 0, mt = 0, pd = 0, w = 0, issues = 0; const why = [];
 for (const s of secs) for (const i of s.items) { const a = ans[i.n] || 'سليم'; if (a === 'سليم') continue; issues++; why.push(`${i.n}: ${a}`);
  if (i.c && ['تالف', 'منتهي الصلاحية', 'غير متوفر'].includes(a)) nr = 1; else if (i.c && a === 'يحتاج صيانة') mt = 1; else if (a === 'ناقص' || a === 'غير متوفر') pd = 1; else w = 1; }
 return { status: nr ? 'NOT READY' : mt ? 'UNDER MAINTENANCE' : pd ? 'PENDING' : w ? 'WARNING' : 'READY', issues, why }; }
function inspectV(v) {
 const r = S.me.role; let kind, secIds; if (r === 'gm') { kind = S.kindSel || 'maintenance'; secIds = { nursing: ['meds', 'supplies', 'interior'], medical: ['devices', 'meds'], maintenance: ['tech'], movement: ['tech'] }[kind]; } else { [kind, secIds] = KIND[r]; }
 const secs = SECTIONS.filter((s) => secIds.includes(s.id));
 let vs = S.vehicles.filter((x) => x.site_id); if (['nurse', 'doctor'].includes(r)) vs = vs.filter((x) => x.site_id === S.me.site_id);
 if (['nurse', 'doctor'].includes(r) && !S.me.site_id) { v.innerHTML = '<h2 class="ams-h">الفحص</h2><div class="ams-card">لم يتم تعيينك على ريج بعد. تواصل مع مديرك.</div>'; return; }
 const ans = S.ans || (S.ans = {});
 v.innerHTML = `<h2 class="ams-h">فحص ${KIND_AR[kind]}</h2>${r === 'gm' ? `<label class="ams-mv">نوع الفحص<select id="kd">${Object.entries(KIND_AR).map(([k, t]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
 <label class="ams-mv">السيارة${['nurse', 'doctor'].includes(r) ? ' (سيارات ريجك فقط)' : ''}<select id="iv"><option value="">اختر السيارة</option>${vs.map((x) => `<option value="${x.id}" ${S.ivSel === x.id ? 'selected' : ''}>${esc(x.name)} - ${esc(siteName(x.site_id))}${x.plate ? ' - ' + esc(x.plate) : ''}</option>`).join('')}</select></label>
 <div id="ck">${S.ivSel ? secs.map((s) => `<div class="ams-card"><h3>${s.i} ${s.t}</h3>${s.items.map((i) => `<div class="ams-item"><span>${esc(i.n)}${i.c ? '<em>*</em>' : ''}</span><select data-i="${esc(i.n)}" class="${(ans[i.n] || 'سليم') === 'سليم' ? 'okc' : 'badc'}">${STATES.map((o) => `<option ${((ans[i.n] || 'سليم') === o) ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`).join('')}</div>`).join('') + `<div class="ams-card ams-result" id="rs"></div><label class="ams-mv" style="max-width:none">ملاحظات<textarea id="nt" rows="2"></textarea></label><button class="ams-btn big" id="sub">حفظ الفحص</button>` : ''}</div>`;
 const upd = () => { const c = compute(ans, secs); const rs = $('#rs'); if (rs) rs.innerHTML = `<h3>النتيجة المتوقعة: ${badge(c.status)}</h3>${c.why.length ? `<ul>${c.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="muted">كل البنود سليمة</p>'}`; }; upd();
 if ($('#kd')) $('#kd').onchange = (e) => { S.kindSel = e.target.value; S.ans = {}; inspectV(v); };
 $('#iv').onchange = (e) => { S.ivSel = e.target.value; S.ans = {}; inspectV(v); };
 v.querySelectorAll('[data-i]').forEach((s) => s.onchange = () => { ans[s.dataset.i] = s.value; s.className = s.value === 'سليم' ? 'okc' : 'badc'; upd(); });
 if ($('#sub')) $('#sub').onclick = async () => { const c = compute(ans, secs); $('#sub').disabled = true;
  const { error } = await sb.from('inspections').insert({ vehicle_id: S.ivSel, kind, items: ans, result: c.status, notes: ($('#nt').value || '') }); if (error) { $('#sub').disabled = false; return toast('تعذر الحفظ: ' + error.message); }
  S.ans = {}; S.ivSel = ''; toast('تم حفظ الفحص'); await loadAll(); S.page = 'vehicles'; render(); };
}
function teamV(v) {
 const all = S.staff || [];
 const isMgr = (p) => ['gm', 'ceo', 'doctors', 'nursing', 'maint', 'movement'].includes(p.role);
 const cur = S.teamTab || 'all', q = (S.teamQ || '').toLowerCase();
 const cnt = (r) => all.filter((p) => p.role === r).length;
 const canEdit = S.me.role === 'gm';
 const list = all.filter((p) => {
  if (cur === 'mgr') { if (!isMgr(p)) return false; } else if (cur !== 'all' && p.role !== cur) return false;
  return !q || ((p.full_name || '') + ' ' + (p.username || '')).toLowerCase().includes(q);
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
 <div class="ams-filters" style="grid-template-columns:1fr"><input id="tq" placeholder="بحث بالاسم أو الرقم الوظيفي" value="${esc(S.teamQ || '')}"></div>
 ${canEdit ? `<div class="ams-card"><h3>إضافة مستخدم جديد</h3><div class="ams-form2">
   <label>الوظيفة<select id="nr"><option value="doctor">طبيب</option><option value="nurse">ممرض</option><option value="driver">سائق</option></select></label>
   <label>الاسم<input id="nn" placeholder="اسم الموظف"></label>
   <label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label>
   <label>الريج<select id="ns"><option value="">بدون ريج</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
   <button class="ams-btn" id="na">إنشاء الحساب</button></div>
   <p class="muted">الرقم الوظيفي وكلمة المرور يظهران مرة واحدة بعد الإنشاء، سلمهما للموظف.</p></div>` : ''}
 <div class="ams-cards">${list.map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name || p.username)}</b><span class="ams-badge ams-pend">${ROLE[p.role] || p.role}</span></div>
   <p class="muted">الرقم الوظيفي (للدخول): <span class="ams-code">${esc(p.username || '')}</span></p>
   <p class="muted">📍 ${esc(p.site_id ? siteName(p.site_id) : 'بدون ريج')}</p>
   ${canEdit && !isMgr(p) ? `<div class="ams-row" style="margin-top:6px"><select data-pa="${p.id}" style="max-width:200px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون ريج</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button class="ams-btn sm ghost" data-rp="${p.id}">كلمة مرور جديدة</button></div>` : ''}
 </div>`).join('') || '<div class="ams-card muted">لا يوجد أحد في هذا القسم</div>'}</div>`;
 v.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.teamTab = b.dataset.t; teamV(v); });
 $('#tq').oninput = (e) => { S.teamQ = e.target.value; const p = e.target.selectionStart; teamV(v); const n = $('#tq'); n.focus(); n.setSelectionRange(p, p); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم تحديث الريج'); await loadAll(); teamV(v); });
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم إنشاء الحساب</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمهما للموظف الآن.</p><button class="ams-btn" data-close="1">تم</button>`);
 if ($('#na')) $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { show(await call({ action: 'create', role: $('#nr').value, full_name: n, site_id: $('#ns').value || null, username: emp })); await loadAll(); teamV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}

function staffV(v) {
 const roles = MANAGES[S.me.role]; const f = S.siteSel; const mine = S.staff.filter((p) => roles.includes(p.role));
 v.innerHTML = `<h2 class="ams-h">الفريق (${mine.length})</h2><div class="ams-card"><h3>إضافة فرد جديد</h3><div class="ams-form2">${roles.length > 1 ? `<label>الوظيفة<select id="nr">${roles.map((r) => `<option value="${r}">${ROLE[r]}</option>`).join('')}</select></label>` : ''}<label>الاسم<input id="nn" placeholder="اسم الفرد"></label><label>الرقم الوظيفي<input id="ne" placeholder="مثال: 1001"></label><label>الريج<select id="ns"><option value="">بدون ريج</option>${S.sites.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><button class="ams-btn" id="na">إنشاء حساب</button></div><p class="muted">الرقم الوظيفي وكلمة المرور تظهران مرة واحدة بعد الإنشاء، سلمهما للفرد.</p></div>
 <div class="ams-filters" style="grid-template-columns:1fr"><select id="fl"><option value="">كل الريجات</option>${S.sites.map((s) => `<option value="${s.id}" ${f === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
 ${mine.filter((p) => !f || p.site_id === f).map((p) => `<div class="ams-card"><div class="ams-row"><b>${esc(p.full_name)} <span class="ams-code">${esc(p.username)}</span></b><span class="muted">${ROLE[p.role]}</span></div><div class="ams-row" style="margin-top:8px"><select data-pa="${p.id}" style="max-width:220px;font:inherit;padding:8px;border:1px solid #c8d5ea;border-radius:10px"><option value="">بدون ريج</option>${S.sites.map((s) => `<option value="${s.id}" ${p.site_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button class="ams-btn sm ghost" data-rp="${p.id}">إعادة تعيين كلمة المرور</button></div></div>`).join('') || '<div class="ams-card muted">لا يوجد أفراد بعد</div>'}`;
 $('#fl').onchange = (e) => { S.siteSel = e.target.value; staffV(v); };
 v.querySelectorAll('[data-pa]').forEach((s) => s.onchange = async () => { const { error } = await sb.from('profiles').update({ site_id: s.value || null }).eq('id', s.dataset.pa); if (error) return toast(error.message); toast('تم نقل الفرد'); await loadAll(); staffV(v); });
 const call = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(URL_ + '/functions/v1/manage-staff', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'خطأ'); return j; };
 const show = (j) => modal(`<h3>تم بنجاح</h3><p>الرقم الوظيفي (اسم الدخول):</p><div class="pw">${esc(j.username)}</div><p>كلمة المرور (تظهر مرة واحدة):</p><div class="pw">${esc(j.password)}</div><p class="muted">سلمها للفرد الآن. لن تظهر مرة أخرى.</p><button class="ams-btn" data-close="1">تم</button>`);
 $('#na').onclick = async () => { const n = $('#nn').value.trim(), emp = ($('#ne').value || '').trim(); if (!n) return toast('اكتب الاسم'); if (!emp) return toast('اكتب الرقم الوظيفي'); $('#na').disabled = true; try { const j = await call({ action: 'create', role: $('#nr') ? $('#nr').value : roles[0], full_name: n, site_id: $('#ns').value || null, username: emp }); show(j); await loadAll(); staffV(v); } catch (e) { toast(e.message); $('#na').disabled = false; } };
 v.querySelectorAll('[data-rp]').forEach((b) => b.onclick = async () => { if (!confirm('إعادة تعيين كلمة المرور؟')) return; try { show(await call({ action: 'reset_password', user_id: b.dataset.rp })); } catch (e) { toast(e.message); } });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
boot();
