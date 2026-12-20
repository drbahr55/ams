(function () {
  var form = document.getElementById('signup');
  if (!form) return;
  var btn = document.getElementById('s-btn');
  var msg = document.getElementById('s-msg');
  var ENDPOINT = 'https://api.web3forms.com/submit';
  var ACCESS_KEY = 'f9039de5-bd63-4cc8-a4c8-47a0360ff835';

  function show(text, ok) {
    msg.textContent = text;
    msg.hidden = false;
    msg.className = 'form-msg ' + (ok ? 'ok' : 'bad');
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = form.name.value.trim();
    var contact = form.contact.value.trim();
    var city = form.city.value.trim();
    if (name.length < 2) return show('اكتب اسمك الأول.', false);
    var isEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact);
    var isPhone = /^[0-9+\s()-]{7,}$/.test(contact);
    if (!isEmail && !isPhone) return show('اكتب رقم تليفون صح أو إيميل صح.', false);

    btn.disabled = true;
    btn.textContent = 'بنسجّل…';
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        access_key: ACCESS_KEY,
        subject: 'تسجيل جديد في احمي نفسك: ' + name,
        from_name: 'موقع احمي نفسك',
        name: name, contact: contact, city: city,
        page: location.href
      })
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (res) {
        if (res && res.success) {
          try { localStorage.setItem('anf-signup', JSON.stringify({ name: name, contact: contact, at: Date.now() })); } catch (e) {}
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
