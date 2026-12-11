/* ==========================================================================
   Ruhsal Gelişim Atlası — Ortak Bilimsel Derinlik & Kullanışlılık Eki (v1.0)
   Doç. Dr. Miraç Barış Usta (OMÜ Tıp Fakültesi ÇRS AD)
   - Özgün simülasyon/oyun koduna dokunmadan bilimsel derinlik, ÇRS vaka modu,
     PubMed/Crossref doğrulamalı DOI kütüphanesi, Açık/Sepya/Koyu tema,
     A−/Aa/A+ yazı ölçeği ve / · Ctrl+K anlık arama ekler.
   - Kişisel/klinik veri saklamaz; localStorage yalnızca arayüz tercihleri içindir.
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ATLAS_EK;
  if (!DATA || !Array.isArray(DATA.kaynaklar)) return;

  var THEME_KEY = 'atlas_ek_tema';
  var FS_KEY = 'atlas_ek_fs';
  var VALID_THEMES = ['acik', 'sepya', 'koyu'];
  var VALID_FS = ['s', 'm', 'l'];

  function readPref(key, allowed, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return allowed.indexOf(v) !== -1 ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writePref(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      /* depolama kapaliysa sessizce yoksay */
    }
  }

  var state = {
    theme: readPref(THEME_KEY, VALID_THEMES, 'acik'),
    fs: readPref(FS_KEY, VALID_FS, 'm'),
    tab: 'bilim',
    bibTheme: 'Tümü',
    bibSort: 'year-desc',
    bibQuery: ''
  };

  function ensureFonts() {
    if (document.querySelector('link[href*="Source+Serif+4"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&display=swap';
    document.head.appendChild(link);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function norm(str) {
    return String(str == null ? '' : str)
      .toLocaleLowerCase('tr-TR')
      .replace(/İ/g, 'i')
      .replace(/ı/g, 'i');
  }

  var refById = {};
  DATA.kaynaklar.forEach(function (r) {
    refById[r.id] = r;
  });

  var rootEl = null;
  var drawerEl = null;
  var fabEl = null;
  var modalEl = null;
  var searchInputEl = null;
  var searchListEl = null;

  function applyPrefs() {
    [rootEl, drawerEl, fabEl, modalEl].forEach(function (el) {
      if (!el) return;
      el.setAttribute('data-ab-theme', state.theme);
      el.setAttribute('data-ab-fs', state.fs);
    });
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-ab-set-theme]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-ab-set-theme') === state.theme ? 'true' : 'false');
    });
    rootEl.querySelectorAll('[data-ab-set-fs]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-ab-set-fs') === state.fs ? 'true' : 'false');
    });
  }

  function openDrawer() {
    if (!drawerEl) return;
    drawerEl.hidden = false;
    drawerEl.scrollTop = 0;
    if (fabEl) fabEl.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    if (!drawerEl) return;
    drawerEl.hidden = true;
    if (fabEl) fabEl.setAttribute('aria-expanded', 'false');
  }

  function setTab(tabName) {
    state.tab = tabName;
    if (!rootEl) return;
    rootEl.querySelectorAll('.ab-tab').forEach(function (btn) {
      btn.setAttribute('aria-selected', btn.getAttribute('data-ab-tab') === tabName ? 'true' : 'false');
    });
    rootEl.querySelectorAll('.ab-panel').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-ab-panel') !== tabName;
    });
  }

  function jumpToTarget(tabName, elementId) {
    if (DATA.mode === 'drawer') {
      openDrawer();
    }
    setTab(tabName);
    if (tabName === 'kaynakca') {
      state.bibTheme = 'Tümü';
      state.bibQuery = '';
      renderBib();
    }
    setTimeout(function () {
      var el = elementId ? document.getElementById(elementId) : document.getElementById('atlas-ek-bolumu');
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ab-flash');
      setTimeout(function () { el.classList.remove('ab-flash'); }, 1800);
    }, 60);
  }

  function renderConcepts() {
    var html = '<div class="ab-grid">';
    (DATA.kavramlar || []).forEach(function (k) {
      var refsHtml = '';
      if (Array.isArray(k.refs) && k.refs.length) {
        refsHtml = '<div class="ab-ref-row">' + k.refs.map(function (rid) {
          var r = refById[rid];
          if (!r) return '';
          return '<button type="button" class="ab-ref-pill" data-ab-jump-ref="' + esc(r.id) + '">' +
            esc(r.yazar) + ' (' + esc(r.yil) + ')</button>';
        }).join('') + '</div>';
      }
      html += '<article class="ab-card" id="ab-kavram-' + esc(k.id) + '">' +
        '<div class="ab-card-top">' +
          '<span class="ab-chip">' + esc(k.etiket || 'Bilimsel Derinlik') + '</span>' +
          (k.yas ? '<span class="ab-age">' + esc(k.yas) + '</span>' : '') +
        '</div>' +
        '<h3>' + esc(k.baslik) + '</h3>' +
        '<p>' + esc(k.ozet) + '</p>' +
        (k.klinik ? '<div class="ab-clinical-box"><strong>Klinik &amp; Gelişimsel Bağlantı:</strong> ' + esc(k.klinik) + '</div>' : '') +
        refsHtml +
      '</article>';
    });
    html += '</div>';
    return html;
  }

  function renderCases() {
    var html = '<div class="ab-case-list">';
    (DATA.vakalar || []).forEach(function (v, idx) {
      var refsHtml = '';
      if (Array.isArray(v.refs) && v.refs.length) {
        refsHtml = '<div class="ab-ref-row">' + v.refs.map(function (rid) {
          var r = refById[rid];
          if (!r) return '';
          return '<button type="button" class="ab-ref-pill" data-ab-jump-ref="' + esc(r.id) + '">' +
            esc(r.yazar) + ' (' + esc(r.yil) + ')</button>';
        }).join('') + '</div>';
      }
      html += '<article class="ab-case" id="ab-vaka-' + esc(v.id) + '">' +
        '<div class="ab-case-head">' +
          '<h3>Vaka ' + (idx + 1) + ': ' + esc(v.baslik) + '</h3>' +
          '<span class="ab-chip">' + esc(v.yas) + '</span>' +
        '</div>' +
        '<p><strong>Başvuru / Gözlem:</strong> ' + esc(v.basvuru) + '</p>' +
        '<details>' +
          '<summary>▸ Mekanizma, Kanıta Dayalı Yaklaşım ve Sınırları Aç</summary>' +
          '<div class="ab-case-cols">' +
            '<div class="ab-case-box"><b>Nörobiyolojik / Kuramsal Mekanizma</b>' + esc(v.mekanizma) + '</div>' +
            '<div class="ab-case-box"><b>Kanıta Dayalı Klinik / Eğitsel Yaklaşım</b>' + esc(v.yaklasim) + '</div>' +
          '</div>' +
          '<div class="ab-case-limit"><strong>Klinik Sınır:</strong> ' + esc(v.sinir) + '</div>' +
          refsHtml +
        '</details>' +
      '</article>';
    });
    html += '</div>';
    return html;
  }

  function renderBib() {
    var listEl = rootEl && rootEl.querySelector('#ab-bib-list');
    var countEl = rootEl && rootEl.querySelector('#ab-bib-count');
    var qEl = rootEl && rootEl.querySelector('#ab-bib-search');
    if (!listEl) return;
    if (qEl && qEl.value !== state.bibQuery) qEl.value = state.bibQuery;

    rootEl.querySelectorAll('[data-ab-bib-theme]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-ab-bib-theme') === state.bibTheme ? 'true' : 'false');
    });

    var q = norm(state.bibQuery.trim());
    var items = DATA.kaynaklar.filter(function (r) {
      if (state.bibTheme !== 'Tümü' && r.tema !== state.bibTheme) return false;
      if (!q) return true;
      var hay = norm([r.yazar, r.yil, r.dergi, r.baslik, r.doi, r.pmid, r.tur, r.tema, r.not].join(' '));
      return hay.indexOf(q) !== -1;
    });

    items.sort(function (a, b) {
      return state.bibSort === 'year-asc' ? (a.yil - b.yil) : (b.yil - a.yil);
    });

    if (countEl) {
      countEl.textContent = items.length + ' / ' + DATA.kaynaklar.length + ' doğrulanmış hakemli çalışma listeleniyor';
    }

    if (!items.length) {
      listEl.innerHTML = '<div class="ab-bib-item"><p class="ab-bib-note">Süzgece uyan kaynak bulunamadı.</p></div>';
      return;
    }

    listEl.innerHTML = items.map(function (r) {
      var doiUrl = 'https://doi.org/' + encodeURIComponent(r.doi).replace(/%2F/g, '/');
      var pmHtml = r.pmid
        ? '<a href="https://pubmed.ncbi.nlm.nih.gov/' + esc(r.pmid) + '/" target="_blank" rel="noopener">PubMed PMID: ' + esc(r.pmid) + ' ↗</a>'
        : '';
      return '<article class="ab-bib-item" id="ab-ref-' + esc(r.id) + '">' +
        '<div class="ab-bib-meta">' +
          '<span class="ab-badge-ok">' + esc(r.tur || 'Hakemli') + '</span>' +
          '<span class="ab-chip">' + esc(r.tema || 'Temel') + '</span>' +
          '<span>' + esc(r.yazar) + ' (' + esc(r.yil) + ') · <em>' + esc(r.dergi) + '</em></span>' +
        '</div>' +
        '<h4 class="ab-bib-title">' + esc(r.baslik) + '</h4>' +
        (r.not ? '<p class="ab-bib-note">' + esc(r.not) + '</p>' : '') +
        '<div class="ab-bib-links">' +
          '<a href="' + doiUrl + '" target="_blank" rel="noopener">DOI: ' + esc(r.doi) + ' ↗</a>' +
          pmHtml +
        '</div>' +
      '</article>';
    }).join('');
  }

  function buildSearchIndex() {
    var entries = [];
    (DATA.kavramlar || []).forEach(function (k) {
      entries.push({
        kind: 'Bilimsel Derinlik',
        tab: 'bilim',
        target: 'ab-kavram-' + k.id,
        title: k.baslik,
        snippet: k.ozet + ' ' + (k.klinik || ''),
        hay: norm([k.etiket, k.yas, k.baslik, k.ozet, k.klinik].join(' '))
      });
    });
    (DATA.vakalar || []).forEach(function (v, idx) {
      entries.push({
        kind: 'Klinik Vaka ' + (idx + 1),
        tab: 'vaka',
        target: 'ab-vaka-' + v.id,
        title: v.baslik + ' (' + v.yas + ')',
        snippet: v.basvuru,
        hay: norm([v.baslik, v.yas, v.basvuru, v.mekanizma, v.yaklasim].join(' '))
      });
    });
    (DATA.kaynaklar || []).forEach(function (r) {
      entries.push({
        kind: 'Kaynakça · ' + r.yil,
        tab: 'kaynakca',
        target: 'ab-ref-' + r.id,
        title: r.yazar + ' (' + r.yil + ') — ' + r.baslik,
        snippet: r.dergi + ' · DOI: ' + r.doi + (r.not ? ' — ' + r.not : ''),
        hay: norm([r.yazar, r.yil, r.dergi, r.baslik, r.doi, r.pmid, r.tur, r.tema, r.not].join(' '))
      });
    });
    return entries;
  }

  var searchIndex = buildSearchIndex();

  function renderSearchResults(qRaw) {
    if (!searchListEl) return;
    var q = norm(String(qRaw || '').trim());
    var hits = q
      ? searchIndex.filter(function (e) { return e.hay.indexOf(q) !== -1; }).slice(0, 18)
      : searchIndex.slice(0, 10);
    if (!hits.length) {
      searchListEl.innerHTML = '<p class="ab-bib-note">Eşleşen kavram, vaka veya DOI bulunamadı.</p>';
      return;
    }
    searchListEl.innerHTML = hits.map(function (h, i) {
      return '<button type="button" class="ab-hit" data-ab-hit="' + i + '">' +
        '<small>' + esc(h.kind) + '</small>' +
        '<strong>' + esc(h.title) + '</strong>' +
        '<span>' + esc(h.snippet.slice(0, 150)) + (h.snippet.length > 150 ? '…' : '') + '</span>' +
      '</button>';
    }).join('');
    searchListEl._hits = hits;
  }

  function openSearch() {
    if (!modalEl) return;
    modalEl.hidden = false;
    if (searchInputEl) {
      searchInputEl.value = '';
      renderSearchResults('');
      setTimeout(function () { searchInputEl.focus(); }, 20);
    }
  }

  function closeSearch() {
    if (!modalEl) return;
    modalEl.hidden = true;
  }

  function buildInnerHtml() {
    var themes = ['Tümü'];
    DATA.kaynaklar.forEach(function (r) {
      if (r.tema && themes.indexOf(r.tema) === -1) themes.push(r.tema);
    });

    var pusulaHtml = (DATA.pusula || []).map(function (p) {
      return '<div class="ab-pusula-card"><b>' + esc(p.k) + '</b>' + esc(p.v) + '</div>';
    }).join('');

    var relatedHtml = (DATA.ilgili || []).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.ad) + ' ↗</a>';
    }).join('');

    var closeDrawerBtn = DATA.mode === 'drawer'
      ? '<button type="button" class="ab-btn ab-primary" id="ab-drawer-close">✕ Etkileşimli Ekrana Dön</button>'
      : '';

    return '<div class="ab-container" id="atlas-ek-bolumu">' +
      '<header class="ab-header">' +
        '<div class="ab-topbar">' +
          '<div class="ab-eyebrow">' +
            '<a class="ab-back-link" href="https://github.com/hypothermia15#rehberler" target="_blank" rel="noopener">← Tüm Rehberler</a>' +
            '<span aria-hidden="true">·</span>' +
            '<span>' + esc(DATA.eyebrow || 'Ruhsal Gelişim Atlası Eki · Doç. Dr. Miraç Barış Usta') + '</span>' +
          '</div>' +
          '<div class="ab-tools">' +
            '<button type="button" class="ab-btn" id="ab-open-search" title="Anlık arama (/ veya Ctrl+K)">🔎 Ara (/)</button>' +
            '<div class="ab-seg" role="group" aria-label="Okuma teması">' +
              '<button type="button" class="ab-seg-btn" data-ab-set-theme="acik" aria-pressed="true">☀ Açık</button>' +
              '<button type="button" class="ab-seg-btn" data-ab-set-theme="sepya" aria-pressed="false">📜 Sepya</button>' +
              '<button type="button" class="ab-seg-btn" data-ab-set-theme="koyu" aria-pressed="false">☾ Koyu</button>' +
            '</div>' +
            '<div class="ab-seg" role="group" aria-label="Yazı boyutu">' +
              '<button type="button" class="ab-seg-btn" data-ab-set-fs="s" aria-pressed="false" title="Küçük yazı">A−</button>' +
              '<button type="button" class="ab-seg-btn" data-ab-set-fs="m" aria-pressed="true" title="Standart yazı">Aa</button>' +
              '<button type="button" class="ab-seg-btn" data-ab-set-fs="l" aria-pressed="false" title="Büyük yazı">A+</button>' +
            '</div>' +
            closeDrawerBtn +
          '</div>' +
        '</div>' +
        '<h2 class="ab-title">' + esc(DATA.title) + '</h2>' +
        '<p class="ab-subtitle">' + esc(DATA.subtitle) + '</p>' +
        '<div class="ab-pusula">' + pusulaHtml + '</div>' +
      '</header>' +

      '<nav class="ab-tabs" role="tablist" aria-label="Bilimsel ek sekmeleri">' +
        '<button type="button" class="ab-tab" role="tab" data-ab-tab="bilim" aria-selected="true">Bilimsel Derinlik <span class="ab-tab-badge">' + (DATA.kavramlar || []).length + '</span></button>' +
        '<button type="button" class="ab-tab" role="tab" data-ab-tab="vaka" aria-selected="false">Klinik Vakalar &amp; Uygulama <span class="ab-tab-badge">' + (DATA.vakalar || []).length + '</span></button>' +
        '<button type="button" class="ab-tab" role="tab" data-ab-tab="kaynakca" aria-selected="false">Doğrulanmış Kaynakça <span class="ab-tab-badge">' + DATA.kaynaklar.length + ' DOI</span></button>' +
      '</nav>' +

      '<section class="ab-panel" data-ab-panel="bilim">' + renderConcepts() + '</section>' +
      '<section class="ab-panel" data-ab-panel="vaka" hidden>' + renderCases() + '</section>' +
      '<section class="ab-panel" data-ab-panel="kaynakca" hidden>' +
        '<div class="ab-bib-bar">' +
          '<input type="search" id="ab-bib-search" class="ab-input" placeholder="Yazar, yıl, kavram veya DOI ara…">' +
          '<select id="ab-bib-sort" class="ab-select" aria-label="Kaynakça sıralaması">' +
            '<option value="year-desc">En güncel önce (yeniden eskiye)</option>' +
            '<option value="year-asc">Kronolojik (eskiden yeniye)</option>' +
          '</select>' +
        '</div>' +
        '<div class="ab-themes">' + themes.map(function (t) {
          return '<button type="button" class="ab-theme-chip" data-ab-bib-theme="' + esc(t) + '" aria-pressed="' + (t === 'Tümü' ? 'true' : 'false') + '">' + esc(t) + '</button>';
        }).join('') + '</div>' +
        '<p class="ab-bib-count" id="ab-bib-count"></p>' +
        '<div class="ab-bib-list" id="ab-bib-list"></div>' +
      '</section>' +

      '<footer class="ab-footer">' +
        '<div class="ab-related">' + relatedHtml + '</div>' +
        '<p class="ab-footnote"><strong>Özgün Eser &amp; Uyarlama:</strong> ' + esc(DATA.originalCredit) + ' · <strong>Gizlilik (KVKK):</strong> Bu rehber %100 tarayıcınızda çalışır; hiçbir kişisel veri, yanıt veya klinik not sunucuya gönderilmez ya da saklanmaz (yalnızca tema ve yazı boyutu tercihi cihazınızda tutulur).</p>' +
      '</footer>' +
    '</div>';
  }

  function isTypingTarget(target) {
    if (!target) return false;
    var tag = (target.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function isActiveCognitiveTrial() {
    var menu = document.getElementById('menu-principal');
    if (menu && menu.classList.contains('cache')) return true;
    return false;
  }

  function mount() {
    ensureFonts();

    if (DATA.mode === 'drawer') {
      drawerEl = document.createElement('div');
      drawerEl.className = 'ab-drawer ab-root';
      drawerEl.setAttribute('role', 'dialog');
      drawerEl.setAttribute('aria-modal', 'true');
      drawerEl.setAttribute('aria-label', DATA.title || 'Ruhsal Gelişim Atlası Bilimsel Eki');
      drawerEl.hidden = true;
      drawerEl.innerHTML = buildInnerHtml();
      document.body.appendChild(drawerEl);
      rootEl = drawerEl;
    } else {
      rootEl = document.createElement('section');
      rootEl.className = 'ab-inline-host ab-root';
      rootEl.setAttribute('aria-label', DATA.title || 'Ruhsal Gelişim Atlası Bilimsel Eki');
      rootEl.innerHTML = buildInnerHtml();
      var mountTarget = DATA.mountSelector ? document.querySelector(DATA.mountSelector) : null;
      (mountTarget || document.body).appendChild(rootEl);
    }

    fabEl = document.createElement('button');
    fabEl.type = 'button';
    fabEl.className = 'ab-fab';
    fabEl.id = 'ab-fab-btn';
    fabEl.setAttribute('aria-label', 'Ruhsal Gelişim Atlası bilimsel ekini aç');
    if (DATA.mode === 'drawer') fabEl.setAttribute('aria-expanded', 'false');
    fabEl.innerHTML = '<span>📚 Atlas Eki · ' + DATA.kaynaklar.length + ' DOI</span><kbd>/</kbd>';
    var fabHost = DATA.fabInSelector ? document.querySelector(DATA.fabInSelector) : null;
    if (fabHost) {
      fabEl.classList.add('ab-fab-inline');
      fabHost.appendChild(fabEl);
    } else {
      document.body.appendChild(fabEl);
    }
    if (DATA.extraTriggerSelector) {
      document.querySelectorAll(DATA.extraTriggerSelector).forEach(function (el) {
        el.addEventListener('click', function (ev) {
          ev.preventDefault();
          if (DATA.mode === 'drawer') openDrawer();
          else {
            var target = document.getElementById('atlas-ek-bolumu');
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });
    }

    modalEl = document.createElement('div');
    modalEl.className = 'ab-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Atlas eki içinde arama');
    modalEl.hidden = true;
    modalEl.innerHTML =
      '<div class="ab-modal-box">' +
        '<div class="ab-modal-head">' +
          '<span aria-hidden="true">🔎</span>' +
          '<input type="search" id="ab-modal-input" placeholder="Kavram, klinik vaka, yazar veya DOI ara… (Esc kapatır)">' +
          '<button type="button" class="ab-btn" id="ab-modal-close">Kapat</button>' +
        '</div>' +
        '<div class="ab-modal-results" id="ab-modal-results"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    searchInputEl = modalEl.querySelector('#ab-modal-input');
    searchListEl = modalEl.querySelector('#ab-modal-results');

    fabEl.addEventListener('click', function () {
      if (DATA.mode === 'drawer') {
        openDrawer();
      } else {
        var el = document.getElementById('atlas-ek-bolumu');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    rootEl.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t) return;
      var closeBtn = t.closest('#ab-drawer-close');
      if (closeBtn) { closeDrawer(); return; }

      var openSearchBtn = t.closest('#ab-open-search');
      if (openSearchBtn) { openSearch(); return; }

      var themeBtn = t.closest('[data-ab-set-theme]');
      if (themeBtn) {
        state.theme = themeBtn.getAttribute('data-ab-set-theme');
        writePref(THEME_KEY, state.theme);
        applyPrefs();
        return;
      }

      var fsBtn = t.closest('[data-ab-set-fs]');
      if (fsBtn) {
        state.fs = fsBtn.getAttribute('data-ab-set-fs');
        writePref(FS_KEY, state.fs);
        applyPrefs();
        return;
      }

      var tabBtn = t.closest('[data-ab-tab]');
      if (tabBtn) {
        setTab(tabBtn.getAttribute('data-ab-tab'));
        return;
      }

      var bibChip = t.closest('[data-ab-bib-theme]');
      if (bibChip) {
        state.bibTheme = bibChip.getAttribute('data-ab-bib-theme');
        renderBib();
        return;
      }

      var refJump = t.closest('[data-ab-jump-ref]');
      if (refJump) {
        jumpToTarget('kaynakca', 'ab-ref-' + refJump.getAttribute('data-ab-jump-ref'));
      }
    });

    var bibSearch = rootEl.querySelector('#ab-bib-search');
    if (bibSearch) {
      bibSearch.addEventListener('input', function () {
        state.bibQuery = bibSearch.value;
        renderBib();
      });
    }
    var bibSort = rootEl.querySelector('#ab-bib-sort');
    if (bibSort) {
      bibSort.addEventListener('change', function () {
        state.bibSort = bibSort.value;
        renderBib();
      });
    }

    modalEl.addEventListener('click', function (ev) {
      if (ev.target === modalEl || ev.target.closest('#ab-modal-close')) {
        closeSearch();
        return;
      }
      var hitBtn = ev.target.closest('[data-ab-hit]');
      if (hitBtn && searchListEl._hits) {
        var h = searchListEl._hits[Number(hitBtn.getAttribute('data-ab-hit'))];
        if (h) {
          closeSearch();
          jumpToTarget(h.tab, h.target);
        }
      }
    });

    searchInputEl.addEventListener('input', function () {
      renderSearchResults(searchInputEl.value);
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (modalEl && !modalEl.hidden) { closeSearch(); return; }
        if (drawerEl && !drawerEl.hidden) { closeDrawer(); return; }
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
        if (isActiveCognitiveTrial()) return;
        ev.preventDefault();
        openSearch();
        return;
      }
      if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (isTypingTarget(ev.target) || isActiveCognitiveTrial()) return;
        ev.preventDefault();
        openSearch();
      }
    });

    renderBib();
    applyPrefs();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
