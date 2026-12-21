(function () {
  var grid = document.getElementById('eps');
  if (!grid) return;
  var q = document.getElementById('q');
  var chips = document.getElementById('chips');
  var count = document.getElementById('count');
  var empty = document.getElementById('empty');
  var modal = document.getElementById('modal');
  var player = document.getElementById('player');
  var mTitle = document.getElementById('m-title');
  var mMeta = document.getElementById('m-meta');
  var mCap = document.getElementById('m-cap');
  var mPage = document.getElementById('m-page');

  var EPS = [], byId = {}, group = 'all';

  function norm(s) {
    return (s || '').toString().toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[ؤئ]/g, 'ء');
  }
  function dur(sec) {
    sec = parseInt(sec || 0, 10);
    var m = Math.floor(sec / 60), s = sec % 60;
    return m ? m + ':' + (s < 10 ? '0' + s : s) : s + ' ث';
  }
  function esc(t) {
    return (t || '').replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function cardHTML(e) {
    var ph = e.poster
      ? '<img src="' + e.poster + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
      : '<span class="noposter"></span>';
    return '<button class="ecard" id="ep-' + esc(e.id) + '" data-ep="' + esc(e.id) + '" type="button">' +
      '<span class="ecard-ph">' + ph + '<span class="ecard-dur">' + dur(e.seconds) + '</span></span>' +
      '<span class="ecard-b"><span class="ecard-t">' + esc(e.title) + '</span>' +
      '<span class="ecard-m">' + esc(e.groupName || e.series) + '</span></span></button>';
  }

  function render() {
    var term = norm(q.value.trim());
    var shown = 0, html = '';
    EPS.forEach(function (e) {
      if (group !== 'all' && e.group !== group) return;
      if (term && norm(e.searchText).indexOf(term) < 0) return;
      shown++; html += cardHTML(e);
    });
    grid.innerHTML = html;
    count.textContent = shown + ' من ' + EPS.length + ' حلقة';
    empty.hidden = shown !== 0;
  }


  function applyChips(groups) {
    var html = '<button class="chip on" data-g="all" type="button">الكل</button>';
    groups.forEach(function (g) {
      html += '<button class="chip" data-g="' + esc(g.id) + '" type="button">' + esc(g.name) + '</button>';
    });
    chips.innerHTML = html;
  }

  function open(id) {
    var ep = byId[id];
    if (!ep) return;
    player.src = ep.video;
    mTitle.textContent = ep.title;
    mMeta.textContent = [ep.groupName, dur(ep.seconds)].filter(Boolean).join(' · ');
    mCap.textContent = ep.caption || '';
    if (mPage) mPage.href = 'ep/' + ep.id + '.html';
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (history.replaceState) history.replaceState(null, '', '#ep-' + id);
  }
  function close() {
    modal.hidden = true;
    player.pause();
    player.removeAttribute('src');
    player.load();
    document.body.style.overflow = '';
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  }

  q.addEventListener('input', render);
  chips.addEventListener('click', function (ev) {
    var b = ev.target.closest('.chip');
    if (!b) return;
    Array.prototype.forEach.call(chips.querySelectorAll('.chip'), function (x) { x.classList.remove('on'); });
    b.classList.add('on');
    group = b.getAttribute('data-g');
    render();
  });
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-ep]');
    if (t && grid.contains(t)) { ev.preventDefault(); open(t.getAttribute('data-ep')); return; }
    if (ev.target.id === 'modal-x' || ev.target === modal) close();
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !modal.hidden) close(); });

  render();
  if (location.hash.indexOf('#ep-') === 0) {
    var id = location.hash.slice(4);
    if (byId[id]) open(id);
  }

  // تحديث الحلقات من بيانات الطابور (عشان أي حلقة جديدة تظهر لوحدها)
  fetch('../ahmy-queue/data.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.series) return;
      var groups = {};
      (d.groups || []).forEach(function (g) { groups[g.id] = g.name; });
      var list = [];
      d.series.forEach(function (s) {
        (s.episodes || []).forEach(function (e) {
          var stem = (e.file || '').replace(/\.mp4$/i, '');
          list.push({
            id: e.id, title: e.title, seconds: e.seconds, video: e.video,
            caption: e.caption || '', group: e.group || '', groupName: groups[e.group] || '',
            series: s.name, date: e.dateISO || '',
            poster: stem ? '../ahmy-queue/assets/posters/' + stem + '.jpg' : '',
            searchText: [e.title, e.caption, groups[e.group], s.name].join(' ')
          });
        });
      });
      if (!list.length) return;
      EPS = list.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
      byId = {};
      EPS.forEach(function (e) { byId[e.id] = e; });
      applyChips((d.groups || []).slice());
      render();
      if (location.hash.indexOf('#ep-') === 0) open(location.hash.slice(4));
    })
    .catch(function () { /* البيانات الستاتيك موجودة بالفعل */ });
})();
