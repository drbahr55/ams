(function () {
  var form = document.getElementById('signup');
  if (!form) return;
  var btn = document.getElementById('s-btn');
  var msg = document.getElementById('s-msg');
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
    fetch(SHEET_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ name: name, email: email, phone: phone, city: city, page: location.href })
    }).then(function () {
      try { localStorage.setItem('anf-signup', JSON.stringify({ name: name, email: email, at: Date.now() })); } catch (e) {}
      form.reset();
      show('تمام يا ' + name + '، وصلنا تسجيلك. هتلاقي رسالة تأكيد على إيميلك قريب.', true);
    }).catch(function () {
      show('النت واقع عندك؟ جرّب تاني بعد شوية.', false);
    }).then(function () { btn.disabled = false; btn.textContent = 'سجّلني'; });
  });
})();
