// File: tts-sman1cluring.js v7.0 - FIXED & ENHANCED
// Fix: READ_ALL_SELECTOR valid, hoverTimer race, pause state, try-catch,
//      fallback selector, rate/voice control, keyboard shortcuts, localStorage,
//      beforeunload cleanup, visibilitychange auto-pause, progress bar, baca seleksi
(function () {
  'use strict';

  // ============ 0. KONFIGURASI ============
  const CONFIG = {
    DEBUG: false,
    STORAGE_KEY: 'sman1cluring_tts_prefs',
    HOVER_DELAY: 350,
    BETWEEN_ELEMENTS_DELAY: 400,
    MIN_TEXT_LENGTH: 2,
    DEFAULT_RATE: 1.0,
    ARABIC_RATE: 0.85,
    RATE_MIN: 0.5,
    RATE_MAX: 2.0,
    RATE_STEP: 0.1
  };

  if (!('speechSynthesis' in window)) return;
  if (document.getElementById('sman-tts-panel')) return;

  const log = (...args) => { if (CONFIG.DEBUG) console.log('[TTS]', ...args); };
  log('🚀 TTS SMAN 1 Cluring v7.0 loading...');

  // ============ 1. PREFERENSI (localStorage) ============
  const prefs = {
    hoverEnabled: 'ontouchstart' in window ? false : true,
    rate: CONFIG.DEFAULT_RATE,
    voiceURI: null
  };

  function loadPrefs() {
    try {
      const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.hoverEnabled === 'boolean') prefs.hoverEnabled = parsed.hoverEnabled;
        if (typeof parsed.rate === 'number' && parsed.rate >= CONFIG.RATE_MIN && parsed.rate <= CONFIG.RATE_MAX) {
          prefs.rate = parsed.rate;
        }
        if (typeof parsed.voiceURI === 'string') prefs.voiceURI = parsed.voiceURI;
      }
    } catch (e) { log('loadPrefs error:', e); }
  }

  function savePrefs() {
    try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(prefs)); }
    catch (e) { log('savePrefs error:', e); }
  }

  loadPrefs();

  // ============ 2. CSS ============
  const style = document.createElement('style');
  style.textContent = `
    .tts-reading-highlight {
      background-color: rgba(158,123,75,0.18) !important;
      outline: 2px solid rgba(158,123,75,0.75) !important;
      outline-offset: 3px;
      border-radius: 8px;
      transition: all 0.2s ease;
    }
    .tts-float-panel {
      position: fixed; bottom: 30px; left: 30px; z-index: 9999;
      background: var(--primary, #0a2a5e); color: #fff;
      border: 1px solid rgba(255,255,255,0.2);
      padding: 8px 16px; border-radius: 999px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      display: flex; align-items: center; gap: 8px;
      font-family: 'Inter', sans-serif; font-size: 13px;
      transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
      max-width: 90vw; backdrop-filter: blur(8px);
    }
    .tts-float-panel .tts-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #4caf50; flex-shrink: 0;
      box-shadow: 0 0 8px rgba(76,175,80,0.6);
      transition: background 0.3s ease;
    }
    .tts-float-panel button {
      border: none; border-radius: 999px;
      padding: 8px 14px; font-size: 12px; font-weight: 600;
      cursor: pointer; color: #fff; background: rgba(255,255,255,0.15);
      transition: all 0.2s ease; white-space: nowrap;
      display: flex; align-items: center; gap: 6px;
    }
    .tts-float-panel button:hover:not(:disabled) {
      background: var(--secondary, #9e7b4b); transform: translateY(-1px);
    }
    .tts-float-panel button:disabled { opacity: 0.4; cursor: not-allowed; }
    .tts-float-panel .tts-btn-primary { background: var(--secondary, #9e7b4b); }
    .tts-float-panel .tts-btn-danger { background: #b13e3e; }
    .tts-float-panel .tts-btn-icon-only {
      padding: 8px 10px; min-width: 36px; justify-content: center;
    }
    .tts-progress-bar {
      position: absolute; left: 0; bottom: 0; height: 3px;
      background: var(--secondary, #9e7b4b);
      border-radius: 0 0 999px 999px;
      transition: width 0.3s ease;
      width: 0%;
      pointer-events: none;
    }
    .tts-speed-control {
      display: inline-flex; align-items: center; gap: 4px;
      font-size: 11px; color: #fff;
    }
    .tts-speed-control select {
      background: rgba(255,255,255,0.15); color: #fff;
      border: none; border-radius: 6px; padding: 4px 6px;
      font-size: 11px; cursor: pointer;
    }
    .tts-speed-control select option { color: #000; }
    .tts-float-panel .tts-ui-expanded { display: contents; }
    @media (max-width: 768px) {
      .tts-float-panel {
        bottom: 24px; left: 20px; padding: 0;
        width: 56px; height: 56px; border-radius: 50%;
        justify-content: center; overflow: hidden;
      }
      .tts-float-panel.tts-expanded {
        width: auto; max-width: calc(100vw - 40px);
        height: auto; padding: 10px 14px; border-radius: 999px;
        flex-wrap: wrap;
      }
      .tts-float-panel .tts-ui-expanded { display: none; }
      .tts-float-panel.tts-expanded .tts-ui-expanded {
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
      }
      .tts-float-panel .tts-ui-collapsed {
        display: flex; align-items: center; justify-content: center;
        width: 100%; height: 100%; font-size: 22px; cursor: pointer;
      }
      .tts-float-panel.tts-expanded .tts-ui-collapsed { display: none; }
      .tts-float-panel .tts-btn-text { display: none; }
      .tts-float-panel.tts-expanded .tts-btn-text { display: inline; }
    }
  `;
  document.head.appendChild(style);

  // ============ 3. PANEL ============
  const panel = document.createElement('div');
  panel.id = 'sman-tts-panel';
  panel.className = 'tts-float-panel';
  panel.innerHTML = `
    <div class="tts-ui-collapsed" id="tts-collapse-toggle" title="Buka Panel Baca">
      <i class="fas fa-volume-up"></i>
    </div>
    <div class="tts-ui-expanded">
      <span id="sman-tts-dot" class="tts-dot"></span>
      <span id="sman-tts-status" style="white-space:nowrap;font-weight:500;">Siap Baca</span>
      <button id="sman-tts-all" type="button" class="tts-btn-primary" title="Baca Semua">
        <i class="fas fa-play tts-btn-icon"></i>
        <span class="tts-btn-text">Baca Semua</span>
      </button>
      <button id="sman-tts-pause" type="button" disabled title="Jeda/Lanjut">
        <i class="fas fa-pause tts-btn-icon"></i>
        <span class="tts-btn-text">Jeda</span>
      </button>
      <button id="sman-tts-stop" type="button" class="tts-btn-danger" disabled title="Stop">
        <i class="fas fa-stop tts-btn-icon"></i>
        <span class="tts-btn-text">Stop</span>
      </button>
      <button id="sman-tts-hover" type="button" title="Mode Kursor">
        <i class="fas fa-mouse-pointer tts-btn-icon"></i>
        <span class="tts-btn-text">Kursor: ON</span>
      </button>
      <button id="sman-tts-selection" type="button" class="tts-btn-icon-only" title="Baca Teks Terpilih">
        <i class="fas fa-highlighter tts-btn-icon"></i>
      </button>
      <span class="tts-speed-control">
        <label for="sman-tts-rate" style="font-size:11px;">⚡</label>
        <select id="sman-tts-rate" title="Kecepatan Baca">
          <option value="0.75">0.75x</option>
          <option value="1">1x</option>
          <option value="1.25">1.25x</option>
          <option value="1.5">1.5x</option>
          <option value="1.75">1.75x</option>
          <option value="2">2x</option>
        </select>
      </span>
    </div>
    <div class="tts-progress-bar" id="sman-tts-progress"></div>`;
  document.body.appendChild(panel);

  const dot = document.getElementById('sman-tts-dot');
  const statusText = document.getElementById('sman-tts-status');
  const btnAll = document.getElementById('sman-tts-all');
  const btnPause = document.getElementById('sman-tts-pause');
  const btnStop = document.getElementById('sman-tts-stop');
  const btnHover = document.getElementById('sman-tts-hover');
  const btnSelection = document.getElementById('sman-tts-selection');
  const rateSelect = document.getElementById('sman-tts-rate');
  const progressBar = document.getElementById('sman-tts-progress');
  const collapseToggle = document.getElementById('tts-collapse-toggle');

  // ============ 4. SELECTOR (VALID CSS — TANPA KOMENTAR) ============
  const HOVER_SELECTOR = 'h1, h2, h3, h4, p, li, a, button, th, td, span';

  // FIX BUG KRITIS #26: selector array di-join, tanpa komentar /* */
  const READ_ALL_SELECTORS = [
    // Halaman Index
    '.hero h1', '.hero p',
    '.sambutan-content .vision', '.sambutan-content .signature', '.sambutan-content p',
    '.news-card h3', '.news-card p',
    '.activity-card h3', '.activity-card p',
    '.card h3', '.card p',
    '.section-header h2',
    // Halaman Kesiswaan, Guru, Profil
    '.page-header h1', '.page-header p', '.page-header .avatar-name',
    '.section-title',
    '.section h2', '.section h3', '.section p',
    '.structure-category',
    '.structure-table th', '.structure-table td',
    '.stat-card .stat-number', '.stat-card .stat-label',
    '.info-box p',
    '.org-card h3', '.org-card p',
    '.prestasi-card h4', '.prestasi-card p',
    // Halaman Artikel List
    '.article-card h3', '.article-card p',
    '.sidebar-card h4', '.sidebar-card p',
    '.meta-badge',
    // Halaman Artikel Detail
    '.article-hero h1',
    '.article-hero .category-badge',
    '.article-meta-top span',
    '.article-body p', '.article-body strong',
    '.highlight-box h3', '.highlight-box li',
    '.quote-box',
    '.share-section h4',
    '.related-article-content h4',
    '.related-article-content span',
    '.sidebar-cta h3', '.sidebar-cta p',
    // Footer
    '.footer-bottom p'
  ];

  // FIX #8: Fallback selector generik untuk halaman baru
  const FALLBACK_SELECTORS = [
    'main h1', 'main h2', 'main h3', 'main p',
    'article h1', 'article h2', 'article h3', 'article p',
    'section h2', 'section h3', 'section p'
  ];

  const READ_ALL_SELECTOR = READ_ALL_SELECTORS.join(',');
  const FALLBACK_SELECTOR = FALLBACK_SELECTORS.join(',');

  // ============ 5. STATE ============
  let hoverEnabled = prefs.hoverEnabled;
  let isReadingAll = false, isPaused = false;
  let queue = [], currentIndex = 0, currentEl = null, hoverTimer = null;
  let currentUtterance = null;

  // Sync UI dengan prefs
  if (!hoverEnabled) {
    btnHover.querySelector('.tts-btn-text').textContent = 'Kursor: OFF';
    btnHover.style.opacity = '0.6';
  }
  rateSelect.value = String(prefs.rate);
  if (!rateSelect.value) rateSelect.value = String(CONFIG.DEFAULT_RATE);
  prefs.rate = parseFloat(rateSelect.value) || CONFIG.DEFAULT_RATE;

  // ============ 6. DETEKSI BAHASA ============
  function detectLanguage(text) {
    if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) return 'ar-SA';
    // FIX #7: cek data-lang attribute dulu, baru textContent fallback
    const toggle = document.getElementById('bilingualToggle');
    if (toggle) {
      const dataLang = (toggle.getAttribute('data-lang') || '').toUpperCase();
      if (dataLang === 'EN' || dataLang === 'EN-US') return 'en-US';
      const txt = toggle.textContent.trim().toUpperCase();
      if (txt === 'EN' || txt.startsWith('EN ') || txt === 'ENGLISH') return 'en-US';
    }
    const lang = (document.body.lang || document.documentElement.lang || 'id').toLowerCase();
    return lang.startsWith('en') ? 'en-US' : 'id-ID';
  }

  // ============ 7. VOICE ============
  let voices = [];
  function loadVoices() {
    try { voices = window.speechSynthesis.getVoices() || []; }
    catch (e) { log('loadVoices error:', e); voices = []; }
  }
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  loadVoices();

  function getVoiceForLang(lang) {
    if (voices.length === 0) loadVoices();
    // FIX #12: pilih voice dari prefs jika tersedia dan cocok bahasa
    if (prefs.voiceURI) {
      const saved = voices.find(v => v.voiceURI === prefs.voiceURI && v.lang.startsWith(lang.split('-')[0]));
      if (saved) return saved;
    }
    const langCode = lang.split('-')[0];
    const defaultVoice = voices.find(v => v.lang === lang && v.default);
    if (defaultVoice) return defaultVoice;
    const exactMatch = voices.find(v => v.lang === lang);
    if (exactMatch) return exactMatch;
    return voices.find(v => v.lang.startsWith(langCode)) || null;
  }

  // ============ 8. FUNGSI UTILITAS ============
  function clearHighlight() {
    if (currentEl) {
      currentEl.classList.remove('tts-reading-highlight');
      currentEl = null;
    }
  }

  function setButtons(active) {
    btnPause.disabled = !active;
    btnStop.disabled = !active;
  }

  function updateProgress(percent) {
    progressBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  function resetUI() {
    btnAll.innerHTML = '<i class="fas fa-play tts-btn-icon"></i><span class="tts-btn-text">Baca Semua</span>';
    btnAll.className = 'tts-btn-primary';
    btnPause.innerHTML = '<i class="fas fa-pause tts-btn-icon"></i><span class="tts-btn-text">Jeda</span>';
    setButtons(false);
    statusText.textContent = hoverEnabled ? 'Siap Baca' : 'Kursor OFF';
    dot.style.background = hoverEnabled ? '#4caf50' : '#94a3b8';
    updateProgress(0);
  }

  function stopAll() {
    clearTimeout(hoverTimer);
    isReadingAll = false; isPaused = false;
    queue = []; currentIndex = 0;
    try { window.speechSynthesis.cancel(); } catch (e) { log('cancel error:', e); }
    clearHighlight();
    currentUtterance = null;
    resetUI();
  }

  function isSpeechActive() {
    try {
      return window.speechSynthesis.speaking || window.speechSynthesis.paused;
    } catch (e) { return false; }
  }

  // ============ 9. SPEAK ============
  function speakText(el, text, label, onDone) {
    // FIX #28: cegah overlap jika masih speaking
    try { window.speechSynthesis.cancel(); } catch (e) { log('cancel error:', e); }
    clearHighlight();
    isPaused = false;

    const u = new SpeechSynthesisUtterance(text);
    const detectedLang = detectLanguage(text);
    u.lang = detectedLang;
    const voice = getVoiceForLang(detectedLang);
    if (voice) u.voice = voice;
    // FIX #11: rate dari prefs, Arab override
    u.rate = detectedLang === 'ar-SA' ? Math.min(prefs.rate, CONFIG.ARABIC_RATE) : prefs.rate;
    u.pitch = 1.0;
    u.volume = 1.0;

    currentUtterance = u;

    u.onstart = function () {
      if (el) { currentEl = el; el.classList.add('tts-reading-highlight'); }
      const langLabel = detectedLang === 'ar-SA' ? '📖 Arab'
        : (detectedLang === 'en-US' ? '🇬🇧 EN' : '🇮🇩 ID');
      statusText.textContent = `${langLabel} - ${label || 'Membaca...'}`;
      dot.style.background = detectedLang === 'ar-SA' ? '#2d6a4f' : '#c7a854';
      setButtons(true);
    };

    u.onend = function () {
      if (currentUtterance !== u) return; // sudah diganti utterance lain
      currentUtterance = null;
      if (onDone && isReadingAll) { onDone(); return; }
      clearHighlight();
      setButtons(false);
      statusText.textContent = hoverEnabled ? 'Siap Baca' : 'Kursor OFF';
      dot.style.background = hoverEnabled ? '#4caf50' : '#94a3b8';
    };

    u.onerror = function (ev) {
      log('speech error:', ev.error);
      if (currentUtterance !== u) return;
      currentUtterance = null;
      clearHighlight();
      setButtons(false);
      // FIX #22: error tidak crash, lanjut jika reading all
      if (isReadingAll && onDone) { onDone(); return; }
      resetUI();
    };

    // FIX #22: try-catch speak
    try {
      window.speechSynthesis.speak(u);
    } catch (e) {
      log('speak error:', e);
      clearHighlight();
      setButtons(false);
      if (isReadingAll && onDone) { onDone(); return; }
      resetUI();
    }
  }

  // ============ 10. READ NEXT ============
  function readNext() {
    if (!isReadingAll || currentIndex >= queue.length) {
      stopAll();
      return; // FIX #1: eksplisit return
    }
    const el = queue[currentIndex];
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < CONFIG.MIN_TEXT_LENGTH) {
      currentIndex++;
      readNext();
      return;
    }
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    updateProgress(((currentIndex) / queue.length) * 100);
    speakText(el, text, `${currentIndex + 1}/${queue.length}`, function () {
      if (!isReadingAll) return;
      currentIndex++;
      updateProgress(((currentIndex) / queue.length) * 100);
      setTimeout(readNext, CONFIG.BETWEEN_ELEMENTS_DELAY);
    });
  }

  // ============ 11. KUMPULKAN QUEUE ============
  function collectQueue() {
    const all = [];
    const seen = new Set();

    function pushIfValid(el) {
      if (!el || seen.has(el)) return;
      seen.add(el);
      if (panel.contains(el)) return;
      if (el.closest('.chat-box') || el.closest('.mobile-bottom-nav') || el.closest('footer')) return;
      if (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('hidden')) return; // FIX #19
      const s = window.getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || el.offsetParent === null) return;
      const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt.length < CONFIG.MIN_TEXT_LENGTH) return;
      all.push(el);
    }

    // Utama
    try { document.querySelectorAll(READ_ALL_SELECTOR).forEach(pushIfValid); }
    catch (e) { log('READ_ALL_SELECTOR error:', e); }

    // FIX #8: fallback jika hasil < 3 elemen
    if (all.length < 3) {
      try { document.querySelectorAll(FALLBACK_SELECTOR).forEach(pushIfValid); }
      catch (e) { log('FALLBACK_SELECTOR error:', e); }
    }

    // Urutkan berdasarkan posisi DOM (top-to-bottom)
    all.sort((a, b) => {
      const pos = a.compareDocumentPosition(b);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });

    return all;
  }

  // ============ 12. EVENT: PANEL ============
  collapseToggle.addEventListener('click', () => panel.classList.toggle('tts-expanded'));
  document.addEventListener('click', e => {
    if (window.innerWidth <= 768 && panel.classList.contains('tts-expanded') && !panel.contains(e.target)) {
      panel.classList.remove('tts-expanded');
    }
  });

  // ============ 13. EVENT: BACA SEMUA ============
  btnAll.addEventListener('click', function () {
    // FIX #5: clear hover timer agar tidak overlap
    clearTimeout(hoverTimer);

    if (isReadingAll) { stopAll(); return; }

    queue = collectQueue();
    log(`📊 ${queue.length} elemen akan dibaca`);

    if (!queue.length) {
      statusText.textContent = 'Tidak ada teks';
      setTimeout(() => { if (!isReadingAll) resetUI(); }, 1500);
      return;
    }

    isReadingAll = true;
    currentIndex = 0;
    btnAll.innerHTML = '<i class="fas fa-stop tts-btn-icon"></i><span class="tts-btn-text">Stop Semua</span>';
    btnAll.className = 'tts-btn-danger';
    readNext();
  });

  // ============ 14. EVENT: HOVER TOGGLE ============
  btnHover.addEventListener('click', function () {
    hoverEnabled = !hoverEnabled;
    prefs.hoverEnabled = hoverEnabled;
    savePrefs();
    btnHover.querySelector('.tts-btn-text').textContent = hoverEnabled ? 'Kursor: ON' : 'Kursor: OFF';
    btnHover.style.opacity = hoverEnabled ? '1' : '0.6';
    if (!hoverEnabled && !isReadingAll) stopAll();
  });

  // ============ 15. EVENT: PAUSE ============
  btnPause.addEventListener('click', function () {
    // FIX #3: cek speaking || paused
    if (!isSpeechActive()) return;
    if (isPaused) {
      try { window.speechSynthesis.resume(); } catch (e) { log('resume error:', e); }
      isPaused = false;
      btnPause.innerHTML = '<i class="fas fa-pause tts-btn-icon"></i><span class="tts-btn-text">Jeda</span>';
      dot.style.background = '#c7a854';
      statusText.textContent = isReadingAll ? `Lanjut ${currentIndex + 1}/${queue.length}` : 'Membaca...';
    } else {
      try { window.speechSynthesis.pause(); } catch (e) { log('pause error:', e); }
      isPaused = true;
      btnPause.innerHTML = '<i class="fas fa-play tts-btn-icon"></i><span class="tts-btn-text">Lanjut</span>';
      statusText.textContent = 'Dijeda';
      dot.style.background = '#f59e0b';
    }
  });

  // ============ 16. EVENT: STOP ============
  btnStop.addEventListener('click', stopAll);

  // ============ 17. EVENT: RATE ============
  rateSelect.addEventListener('change', function () {
    const v = parseFloat(rateSelect.value);
    if (!isNaN(v) && v >= CONFIG.RATE_MIN && v <= CONFIG.RATE_MAX) {
      prefs.rate = v;
      savePrefs();
      // Jika sedang membaca, restart utterance saat ini dengan rate baru
      if (isReadingAll && currentEl) {
        const text = (currentEl.innerText || currentEl.textContent || '').replace(/\s+/g, ' ').trim();
        const idx = currentIndex;
        // Re-speak elemen saat ini
        speakText(currentEl, text, `${idx + 1}/${queue.length}`, function () {
          if (!isReadingAll) return;
          currentIndex++;
          updateProgress(((currentIndex) / queue.length) * 100);
          setTimeout(readNext, CONFIG.BETWEEN_ELEMENTS_DELAY);
        });
      } else if (isSpeechActive() && currentEl) {
        const text = (currentEl.innerText || currentEl.textContent || '').replace(/\s+/g, ' ').trim();
        speakText(currentEl, text, 'Membaca...');
      }
    }
  });

  // ============ 18. EVENT: BACA SELEKSI ============
  btnSelection.addEventListener('click', function () {
    clearTimeout(hoverTimer);
    const sel = window.getSelection();
    const text = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
    if (!text || text.length < CONFIG.MIN_TEXT_LENGTH) {
      statusText.textContent = 'Pilih teks dulu';
      setTimeout(() => { if (!isReadingAll && !isSpeechActive()) resetUI(); }, 1500);
      return;
    }
    if (isReadingAll) stopAll();
    speakText(null, text, 'Seleksi');
  });

  // ============ 19. HOVER ============
  document.addEventListener('mouseover', function (e) {
    if (!hoverEnabled || isReadingAll) return;
    if (panel.contains(e.target)) return;
    if (e.target.closest('.chat-box') || e.target.closest('.chat-button')) return;
    const target = e.target.closest(HOVER_SELECTOR);
    if (!target || panel.contains(target) || target.closest('.chat-box')) return;
    // FIX #27: filter span yang tidak meaningful
    if (target.tagName === 'SPAN') {
      const txt = (target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt.length < CONFIG.MIN_TEXT_LENGTH) return;
      // Skip span yang hanya berisi ikon
      if (target.querySelector('i, svg') && txt.length < 3) return;
    }
    const text = (target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < CONFIG.MIN_TEXT_LENGTH) return;
    if (target === currentEl && isSpeechActive()) return;

    // FIX #28: jangan speak jika masih speaking (kecuali sudah ganti target)
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (!hoverEnabled || isReadingAll) return;
      // FIX #29: cek speaking sebelum speak
      if (isSpeechActive() && target === currentEl) return;
      speakText(target, text, 'Membaca...');
    }, CONFIG.HOVER_DELAY);
  });

  document.addEventListener('mouseout', function (e) {
    const target = e.target.closest(HOVER_SELECTOR);
    if (target && !target.contains(e.relatedTarget)) {
      clearTimeout(hoverTimer);
    }
  });

  // ============ 20. KEYBOARD SHORTCUTS (FIX #14) ============
  document.addEventListener('keydown', function (e) {
    // Skip jika user sedang mengetik di input/textarea/contenteditable
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

    // Alt+Shift+P = Pause/Resume
    if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      if (!btnPause.disabled) btnPause.click();
      return;
    }
    // Alt+Shift+S = Stop
    if (e.altKey && e.shiftKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (!btnStop.disabled) btnStop.click();
      return;
    }
    // Alt+Shift+R = Baca Semua
    if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'r') {
      e.preventDefault();
      btnAll.click();
      return;
    }
    // Escape = Stop
    if (e.key === 'Escape' && isSpeechActive()) {
      e.preventDefault();
      stopAll();
      return;
    }
  });

  // ============ 21. VISIBILITYCHANGE AUTO-PAUSE (FIX #30) ============
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && isSpeechActive() && !isPaused) {
      try { window.speechSynthesis.pause(); } catch (e) {}
      isPaused = true;
      btnPause.innerHTML = '<i class="fas fa-play tts-btn-icon"></i><span class="tts-btn-text">Lanjut</span>';
      statusText.textContent = 'Dijeda (tab tidak aktif)';
      dot.style.background = '#f59e0b';
    }
  });

  // ============ 22. BEFOREUNLOAD CLEANUP (FIX #23) ============
  window.addEventListener('beforeunload', function () {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  });

  // ============ 23. INIT LOG ============
  log('✅ TTS SMAN 1 Cluring v7.0 loaded');
  log('📋 Total elemen utama:', (() => {
    try { return document.querySelectorAll(READ_ALL_SELECTOR).length; }
    catch (e) { return 0; }
  })());

})();
