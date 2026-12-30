/* Review form (vi/nhan-xet, en/review). Sends to Formspree; falls back to the mail app. */
(function () {
  var form = document.querySelector('[data-review]');
  if (!form) return;
  var $ = function (s) { return form.querySelector(s); };
  var p = new URLSearchParams(location.search).get('p');
  if (p) $('#r-project').value = p.slice(0, 120);
  function mark(id, bad, key) {
    var el = $('#r-' + id), err = $('#re-' + id), field = el.closest('.field') || el;
    if (bad) { err.textContent = form.getAttribute(key); field.setAttribute('data-error', ''); el.setAttribute('aria-invalid', 'true'); }
    else { err.textContent = ''; field.removeAttribute('data-error'); el.removeAttribute('aria-invalid'); }
    return bad;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(form), bad = false;
    bad = mark('name', String(fd.get('name')).trim().length < 2, 'data-err-name') || bad;
    bad = mark('quote', String(fd.get('quote')).trim().length < 8, 'data-err-quote') || bad;
    bad = mark('consent', !fd.get('consent'), 'data-err-consent') || bad;
    var em = String(fd.get('email') || '').trim();
    bad = mark('email', em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em), 'data-err-email') || bad;
    if (bad) { var first = form.querySelector('[aria-invalid="true"]'); if (first) (first.querySelector ? (first.querySelector('input') || first) : first).focus(); return; }
    var subj = 'Nhận xét · ' + (fd.get('project') || '-') + ' · ' + fd.get('name') + ' · ' + fd.get('consent');
    var body = ['Name: ' + fd.get('name'), 'Role: ' + (fd.get('role') || '-'), 'Company: ' + (fd.get('company') || '-'),
      'Project: ' + (fd.get('project') || '-'), 'Publish: ' + fd.get('consent'), 'Email: ' + (em || '-'), '',
      String(fd.get('quote')), '', 'Better: ' + (fd.get('better') || '-')].join('\n');
    var ok = form.querySelector('.form__ok'), btn = form.querySelector('button[type="submit"]');
    function viaMail(msg) { ok.textContent = msg; location.href = 'mailto:' + form.getAttribute('data-to') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body); }
    if (!window.fetch) { viaMail(form.getAttribute('data-fail')); return; }
    fd.append('_subject', subj);
    if (em) fd.append('_replyto', em);
    btn.disabled = true; ok.textContent = form.getAttribute('data-sending');
    fetch(form.action, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); form.reset(); form.classList.add('is-sent'); ok.textContent = form.getAttribute('data-ok'); })
      .catch(function () { viaMail(form.getAttribute('data-fail')); })
      .then(function () { btn.disabled = false; });
  });
  form.addEventListener('input', function (e) { var f = e.target.closest('.field'); if (f) { f.removeAttribute('data-error'); var er = f.querySelector('.err'); if (er) er.textContent = ''; e.target.removeAttribute('aria-invalid'); } });
})();
