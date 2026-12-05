(function () {
  'use strict';

  var PREF_KEY = 'kaygi-kurdu-tercih-v1';
  var PLAN_KEY = 'kaygi-kurdu-aliskanlik-v1';
  var THEMES = ['acik', 'sepya', 'koyu'];
  var SCALES = [100, 110, 120];
  var THEME_COLORS = { acik: '#202020', sepya: '#3a3126', koyu: '#14171c' };

  var HABITS = [
    { id: 'meditasyon', ad: 'Meditasyon', grup: 'Kurdunu tanı', ornek: 'Sabah dişlerimi fırçaladıktan sonra salonda 2 dakika meditasyon yapacağım.' },
    { id: 'gunluk', ad: 'Günlük tutmak', grup: 'Kurdunu tanı', ornek: 'Uyumadan önce 10 dakika duygularım ve gereksinimlerim hakkında yazacağım.' },
    { id: 'uyku', ad: 'Uyku', grup: 'Bedensel', ornek: 'Saat 22.00 olunca ekranları kapatıp yatak odasının dışında şarja takacağım.' },
    { id: 'egzersiz', ad: 'Egzersiz', grup: 'Bedensel', ornek: 'Akşam eve gelince 10 dakikalık tempolu bir yürüyüşe çıkacağım.' },
    { id: 'beslenme', ad: 'Beslenme', grup: 'Bedensel', ornek: 'Market alışverişinden önce bir meyve yiyeceğim.' },
    { id: 'arkadas-konus', ad: 'Arkadaşlarla konuşmak', grup: 'Sosyal', ornek: 'Her ayın ilk pazartesi günü yakın bir arkadaşımı arayacağım.' },
    { id: 'yeni-arkadas', ad: 'Yeni arkadaşlar edinmek', grup: 'Sosyal', ornek: 'Her hafta seçtiğim bir kursa veya gönüllü buluşmasına katılacağım.' },
    { id: 'ogrenmek', ad: 'Öğrenmek', grup: 'Gelişim', ornek: 'Her pazar akşamı 30 dakika yeni bir beceri ya da tarif çalışacağım.' },
    { id: 'karakter', ad: 'Karakter geliştirir', grup: 'Gelişim', ornek: 'Öfkelendiğim bir mesajı göndermeden önce bir saat bekleyeceğim.' }
  ];

  var DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

  function loadJson(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* ignore storage quota errors */
    }
  }

  var pref = loadJson(PREF_KEY, { tema: 'acik', olcek: 100 });
  if (THEMES.indexOf(pref.tema) === -1) pref.tema = 'acik';
  if (SCALES.indexOf(pref.olcek) === -1) pref.olcek = 100;

  var plan = loadJson(PLAN_KEY, {
    secili: {},
    aktifAliskanlik: 'meditasyon',
    notMetin: HABITS[0].ornek,
    gunler: [0, 0, 0, 0, 0, 0, 0]
  });
  if (!plan.secili || typeof plan.secili !== 'object') plan.secili = {};
  if (!Array.isArray(plan.gunler) || plan.gunler.length !== 7) plan.gunler = [0, 0, 0, 0, 0, 0, 0];

  function applyPref() {
    document.documentElement.setAttribute('data-tema', pref.tema);
    document.documentElement.style.setProperty('--okuma-olcek', (pref.olcek / 100).toFixed(2));

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', THEME_COLORS[pref.tema] || '#202020');

    var temaBtns = document.querySelectorAll('[data-tema-btn]');
    for (var i = 0; i < temaBtns.length; i++) {
      var active = temaBtns[i].getAttribute('data-tema-btn') === pref.tema;
      temaBtns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
      temaBtns[i].classList.toggle('aktif', active);
    }

    var scaleBtn = document.getElementById('yazi-olcek-btn');
    if (scaleBtn) {
      scaleBtn.textContent = 'Aa ' + pref.olcek + '%';
      scaleBtn.classList.toggle('olcekli', pref.olcek !== 100);
    }
  }

  function updateProgressBar() {
    var bar = document.getElementById('okuma-ilerleme-ic');
    if (!bar) return;
    var doc = document.documentElement;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    var ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    bar.style.width = (ratio * 100).toFixed(1) + '%';
  }

  function renderPlanner() {
    var grid = document.getElementById('aliskanlik-izgara');
    var countEl = document.getElementById('aliskanlik-sayac');
    var fillEl = document.getElementById('aliskanlik-cubuk-ic');
    var noteInput = document.getElementById('plan-not-girdi');
    var activeLabel = document.getElementById('aktif-aliskanlik-ad');
    var daysEl = document.getElementById('haftalik-iz');
    if (!grid) return;

    var checkedCount = 0;
    grid.innerHTML = '';

    HABITS.forEach(function (h, idx) {
      var isDone = Boolean(plan.secili[h.id]);
      if (isDone) checkedCount++;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'aliskanlik-oge' + (isDone ? ' tamam' : '') + (plan.aktifAliskanlik === h.id ? ' odak' : '');
      btn.setAttribute('aria-pressed', isDone ? 'true' : 'false');

      var check = document.createElement('span');
      check.className = 'aliskanlik-isaret';
      check.textContent = isDone ? '✓' : String(idx + 1);

      var body = document.createElement('span');
      body.className = 'aliskanlik-metin';

      var title = document.createElement('strong');
      title.textContent = h.ad;

      var group = document.createElement('small');
      group.textContent = h.grup;

      body.appendChild(title);
      body.appendChild(group);
      btn.appendChild(check);
      btn.appendChild(body);

      btn.addEventListener('click', function () {
        plan.secili[h.id] = !plan.secili[h.id];
        plan.aktifAliskanlik = h.id;
        if (!plan.ozelNot) {
          plan.notMetin = h.ornek;
        }
        saveJson(PLAN_KEY, plan);
        renderPlanner();
      });

      grid.appendChild(btn);
    });

    if (countEl) countEl.textContent = checkedCount + ' / ' + HABITS.length + ' seçildi';
    if (fillEl) fillEl.style.width = Math.round((checkedCount / HABITS.length) * 100) + '%';

    var activeObj = HABITS[0];
    for (var i = 0; i < HABITS.length; i++) {
      if (HABITS[i].id === plan.aktifAliskanlik) {
        activeObj = HABITS[i];
        break;
      }
    }
    if (activeLabel) activeLabel.textContent = activeObj.ad;
    if (noteInput && document.activeElement !== noteInput) {
      noteInput.value = plan.notMetin || activeObj.ornek;
    }

    if (daysEl) {
      daysEl.innerHTML = '';
      DAYS.forEach(function (d, dIdx) {
        var state = plan.gunler[dIdx] || 0; // 0: empty, 1: circle, 2: cross
        var dBtn = document.createElement('button');
        dBtn.type = 'button';
        dBtn.className = 'gun-kutu durum-' + state;
        dBtn.setAttribute('aria-label', d + ' durumu: ' + (state === 1 ? 'yapıldı' : state === 2 ? 'atlandı' : 'boş'));

        var nameSpan = document.createElement('span');
        nameSpan.className = 'gun-ad';
        nameSpan.textContent = d;

        var markSpan = document.createElement('span');
        markSpan.className = 'gun-isaret';
        markSpan.textContent = state === 1 ? '⭕' : state === 2 ? '❌' : '·';

        dBtn.appendChild(nameSpan);
        dBtn.appendChild(markSpan);
        dBtn.addEventListener('click', function () {
          plan.gunler[dIdx] = (state + 1) % 3;
          saveJson(PLAN_KEY, plan);
          renderPlanner();
        });
        daysEl.appendChild(dBtn);
      });
    }
  }

  function init() {
    applyPref();
    updateProgressBar();
    renderPlanner();

    var temaBtns = document.querySelectorAll('[data-tema-btn]');
    for (var i = 0; i < temaBtns.length; i++) {
      temaBtns[i].addEventListener('click', function () {
        pref.tema = this.getAttribute('data-tema-btn') || 'acik';
        saveJson(PREF_KEY, pref);
        applyPref();
      });
    }

    var scaleBtn = document.getElementById('yazi-olcek-btn');
    if (scaleBtn) {
      scaleBtn.addEventListener('click', function () {
        var idx = SCALES.indexOf(pref.olcek);
        pref.olcek = SCALES[(idx + 1) % SCALES.length];
        saveJson(PREF_KEY, pref);
        applyPref();
      });
    }

    var noteInput = document.getElementById('plan-not-girdi');
    if (noteInput) {
      noteInput.addEventListener('input', function () {
        plan.notMetin = noteInput.value;
        plan.ozelNot = Boolean(noteInput.value.trim());
        saveJson(PLAN_KEY, plan);
      });
    }

    var resetBtn = document.getElementById('plan-sifirla-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        plan = {
          secili: {},
          aktifAliskanlik: 'meditasyon',
          notMetin: HABITS[0].ornek,
          ozelNot: false,
          gunler: [0, 0, 0, 0, 0, 0, 0]
        };
        saveJson(PLAN_KEY, plan);
        renderPlanner();
      });
    }

    var printBtn = document.getElementById('plan-yazdir-btn');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    window.addEventListener('scroll', updateProgressBar, { passive: true });
    window.addEventListener('resize', updateProgressBar, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* 12 Aralık 2026 lansmanına dek GitHub Pages üzerinde ← Rehberler bağlantısını GitHub giriş vitrinine yönlendir */
(function(){if(typeof location==="undefined"||!location.hostname.endsWith("github.io"))return;if(Date.now()>=Date.parse("2026-12-12T00:00:00+03:00"))return;var fn=function(){document.querySelectorAll('a[href*="miracbarisusta.com/rehberler"]').forEach(function(a){a.href="https://github.com/hypothermia15#rehberler";});};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fn);else fn();})();
