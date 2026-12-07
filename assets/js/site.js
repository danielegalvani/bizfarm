/* Bizfarm — interazioni. Il contenuto è tutto nell'HTML: senza JavaScript il sito resta completo. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sito aperto dal disco (doppio clic, senza server): le cartelle non aprono index.html da sole */
  if (window.location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(h)) return;
      var m = h.match(/^([^?#]*)(.*)$/);
      var path = m[1];
      if (path === '' || path === '.') path = path === '.' ? './' : '';
      if (path && /\/$/.test(path)) a.setAttribute('href', path + 'index.html' + m[2]);
    });
  }

  /* Menu mobile */
  var burger = document.querySelector('.bf-burger');
  var nav = document.getElementById('bf-nav');
  if (burger && nav) {
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      var label = burger.querySelector('span');
      if (label) label.textContent = open ? 'Chiudi' : 'Menu';
    };
    burger.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); burger.focus(); }
    });
  }

  /* Video di apertura: pausa/riproduci e audio */
  var video = document.getElementById('bf-hero-video');
  if (video) {
    var playBtn = document.querySelector('[data-video="play"]');
    var soundBtn = document.querySelector('[data-video="sound"]');
    var saveData = navigator.connection && navigator.connection.saveData;
    var syncPlay = function () {
      if (!playBtn) return;
      var paused = video.paused;
      playBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      playBtn.querySelector('span').textContent = paused ? 'Riproduci' : 'Pausa';
      playBtn.querySelector('.i-pause').style.display = paused ? 'none' : '';
      playBtn.querySelector('.i-play').style.display = paused ? '' : 'none';
    };
    if (reduce || saveData) { video.removeAttribute('autoplay'); video.pause(); }
    video.addEventListener('play', syncPlay);
    video.addEventListener('pause', syncPlay);
    if (playBtn) playBtn.addEventListener('click', function () {
      if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); } else video.pause();
    });
    if (soundBtn) soundBtn.addEventListener('click', function () {
      var on = video.muted;
      video.muted = !on;
      if (on && video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundBtn.querySelector('span').textContent = on ? 'Disattiva audio' : 'Attiva audio';
    });
    syncPlay();
  }

  /* Metodo: lo stelo si disegna con lo scroll, le fasi si accendono, il fiore cresce */
  var paths = document.querySelectorAll('.bf-metodo__line path');
  if (paths.length) {
    var flower = document.getElementById('bf-flower');
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight || 800;
      var k = 0;
      paths.forEach(function (p) {
        var r = p.ownerSVGElement.getBoundingClientRect();
        k = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.82 - r.top) / Math.max(r.height, 1)));
        p.style.strokeDashoffset = String(1 - k);
        var row = p.closest('.bf-metodo__row');
        if (row) row.classList.toggle('is-on', reduce || k >= 0.46);
        var stem = p.closest('.bf-metodo__stem');
        if (stem) stem.querySelectorAll('.bf-leaf').forEach(function (l) {
          var t = parseFloat(l.getAttribute('data-t')) || 0;
          var a = parseFloat(l.getAttribute('data-r')) || 0;
          var s = reduce ? 1 : Math.min(1, Math.max(0, (k - t) / 0.12));
          var e = 1 - Math.pow(1 - s, 3);
          l.style.opacity = String(e);
          l.style.transform = 'rotate(' + (a * (0.4 + 0.6 * e)) + 'deg) scale(' + e + ')';
        });
      });
      if (flower) {
        flower.style.transform = 'scale(' + (0.3 + 0.7 * k) + ')';
        flower.style.opacity = String(0.3 + 0.7 * k);
      }
    };
    var onScroll = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* Lavori: filtro per categoria (?categoria=slug) */
  var filtri = document.querySelector('.bf-filtri');
  if (filtri) {
    var cards = document.querySelectorAll('[data-cats]');
    var count = document.querySelector('.bf-filtri__count');
    var apply = function (cat, push) {
      var n = 0;
      cards.forEach(function (c) {
        var show = !cat || (' ' + c.getAttribute('data-cats') + ' ').indexOf(' ' + cat + ' ') > -1;
        c.parentElement.hidden = !show;
        if (show) n++;
      });
      filtri.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', (b.getAttribute('data-filter') || '') === (cat || '') ? 'true' : 'false');
      });
      if (count) count.textContent = n + (n === 1 ? ' progetto' : ' progetti');
      if (push) {
        try {
          var u = new URL(window.location.href);
          if (cat) u.searchParams.set('categoria', cat); else u.searchParams.delete('categoria');
          window.history.replaceState(null, '', u);
        } catch (e) {}
      }
    };
    filtri.hidden = false;
    filtri.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) apply(b.getAttribute('data-filter') || '', true);
    });
    var start = '';
    try { start = new URL(window.location.href).searchParams.get('categoria') || ''; } catch (e) {}
    apply(start, false);
  }

  /* Galleria progetto: lightbox con frecce e tastiera */
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (links.length && window.HTMLDialogElement) {
    var dlg = document.createElement('dialog');
    dlg.className = 'bf-lightbox';
    dlg.setAttribute('aria-label', 'Immagine ingrandita');
    dlg.innerHTML = '<figure class="bf-lightbox__fig"><img alt=""></figure>' +
      '<button type="button" class="bf-lightbox__close" aria-label="Chiudi">&times;</button>' +
      (links.length > 1 ? '<button type="button" class="bf-lightbox__prev" aria-label="Immagine precedente">&lsaquo;</button>' +
        '<button type="button" class="bf-lightbox__next" aria-label="Immagine successiva">&rsaquo;</button>' : '');
    document.body.appendChild(dlg);
    var big = dlg.querySelector('img');
    var idx = 0, opener = null;
    var show = function (i) {
      idx = (i + links.length) % links.length;
      big.src = links[idx].getAttribute('href');
      var th = links[idx].querySelector('img');
      big.alt = th ? th.alt : '';
    };
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        opener = a;
        show(i);
        dlg.showModal();
      });
    });
    dlg.addEventListener('click', function (e) {
      if (e.target.closest('.bf-lightbox__close') || e.target === dlg || e.target.classList.contains('bf-lightbox__fig')) dlg.close();
      else if (e.target.closest('.bf-lightbox__prev')) show(idx - 1);
      else if (e.target.closest('.bf-lightbox__next')) show(idx + 1);
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  }
})();
