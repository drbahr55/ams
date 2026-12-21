(function () {
  var form = document.getElementById('signup');
  if (!form) return;
  var btn = document.getElementById('s-btn');
  var msg = document.getElementById('s-msg');
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyOFH_VEKzOnL2ltotAe9HJhlfc1prIVF-Mmca5WHD3S_PG6lNrVQmqYrBEzhigstuX/exec';
  var BTN_LABEL = btn ? btn.textContent : 'سجّلني';

  function show(text, ok) {
    if (!msg) return;
    msg.textContent = text;
    msg.hidden = false;
    msg.className = 'form-msg ' + (ok ? 'ok' : 'bad');
  }

  function done() {
    if (btn) { btn.disabled = false; btn.textContent = BTN_LABEL; }
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = form.name.value.trim();
    var email = form.email.value.trim();
    var phone = form.phone.value.trim();
    var city = form.city.value.trim();
    if (name.length < 2) return show('اكتب اسمك الأول.', false);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return show('اكتب إيميل صح.', false);

    if (btn) { btn.disabled = true; btn.textContent = 'بنسجّل…'; }
    show('بنسجّل…', true);

    var payload = JSON.stringify({ name: name, email: email, phone: phone, city: city, page: location.href });
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      done();
      show('الطلب واخد وقت. جرّب تدوس «سجّلني» تاني، ولو مفيش رسالة تأكيد كلّمنا.', false);
    }, 20000);

    fetch(ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: payload
    }).then(function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { localStorage.setItem('anf-signup', JSON.stringify({ name: name, email: email, at: Date.now() })); } catch (e) {}
      form.reset();
      done();
      show('تمام يا ' + name + '، سجّلناك. الحلقة الجديدة هتوصلك على ' + email + ' بعد ما تنزل كل يوم.', true);
    }).catch(function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done();
      show('مقدرناش نبعت التسجيل. اتأكد من النت وجرّب تاني.', false);
    });
  });
})();
