(function () {
  var form = document.getElementById('signup');
  if (!form) return;
  var btn = document.getElementById('s-btn');
  var msg = document.getElementById('s-msg');
  var ENDPOINT = 'https://api.web3forms.com/submit';
  var SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyOFH_VEKzOnL2ltotAe9HJhlfc1prIVF-Mmca5WHD3S_PG6lNrVQmqYrBEzhigstuX/exec';

  function saveToSheet(payload) {
    try {
      fetch(SHEET_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
    } catch (e) {}
  }
  var ACCESS_KEY = 'f9039de5-bd63-4cc8-a4c8-47a0360ff835';

  function show(text, ok) {
    msg.textContent = text;
    msg.hidden = false;
    msg.className = 'form-msg ' + (ok ? 'ok' : 'bad');
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = form.name.value.trim();
    var email = form.email.value.trim();
    var phone = form.phone.value.trim();
    var city = form.city.value.trim();
    if (name.length < 2) return show('اكتب اسمك الأول.', false);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return show('اكتب إيميل صح.', false);

    btn.disabled = true;
    btn.textContent = 'بنسجّل…';
    saveToSheet({ name: name, email: email, phone: phone, city: city, page: location.href });
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        access_key: ACCESS_KEY,
        subject: 'تسجيل جديد في احمي نفسك: ' + name,
        from_name: 'موقع احمي نفسك',
        name: name, email: email, phone: phone, city: city,
        page: location.href
      })
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (res) {
        if (res && res.success) {
          try { localStorage.setItem('anf-signup', JSON.stringify({ name: name, email: email, at: Date.now() })); } catch (e) {}
          form.reset();
          show('تمام يا ' + name + '، وصلنا تسجيلك. هتلاقي رسالة تأكيد على إيميلك قريب.', true);
        } else {
          show('حصلت مشكلة في الإرسال. جرّب تاني بعد شوية.', false);
        }
      })
      .catch(function () { show('النت واقع عندك؟ جرّب تاني بعد شوية.', false); })
      .then(function () { btn.disabled = false; btn.textContent = 'سجّلني'; });
  });
})();
