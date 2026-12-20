(function () {
  var el = document.getElementById('sidx');
  if (!el) return;
  var IDX = JSON.parse(el.textContent);
  var input = document.getElementById('sq');
  var list = document.getElementById('results');
  var count = document.getElementById('scount');
  var empty = document.getElementById('sempty');

  function norm(s) {
    return (s || '').toString().toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[ؤئ]/g, 'ء').replace(/\s+/g, ' ').trim();
  }
  IDX.forEach(function (it) { it.n = norm(it.t + ' ' + it.d + ' ' + (it.k || []).join(' ')); });

  function esc(t) {
    return (t || '').replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function search(term) {
    var n = norm(term);
    if (!n) return [];
    var words = n.split(' ').filter(Boolean);
    var out = [];
    IDX.forEach(function (it) {
      var score = 0, hitAll = true;
      words.forEach(function (w) {
        var s = 0;
        (it.k || []).forEach(function (k) {
          var nk = norm(k);
          if (nk === w) s = Math.max(s, 6);
          else if (nk.indexOf(w) === 0) s = Math.max(s, 4);
          else if (nk.indexOf(w) >= 0) s = Math.max(s, 3);
        });
        if (norm(it.t).indexOf(w) >= 0) s = Math.max(s, 5);
        if (!s && it.n.indexOf(w) >= 0) s = 1;
        if (!s) hitAll = false;
        score += s;
      });
      if (hitAll && score) out.push({ it: it, score: score });
    });
    return out.sort(function (a, b) { return b.score - a.score; }).map(function (x) { return x.it; });
  }

  function render(term) {
    var res = search(term);
    if (!norm(term)) {
      count.textContent = '';
      list.innerHTML = '';
      empty.hidden = true;
      return;
    }
    count.textContent = res.length ? res.length + ' نتيجة لـ «' + term + '»' : '';
    list.innerHTML = res.map(function (r) {
      return '<li class="result"><a href="' + esc(r.u) + '"><span class="r-type">' + esc(r.type) + '</span>' +
        '<span class="r-t">' + esc(r.t) + '</span><span class="r-d">' + esc(r.d) + '…</span></a></li>';
    }).join('');
    empty.hidden = res.length !== 0;
  }

  var params = new URLSearchParams(location.search);
  var q0 = params.get('q') || '';
  if (q0) { input.value = q0; render(q0); }

  var t;
  input.addEventListener('input', function () {
    clearTimeout(t);
    t = setTimeout(function () { render(input.value); }, 120);
  });
  document.getElementById('sform').addEventListener('submit', function (e) {
    e.preventDefault();
    render(input.value);
    if (history.replaceState) history.replaceState(null, '', 'search.html?q=' + encodeURIComponent(input.value));
  });
  document.getElementById('sug').addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]');
    if (!b) return;
    input.value = b.getAttribute('data-q');
    render(input.value);
    if (history.replaceState) history.replaceState(null, '', 'search.html?q=' + encodeURIComponent(input.value));
  });
})();
