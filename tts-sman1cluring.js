// File: tts-sman1cluring.js v7.0 - UNIVERSAL AUTO
// Mendukung SEMUA halaman secara otomatis + Multi-Bahasa (Arab, Indonesia, Inggris)
(function () {
  'use strict';
  if (!('speechSynthesis' in window)) return;
  if (document.getElementById('sman-tts-panel')) return;

  console.log('🚀 TTS SMAN 1 Cluring v7.0 UNIVERSAL AUTO loading...');

  // ============ 1. CSS ============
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
      position: fixed; bottom: 28px; left: 28px; z-index: 99999;
      background: var(--primary, #0a2a5e); color: #fff;
      border: 1px solid rgba(255,255,255,0.2);
      padding: 8px 14px; border-radius: 999px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      display: flex; align-items: center; gap: 7px;
      font-family: 'Inter', system-ui, sans-serif; font-size: 13px;
      transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
      max-width: calc(100vw - 40px); backdrop-filter: blur(8px);
    }
    .tts-float-panel .tts-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #4caf50; flex-shrink: 0;
      box-shadow: 0 0 8px rgba(76,175,80,0.6);
      transition: background 0.3s ease;
    }
    .tts-float-panel button {
      border: none; border-radius: 999px; padding: 7px 12px;
      font-size: 12px; font-weight: 600; cursor: pointer;
      color: #fff; background: rgba(255,255,255,0.15);
      transition: all 0.2s ease; white-space: nowrap;
      display: flex; align-items: center; gap: 5px;
    }
    .tts-float-panel button:hover:not(:disabled) {
      background: var(--secondary, #9e7b4b); transform: translateY(-1px);
    }
    .tts-float-panel button:disabled { opacity: 0.4; cursor: not-allowed; }
    .tts-float-panel .tts-btn-primary { background: var(--secondary, #9e7b4b); }
    .tts-float-panel .tts-btn-danger { background: #b13e3e; }
    .tts-float-panel .tts-btn-active { background: #2d6a4f; }
    .tts-ui-collapsed { display: none; }
    @media (max-width: 768px) {
      .tts-float-panel {
        bottom: 22px; left: 18px; padding: 0;
        width: 54px; height: 54px; border-radius: 50%;
        justify-content: center; overflow: hidden;
      }
      .tts-float-panel.tts-expanded {
        width: auto; max-width: calc(100vw - 36px); height: auto;
        padding: 10px 12px; border-radius: 24px; flex-wrap: wrap;
      }
      .tts-float-panel .tts-ui-expanded { display: none !important; }
      .tts-float-panel.tts-expanded .tts-ui-expanded {
        display: flex !important; align-items: center; gap: 6px; flex-wrap: wrap;
      }
      .tts-float-panel .tts-ui-collapsed {
        display: flex; align-items: center; justify-content: center;
        width: 100%; height: 100%; font-size: 20px; cursor: pointer;
      }
      .tts-float-panel.tts-expanded .tts-ui-collapsed { display: none; }
      .tts-float-panel .tts-btn-text { display: none; }
    }
  `;
  document.head.appendChild(style);

  // ============ 2. PANEL UI ============
  const panel = document.createElement('div');
  panel.id = 'sman-tts-panel';
  panel.className = 'tts-float-panel';
  panel.innerHTML = `
    <div class="tts-ui-collapsed" id="tts-collapse-toggle" title="Buka Panel Baca">
      <i class="fas fa-volume-up"></i>
    </div>
    <div class="tts-ui-expanded" style="display:contents;">
      <span id="sman-tts-dot" class="tts-dot"></span>
      <span id="sman-tts-status" style="white-space:nowrap;font-weight:500;">Siap Baca</span>
      <button id="sman-tts-all" type="button" class="tts-btn-primary" title="Baca Semua">
        <i class="fas fa-play"></i><span class="tts-btn-text">Baca</span>
      </button>
      <button id="sman-tts-pause" type="button" disabled title="Jeda/Lanjut">
        <i class="fas fa-pause"></i><span class="tts-btn-text">Jeda</span>
      </button>
      <button id="sman-tts-stop" type="button" class="tts-btn-danger" disabled title="Stop">
        <i class="fas fa-stop"></i><span class="tts-btn-text">Stop</span>
      </button>
      <button id="sman-tts-auto" type="button" title="Baca Otomatis Saat Buka Halaman">
        <i class="fas fa-magic"></i><span class="tts-btn-text">Auto: OFF</span>
      </button>
      <button id="sman-tts-hover" type="button" title="Mode Kursor">
        <i class="fas fa-mouse-pointer"></i><span class="tts-btn-text">Kursor: ON</span>
      </button>
    </div>`;
  document.body.appendChild(panel);

  const dot = document.getElementById('sman-tts-dot');
  const statusText = document.getElementById('sman-tts-status');
  const btnAll = document.getElementById('sman-tts-all');
  const btnPause = document.getElementById('sman-tts-pause');
  const btnStop = document.getElementById('sman-tts-stop');
  const btnAuto = document.getElementById('sman-tts-auto');
  const btnHover = document.getElementById('sman-tts-hover');
  const collapseToggle = document.getElementById('tts-collapse-toggle');

  // ============ 3. KONFIGURASI SELECTOR UNIVERSAL ============
  const HOVER_SELECTOR = 'h1, h2, h3, h4, h5, h6, p, li, a, button, th, td, blockquote, figcaption, span';
  const BLOCK_SELECTOR = 'h1, h2, h3, h4, h5, h6, p, li, blockquote, th, td, figcaption, .vision, .signature, .quote-box, .meta-badge, .stat-number, .stat-label, .category-badge';
  const IGNORE_SELECTOR = '#sman-tts-panel, nav, header, footer, script, style, noscript, svg, iframe, .chat-box, .chat-button, .mobile-bottom-nav, .tts-ignore, [aria-hidden="true"]';

  // ============ 4. STATE ============
  const STORAGE_AUTO_KEY = 'sman_tts_auto_read';
  let hoverEnabled = !('ontouchstart' in window);
  let autoReadEnabled = localStorage.getItem(STORAGE_AUTO_KEY) === 'true';
  let isReadingAll = false;
  let isPaused = false;
  let queue = [];
  let currentIndex = 0;
  let currentEl = null;
  let hoverTimer = null;
  let speechSessionId = 0; // Mencegah callback lama menimpa bacaan baru

  function updateToggleUI() {
    btnHover.querySelector('.tts-btn-text').textContent = hoverEnabled ? 'Kursor: ON' : 'Kursor: OFF';
    btnHover.style.opacity = hoverEnabled ? '1' : '0.6';

    btnAuto.querySelector('.tts-btn-text').textContent = autoReadEnabled ? 'Auto: ON' : 'Auto: OFF';
    btnAuto.classList.toggle('tts-btn-active', autoReadEnabled);
    btnAuto.style.opacity = autoReadEnabled ? '1' : '0.7';
  }
  updateToggleUI();

  // ============ 5. DETEKSI & PEMECAH MULTI-BAHASA ============
  const ARABIC_REGEX = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u060C\u061B\u061F\d]+)*)/g;
  const EN_HINT_REGEX = /\b(the|and|for|with|that|this|from|have|your|will|about|more|our|school|students|education|article|read|welcome|profile|news|activity|contact)\b/gi;
  const ID_HINT_REGEX = /\b(yang|dan|di|ke|dari|ini|itu|untuk|dengan|pada|adalah|sebagai|dalam|akan|telah|siswa|guru|sekolah|artikel|berita|profil|baca|selamat|kami|kita)\b/gi;

  function detectLatinLanguage(text) {
    const toggle = document.getElementById('bilingualToggle');
    if (toggle && toggle.textContent.trim().toUpperCase() === 'EN') return 'en-US';

    const enMatches = (text.match(EN_HINT_REGEX) || []).length;
    const idMatches = (text.match(ID_HINT_REGEX) || []).length;
    if (enMatches > idMatches + 1) return 'en-US';
    if (idMatches > enMatches) return 'id-ID';

    const pageLang = (document.body.lang || document.documentElement.lang || 'id').toLowerCase();
    return pageLang.startsWith('en') ? 'en-US' : 'id-ID';
  }

  // Memecah teks campuran (Arab + ID/EN) menjadi beberapa segmen terurut
  function splitTextByLanguage(text) {
    const segments = [];
    let lastIndex = 0;
    let match;

    ARABIC_REGEX.lastIndex = 0;
    while ((match = ARABIC_REGEX.exec(text)) !== null) {
      if (match.index > lastIndex) {
        const before = text.slice(lastIndex, match.index).replace(/\s+/g, ' ').trim();
        if (before.length > 0) {
          segments.push({ text: before, lang: detectLatinLanguage(before) });
        }
      }
      const arabicPart = match[0].trim();
      if (arabicPart.length > 0) {
        segments.push({ text: arabicPart, lang: 'ar-SA' });
      }
      lastIndex = ARABIC_REGEX.lastIndex;
    }

    if (lastIndex < text.length) {
      const rest = text.slice(lastIndex).replace(/\s+/g, ' ').trim();
      if (rest.length > 0) {
        segments.push({ text: rest, lang: detectLatinLanguage(rest) });
      }
    }

    return segments.length ? segments : [{ text: text.trim(), lang: detectLatinLanguage(text) }];
  }

  // ============ 6. PEMILIHAN SUARA (VOICE) ============
  let voices = [];
  function loadVoices() { voices = window.speechSynthesis.getVoices(); }
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  loadVoices();

  function getVoiceForLang(lang) {
    if (!voices.length) voices = window.speechSynthesis.getVoices();
    const langCode = lang.split('-')[0].toLowerCase();
    return (
      voices.find(v => v.lang.toLowerCase() === lang.toLowerCase() && /google|natural|neural/i.test(v.name)) ||
      voices.find(v => v.lang.toLowerCase() === lang.toLowerCase() && v.default) ||
      voices.find(v => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find(v => v.lang.toLowerCase().startsWith(langCode)) ||
      null
    );
  }

  // ============ 7. PEMINDAI ELEMEN HALAMAN OTOMATIS ============
  function collectReadableElements() {
    const root = document.querySelector('main, article, .main-content, #content') || document.body;
    const candidates = Array.from(root.querySelectorAll(BLOCK_SELECTOR));

    const valid = candidates.filter(el => {
      if (el.closest(IGNORE_SELECTOR)) return false;
      const s = window.getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0' || el.offsetParent === null) {
        return false;
      }
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      return text.length >= 2;
    });

    // Hindari membaca ulang elemen parent yang sudah memuat elemen child di dalam daftar
    const validSet = new Set(valid);
    return valid.filter(el => {
      const hasChildInQueue = Array.from(el.querySelectorAll(BLOCK_SELECTOR)).some(child => child !== el && validSet.has(child));
      return !hasChildInQueue;
    });
  }

  // ============ 8. ENGINE BACA (MULTI-SEGMEN) ============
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

  function setIdleStatus() {
    statusText.textContent = hoverEnabled ? 'Siap Baca' : 'Kursor OFF';
    dot.style.background = hoverEnabled ? '#4caf50' : '#94a3b8';
  }

  function stopAll() {
    speechSessionId++;
    clearTimeout(hoverTimer);
    isReadingAll = false;
    isPaused = false;
    queue = [];
    currentIndex = 0;
    window.speechSynthesis.cancel();
    clearHighlight();
    btnAll.innerHTML = '<i class="fas fa-play"></i><span class="tts-btn-text">Baca</span>';
    btnAll.className = 'tts-btn-primary';
    btnPause.innerHTML = '<i class="fas fa-pause"></i><span class="tts-btn-text">Jeda</span>';
    setButtons(false);
    setIdleStatus();
  }

  function speakText(el, text, label, onDone) {
    const mySession = ++speechSessionId;
    window.speechSynthesis.cancel();
    clearHighlight();
    isPaused = false;

    const segments = splitTextByLanguage(text);
    let segIdx = 0;

    if (el) {
      currentEl = el;
      el.classList.add('tts-reading-highlight');
    }

    function speakNextSegment() {
      if (mySession !== speechSessionId) return;
      if (segIdx >= segments.length) {
        if (onDone && isReadingAll) { onDone(); return; }
        clearHighlight();
        setButtons(false);
        setIdleStatus();
        return;
      }

      const seg = segments[segIdx++];
      const u = new SpeechSynthesisUtterance(seg.text);
      u.lang = seg.lang;
      const voice = getVoiceForLang(seg.lang);
      if (voice) u.voice = voice;
      u.rate = seg.lang === 'ar-SA' ? 0.85 : 1.0;

      u.onstart = function () {
        if (mySession !== speechSessionId) return;
        const langBadge = seg.lang === 'ar-SA' ? '📖 Arab' : (seg.lang === 'en-US' ? '🇬🇧 EN' : '🇮🇩 ID');
        statusText.textContent = `${langBadge} · ${label || 'Membaca...'}`;
        dot.style.background = seg.lang === 'ar-SA' ? '#2d6a4f' : '#c7a854';
        setButtons(true);
      };

      u.onend = function () {
        if (mySession !== speechSessionId) return;
        speakNextSegment();
      };

      u.onerror = function (e) {
        if (mySession !== speechSessionId) return;
        if (e.error === 'not-allowed') {
          statusText.textContent = 'Klik halaman dulu';
          dot.style.background = '#f59e0b';
          return;
        }
        speakNextSegment();
      };

      window.speechSynthesis.speak(u);
    }

    speakNextSegment();
  }

  function readNextInQueue() {
    if (!isReadingAll || currentIndex >= queue.length) {
      stopAll();
      return;
    }
    const el = queue[currentIndex];
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2) {
      currentIndex++;
      readNextInQueue();
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    speakText(el, text, `${currentIndex + 1}/${queue.length}`, function () {
      if (!isReadingAll) return;
      currentIndex++;
      setTimeout(readNextInQueue, 300);
    });
  }

  function startReadingAll() {
    queue = collectReadableElements();
    if (!queue.length) {
      statusText.textContent = 'Tidak ada teks';
      return;
    }
    isReadingAll = true;
    currentIndex = 0;
    btnAll.innerHTML = '<i class="fas fa-stop"></i><span class="tts-btn-text">Stop</span>';
    btnAll.className = 'tts-btn-danger';
    readNextInQueue();
  }

  // ============ 9. EVENT LISTENERS ============
  collapseToggle.addEventListener('click', () => panel.classList.toggle('tts-expanded'));
  document.addEventListener('click', e => {
    if (window.innerWidth <= 768 && panel.classList.contains('tts-expanded') && !panel.contains(e.target)) {
      panel.classList.remove('tts-expanded');
    }
  });

  btnAll.addEventListener('click', () => (isReadingAll ? stopAll() : startReadingAll()));

  btnAuto.addEventListener('click', () => {
    autoReadEnabled = !autoReadEnabled;
    localStorage.setItem(STORAGE_AUTO_KEY, String(autoReadEnabled));
    updateToggleUI();
    if (autoReadEnabled && !isReadingAll) {
      startReadingAll();
    } else if (!autoReadEnabled && isReadingAll) {
      stopAll();
    }
  });

  btnHover.addEventListener('click', () => {
    hoverEnabled = !hoverEnabled;
    updateToggleUI();
    if (!hoverEnabled && !isReadingAll) stopAll();
  });

  btnPause.addEventListener('click', () => {
    if (!window.speechSynthesis.speaking) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      isPaused = false;
      btnPause.innerHTML = '<i class="fas fa-pause"></i><span class="tts-btn-text">Jeda</span>';
      dot.style.background = '#c7a854';
    } else {
      window.speechSynthesis.pause();
      isPaused = true;
      btnPause.innerHTML = '<i class="fas fa-play"></i><span class="tts-btn-text">Lanjut</span>';
      statusText.textContent = 'Dijeda';
      dot.style.background = '#f59e0b';
    }
  });

  btnStop.addEventListener('click', stopAll);

  // Mode Kursor (Hover)
  document.addEventListener('mouseover', e => {
    if (!hoverEnabled || isReadingAll) return;
    if (e.target.closest(IGNORE_SELECTOR)) return;
    const target = e.target.closest(HOVER_SELECTOR);
    if (!target || target.closest(IGNORE_SELECTOR)) return;
    const text = (target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2 || (target === currentEl && window.speechSynthesis.speaking)) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => speakText(target, text, 'Membaca...'), 350);
  });

  document.addEventListener('mouseout', e => {
    const target = e.target.closest(HOVER_SELECTOR);
    if (target && !target.contains(e.relatedTarget)) clearTimeout(hoverTimer);
  });

  // ============ 10. AUTO-BACA SAAT HALAMAN DIBUKA ============
  function triggerAutoReadOnLoad() {
    if (!autoReadEnabled || isReadingAll) return;
    setTimeout(() => {
      startReadingAll();
      // Fallback jika browser memblokir autoplay sebelum ada interaksi pengguna
      const resumeOnGesture = () => {
        if (autoReadEnabled && !window.speechSynthesis.speaking && !isPaused) {
          startReadingAll();
        }
        window.removeEventListener('pointerdown', resumeOnGesture);
        window.removeEventListener('keydown', resumeOnGesture);
      };
      setTimeout(() => {
        if (autoReadEnabled && isReadingAll && !window.speechSynthesis.speaking) {
          statusText.textContent = 'Klik layar untuk Auto';
          window.addEventListener('pointerdown', resumeOnGesture, { once: true });
          window.addEventListener('keydown', resumeOnGesture, { once: true });
        }
      }, 600);
    }, 500);
  }

  if (document.readyState === 'complete') {
    triggerAutoReadOnLoad();
  } else {
    window.addEventListener('load', triggerAutoReadOnLoad, { once: true });
  }

  console.log('✅ TTS SMAN 1 Cluring v7.0 ready | Elemen terdeteksi:', collectReadableElements().length);
})();
