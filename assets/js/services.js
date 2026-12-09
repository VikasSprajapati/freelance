/* Vikas Prajapati · services page behaviour */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var io = 'IntersectionObserver' in window;

  /* nav turns solid once the hero is scrolled past its top */
  var nav = $('.nav');
  function onScroll() { nav.classList.toggle('solid', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* floating screens: fade in, then follow the pointer a little */
  var floats = $$('.float');
  setTimeout(function () { floats.forEach(function (f) { f.classList.add('in'); }); }, 300);
  if (!reduce && floats.length && window.matchMedia('(pointer: fine)').matches) {
    var hero = $('.hero'), raf = 0, mx = 0, my = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        floats.forEach(function (f, i) { var k = (i % 2 ? 10 : 18); f.style.translate = (mx * -k) + 'px ' + (my * -k) + 'px'; });
      });
    });
  }

  /* ---------------- the request box ---------------- */
  var form = $('#start'), msg = $('#ask-msg'), more = $('.ask-more', form), status = $('.ask-status', form),
      sendBtn = $('.send', form), done = $('.ask-done', form);
  var OWNER = 'vikasprajapati.dev@gmail.com';

  /* typed example requests in the placeholder, until the visitor starts typing */
  var examples = ['Sync my Amazon orders and stock with Shopify', 'An AI agent that answers customer emails', 'A dashboard for sales and ads across my stores',
    'Connect our ERP to our online store', 'A website for my clinic with online booking'];
  if (!reduce && msg) {
    var ei = 0, ci = 0, del = false, typing = true;
    var stopTyping = function () { typing = false; msg.setAttribute('placeholder', 'Describe what you need…'); };
    msg.addEventListener('focus', stopTyping); msg.addEventListener('input', stopTyping);
    (function tick() {
      if (!typing) return;
      var full = examples[ei];
      ci += del ? -1 : 1;
      msg.setAttribute('placeholder', full.slice(0, ci) + (del ? '' : '|'));
      var wait = del ? 22 : 48;
      if (!del && ci >= full.length) { del = true; wait = 1900; msg.setAttribute('placeholder', full); }
      else if (del && ci <= 0) { del = false; ei = (ei + 1) % examples.length; wait = 350; }
      setTimeout(tick, wait);
    })();
  }

  function ready() { form.classList.toggle('ready', msg.value.trim().length > 0); }
  msg.addEventListener('input', ready);
  /* Enter sends (Shift+Enter for a new line), like a chat box */
  msg.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : sendBtn.click(); } });

  function fillAndFocus(text) {
    if (text) { msg.value = text; ready(); }
    form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    setTimeout(function () { msg.focus(); var n = msg.value.length; msg.setSelectionRange(n, n); }, reduce ? 0 : 450);
  }
  $$('[data-fill]').forEach(function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); fillAndFocus(el.getAttribute('data-fill')); });
  });
  $$('[data-focus]').forEach(function (el) { el.addEventListener('click', function (e) { e.preventDefault(); fillAndFocus(''); }); });
  /* closing request box: hands its text to the main box and opens the contact step there */
  var mini = $('#mini');
  if (mini) {
    var mi = $('input', mini);
    mi.addEventListener('input', function () { mini.classList.toggle('ready', mi.value.trim().length > 0); });
    mini.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = mi.value.trim();
      if (!t) { mi.focus(); return; }
      msg.value = t; ready(); mi.value = ''; mini.classList.remove('ready');
      form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      setTimeout(function () { if (more.hidden) openMore(); else $('input[name="name"]', form).focus(); }, reduce ? 0 : 500);
    });
  }

  function say(t, err) { status.textContent = t; status.className = 'ask-status' + (err ? ' err' : ''); }
  function openMore() {
    more.hidden = false; form.classList.add('open'); sendBtn.setAttribute('aria-label', 'Send request');
    var n = $('input[name="name"]', form); setTimeout(function () { n.focus(); }, 50);
  }
  function fallback(data, reason) {
    var body = data.message + '\n\n— ' + data.name + (data.phone ? ' · ' + data.phone : '') + '\n' + data.email;
    var href = 'mailto:' + OWNER + '?subject=' + encodeURIComponent('Project request from ' + data.name) + '&body=' + encodeURIComponent(body);
    say((reason || "It couldn't send just now.") + ' ', true);
    var a = document.createElement('a'); a.href = href; a.textContent = 'Send it by email instead';
    status.appendChild(a);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.elements._honey.value) return;
    if (!msg.value.trim()) { say('Tell me a little about what you need first.', true); msg.focus(); return; }
    if (more.hidden) { say(''); openMore(); return; }
    var nameI = form.elements.name, emailI = form.elements.email, bad = null;
    [nameI, emailI].forEach(function (i) { i.classList.remove('bad'); });
    if (!nameI.value.trim()) bad = nameI;
    else if (!emailI.value.trim() || !emailI.checkValidity()) bad = emailI;
    if (bad) { bad.classList.add('bad'); bad.focus(); say(bad === nameI ? 'Please add your name.' : 'Please add an email I can reply to.', true); return; }
    var data = { message: msg.value.trim(), name: nameI.value.trim(), email: emailI.value.trim(), phone: form.elements.phone.value.trim() };
    if (!window.fetch) { fallback(data); return; }
    sendBtn.disabled = true; say('Sending…');
    var finished = false;
    var timer = setTimeout(function () { if (!finished) { finished = true; sendBtn.disabled = false; fallback(data, 'Sending is taking too long.'); } }, 15000);
    fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ access_key: form.getAttribute('data-web3forms-key'), subject: 'Services: project request from ' + data.name,
        from_name: 'Services page', replyto: data.email, name: data.name, email: data.email, phone: data.phone || '-',
        message: data.message, botcheck: '' })
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        if (finished) return; finished = true; clearTimeout(timer);
        if (j.success === true || String(j.success) === 'true') { form.classList.add('sent'); done.hidden = false; say(''); }
        else fallback(data, j.message ? j.message + '.' : null);
      })
      .catch(function () { if (finished) return; finished = true; clearTimeout(timer); fallback(data); })
      .then(function () { sendBtn.disabled = false; });
  });

  /* ---------------- auto-advancing lists (how it works, everything handled) ---------------- */
  function cycler(list, items, dur, onChange) {
    var i = 0, t = 0, hover = false, visible = !io;
    list.style.setProperty('--dur', dur + 'ms');
    function show(n) {
      i = n;
      items.forEach(function (li, k) { li.classList.toggle('on', k === n); });
      if (onChange) onChange(n);
      // restart the progress line
      var b = items[n].querySelector('button'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
      schedule();
    }
    function schedule() { clearTimeout(t); if (!reduce && visible && !hover) t = setTimeout(function () { show((i + 1) % items.length); }, dur); }
    items.forEach(function (li, k) {
      li.querySelector('button').addEventListener('click', function () { show(k); });
    });
    list.addEventListener('mouseenter', function () { hover = true; list.classList.add('paused'); clearTimeout(t); });
    list.addEventListener('mouseleave', function () { hover = false; list.classList.remove('paused'); show(i); });
    if (io) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) show(i); else clearTimeout(t); }, { threshold: .35 }).observe(list);
    if (reduce) list.classList.add('paused');
    show(0);
  }
  var steps = $('#steps');
  if (steps) {
    var panes = $$('.stage .pane');
    cycler(steps, $$('li', steps), 6000, function (n) { panes.forEach(function (p, k) { p.classList.toggle('on', k === n); }); });
  }
  var handled = $('#handledList'), icons = $$('#iconGrid i');
  if (handled) cycler(handled, $$('li', handled), 3600, function (n) {
    var on = (handled.querySelectorAll('li')[n].getAttribute('data-on') || '').split(' ');
    icons.forEach(function (ic, k) { ic.classList.toggle('lit', on.indexOf(String(k)) !== -1); });
  });

  /* ---------------- scroll reveals, counters, the growth curve ---------------- */
  var revealSel = '.strip-in, #how h2, .how, .work h2, .tile, .head, .svc li, .panel-dark, .proof-in > div, .faq-in, .close-card';
  var reveals = $$(revealSel);
  reveals.forEach(function (el, k) { el.setAttribute('data-reveal', ''); if (el.matches('.tile, .svc li')) el.style.setProperty('--d', (k % 3) * 90 + 'ms'); });
  function countUp(el) {
    var to = +el.getAttribute('data-count'); if (reduce) { el.textContent = to; return; }
    var t0 = null; (function f(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / 1400, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(performance.now());
  }
  if (io && !reduce) {
    var ro = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return; ro.unobserve(e.target); e.target.classList.add('in');
        $$('[data-count]', e.target).forEach(countUp);
      });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { ro.observe(el); });
    var curve = $('.curve');
    if (curve) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { curve.classList.add('drawn'); o.disconnect(); } }, { threshold: .4 }).observe(curve);
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
    var c = $('.curve'); if (c) c.classList.add('drawn');
  }

  /* ---------------- FAQ: smooth open and close ---------------- */
  $$('.faq details').forEach(function (d) {
    var s = d.querySelector('summary'), a = d.querySelector('.a');
    s.addEventListener('click', function (e) {
      if (reduce) return;
      e.preventDefault();
      if (d.open) {
        a.style.height = a.scrollHeight + 'px';
        requestAnimationFrame(function () { a.style.transition = 'height .35s cubic-bezier(.22,1,.36,1)'; a.style.height = '0px'; });
        a.addEventListener('transitionend', function h() { d.open = false; a.style.cssText = ''; a.removeEventListener('transitionend', h); });
      } else {
        d.open = true; var hgt = a.scrollHeight; a.style.height = '0px';
        requestAnimationFrame(function () { a.style.transition = 'height .4s cubic-bezier(.22,1,.36,1)'; a.style.height = hgt + 'px'; });
        a.addEventListener('transitionend', function h() { a.style.cssText = ''; a.removeEventListener('transitionend', h); });
      }
    });
  });

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
