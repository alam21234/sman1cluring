// File: tts-sman1cluring.js v5.0 - UNIVERSAL FINAL
// Mendukung SEMUA halaman: index, artikel, guru, kesiswaan, profil, humas, dll.
// Fitur: Baca Semua, Baca Kursor, Deteksi Arab, Responsive Mobile
(function () {
  'use strict';
  
  // Cek apakah browser mendukung speech synthesis
  if (!('speechSynthesis' in window)) {
    console.warn('❌ Browser tidak mendukung Speech Synthesis');
    return;
  }
  
  // Cegah panel ganda
  if (document.getElementById('sman-tts-panel')) {
    console.log('⚠️ Panel TTS sudah ada, skip inisialisasi');
    return;
  }

  console.log('🚀 Memuat TTS SMAN 1 Cluring v5.0...');

  // ============ 1. CSS RESPONSIF ============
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
      position: fixed; 
      bottom: 30px; 
      left: 30px; 
      z-index: 9999; 
      background: var(--primary, #0a2a5e); 
      color: #fff; 
      border: 1px solid rgba(255,255,255,0.2); 
      padding: 8px 16px; 
      border-radius: 999px; 
      box-shadow: 0 10px 25px rgba(0,0,0,0.3); 
      display: flex; 
      align-items: center; 
      gap: 8px; 
      font-family: 'Inter', sans-serif; 
      font-size: 13px; 
      transition: all 0.3s cubic-bezier(0.4,0,0.2,1); 
      max-width: 90vw; 
      backdrop-filter: blur(8px); 
    }
    .tts-float-panel .tts-dot { 
      width: 8px; 
      height: 8px; 
      border-radius: 50%; 
      background: #4caf50; 
      flex-shrink: 0; 
      box-shadow: 0 0 8px rgba(76,175,80,0.6); 
      transition: background 0.3s ease; 
    }
    .tts-float-panel button { 
      border: none; 
      border-radius: 999px; 
      padding: 8px 14px; 
      font-size: 12px; 
      font-weight: 600; 
      cursor: pointer; 
      color: #fff; 
      background: rgba(255,255,255,0.15); 
      transition: all 0.2s ease; 
      white-space: nowrap; 
      display: flex; 
      align-items: center; 
      gap: 6px; 
    }
    .tts-float-panel button:hover:not(:disabled) { 
      background: var(--secondary, #9e7b4b); 
      transform: translateY(-1px); 
    }
    .tts-float-panel button:disabled { 
      opacity: 0.4; 
      cursor: not-allowed; 
    }
    .tts-float-panel .tts-btn-primary { 
      background: var(--secondary, #9e7b4b); 
    }
    .tts-float-panel .tts-btn-danger { 
      background: #b13e3e; 
    }
    @media (max-width: 768px) {
      .tts-float-panel { 
        bottom: 24px; 
        left: 20px; 
        padding: 0; 
        width: 56px; 
        height: 56px; 
        border-radius: 50%; 
        justify-content: center; 
        overflow: hidden; 
      }
      .tts-float-panel.tts-expanded { 
        width: auto; 
        max-width: calc(100vw - 40px); 
        height: auto; 
        padding: 10px 14px; 
        border-radius: 999px; 
        flex-wrap: wrap; 
      }
      .tts-float-panel .tts-ui-expanded { display: none; }
      .tts-float-panel.tts-expanded .tts-ui-expanded { 
        display: flex; 
        align-items: center; 
        gap: 8px; 
        flex-wrap: wrap; 
      }
      .tts-float-panel .tts-ui-collapsed { 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        width: 100%; 
        height: 100%; 
        font-size: 22px; 
        cursor: pointer; 
      }
      .tts-float-panel.tts-expanded .tts-ui-collapsed { display: none; }
      .tts-float-panel .tts-btn-text { display: none; }
    }
  `;
  document.head.appendChild(style);
  console.log('✅ CSS TTS disuntikkan');

  // ============ 2. PANEL KONTROL ============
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
    </div>
  `;
  document.body.appendChild(panel);
  console.log('✅ Panel TTS dibuat');

  const dot = document.getElementById('sman-tts-dot');
  const statusText = document.getElementById('sman-tts-status');
  const btnAll = document.getElementById('sman-tts-all');
  const btnPause = document.getElementById('sman-tts-pause');
  const btnStop = document.getElementById('sman-tts-stop');
  const btnHover = document.getElementById('sman-tts-hover');
  const collapseToggle = document.getElementById('tts-collapse-toggle');

  // ============ 3. SELECTOR UNIVERSAL (Mencakup SEMUA halaman) ============
  const HOVER_SELECTOR = 'h1, h2, h3, h4, p, li, a, button, th, td';
  
  const READ_ALL_SELECTOR = `
    .hero h1, .hero p,
    .page-header h1, .page-header p, .page-header .avatar-name,
    .section-title,
    .section h2, .section h3, .section p,
    .structure-category,
    .structure-table th, .structure-table td,
    .stat-card .stat-number, .stat-card .stat-label,
    .info-box p,
    .org-card h3, .org-card p,
    .prestasi-card h4, .prestasi-card p,
    .sambutan-content .vision, .sambutan-content .signature,
    .card h3, .card p,
    .news-card h3, .news-card p,
    .activity-card h3, .activity-card p,
    .article-card h3, .article-card p,
    .sidebar-card h4, .sidebar-card p,
    .footer-bottom p
  `;

  console.log('📋 Selector TTS:', READ_ALL_SELECTOR);

  // ============ 4. STATE ============
  let hoverEnabled = 'ontouchstart' in window ? false : true;
  let isReadingAll = false, isPaused = false;
  let queue = [], currentIndex = 0, currentEl = null, hoverTimer = null;

  if (!hoverEnabled) {
    btnHover.querySelector('.tts-btn-text').textContent = 'Kursor: OFF';
    btnHover.style.opacity = '0.6';
    console.log('📱 Mode touch detected, hover dimatikan');
  }

  // ============ 5. DETEKSI BAHASA (ID / EN / ARAB) ============
  function detectLanguage(text) {
    // Deteksi karakter Arab (Unicode ranges)
    if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) {
      return 'ar-SA';
    }
    // Cek tombol bilingual
    const toggle = document.getElementById('bilingualToggle');
    if (toggle && toggle.textContent.trim().toUpperCase() === 'EN') return 'en-US';
    // Cek atribut lang
    const lang = (document.body.lang || document.documentElement.lang || 'id').toLowerCase();
    return lang.startsWith('en') ? 'en-US' : 'id-ID';
  }

  // ============ 6. VOICE MANAGEMENT ============
  let voices = [];
  
  function loadVoices() {
    voices = window.speechSynthesis.getVoices();
    console.log(`🎤 ${voices.length} voices loaded`);
  }
  
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  loadVoices();

  function getVoiceForLang(lang) {
    if (voices.length === 0) voices = window.speechSynthesis.getVoices();
    const langCode = lang.split('-')[0];
    
    // Prioritaskan voice default
    const defaultVoice = voices.find(v => v.lang === lang && v.default);
    if (defaultVoice) return defaultVoice;
    
    // Exact match
    const exactMatch = voices.find(v => v.lang === lang);
    if (exactMatch) return exactMatch;
    
    // Prefix match
    const prefixMatch = voices.find(v => v.lang.startsWith(langCode));
    return prefixMatch || null;
  }

  // ============ 7. FUNGSI UTILITAS ============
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

  function stopAll() {
    clearTimeout(hoverTimer);
    isReadingAll = false; 
    isPaused = false; 
    queue = []; 
    currentIndex = 0;
    window.speechSynthesis.cancel();
    clearHighlight();
    btnAll.innerHTML = '<i class="fas fa-play tts-btn-icon"></i><span class="tts-btn-text">Baca Semua</span>';
    btnAll.className = 'tts-btn-primary';
    btnPause.innerHTML = '<i class="fas fa-pause tts-btn-icon"></i><span class="tts-btn-text">Jeda</span>';
    setButtons(false);
    statusText.textContent = hoverEnabled ? 'Siap Baca' : 'Kursor OFF';
    dot.style.background = hoverEnabled ? '#4caf50' : '#94a3b8';
  }

  function speakText(el, text, label, onDone) {
    window.speechSynthesis.cancel();
    clearHighlight();
    isPaused = false;

    const u = new SpeechSynthesisUtterance(text);
    const detectedLang = detectLanguage(text);
    u.lang = detectedLang;
    
    const voice = getVoiceForLang(detectedLang);
    if (voice) {
      u.voice = voice;
      console.log(`🎤 Using voice: ${voice.name} (${voice.lang})`);
    }
    
    u.rate = detectedLang === 'ar-SA' ? 0.85 : 1.0;
    u.pitch = 1.0;

    u.onstart = function () {
      if (el) { 
        currentEl = el; 
        el.classList.add('tts-reading-highlight'); 
      }
      const langLabel = detectedLang === 'ar-SA' ? '📖 Arab' : (detectedLang === 'en-US' ? '🇬🇧 EN' : '🇮🇩 ID');
      statusText.textContent = `${langLabel} - ${label || 'Membaca...'}`;
      dot.style.background = detectedLang === 'ar-SA' ? '#2d6a4f' : '#c7a854';
      setButtons(true);
    };
    
    u.onend = function () {
      if (onDone && isReadingAll) { 
        onDone(); 
        return; 
      }
      clearHighlight(); 
      setButtons(false);
      statusText.textContent = hoverEnabled ? 'Siap Baca' : 'Kursor OFF';
      dot.style.background = hoverEnabled ? '#4caf50' : '#94a3b8';
    };
    
    u.onerror = function (e) { 
      console.error('❌ Speech error:', e);
      clearHighlight(); 
      setButtons(false); 
    };
    
    window.speechSynthesis.speak(u);
  }

  function readNext() {
    if (!isReadingAll || currentIndex >= queue.length) { 
      stopAll(); 
      return; 
    }
    
    const el = queue[currentIndex];
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    
    if (text.length < 2) {
      currentIndex++;
      readNext();
      return;
    }
    
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    speakText(el, text, `${currentIndex + 1}/${queue.length}`, function () {
      if (!isReadingAll) return;
      currentIndex++;
      setTimeout(readNext, 400);
    });
  }

  // ============ 8. EVENT TOMBOL ============
  collapseToggle.addEventListener('click', () => {
    panel.classList.toggle('tts-expanded');
    console.log('🔄 Panel expanded:', panel.classList.contains('tts-expanded'));
  });
  
  document.addEventListener('click', e => {
    if (window.innerWidth <= 768 && panel.classList.contains('tts-expanded') && !panel.contains(e.target)) {
      panel.classList.remove('tts-expanded');
    }
  });

  btnAll.addEventListener('click', function () {
    if (isReadingAll) { 
      stopAll(); 
      return; 
    }
    
    const allElements = document.querySelectorAll(READ_ALL_SELECTOR);
    console.log(`📊 Ditemukan ${allElements.length} elemen potensial`);
    
    queue = Array.from(allElements).filter(el => {
      // Exclude panel itself and certain elements
      if (panel.contains(el) || el.closest('.chat-box') || el.closest('.mobile-bottom-nav') || el.closest('footer')) return false;
      
      const s = window.getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || el.offsetParent === null) return false;
      
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      return text.length >= 2;
    });
    
    console.log(`✅ ${queue.length} elemen akan dibaca`);
    
    if (!queue.length) {
      statusText.textContent = 'Tidak ada teks';
      console.warn('⚠️ Tidak ada elemen yang bisa dibaca');
      return;
    }
    
    isReadingAll = true; 
    currentIndex = 0;
    btnAll.innerHTML = '<i class="fas fa-stop tts-btn-icon"></i><span class="tts-btn-text">Stop Semua</span>';
    btnAll.className = 'tts-btn-danger';
    readNext();
  });

  btnHover.addEventListener('click', function () {
    hoverEnabled = !hoverEnabled;
    btnHover.querySelector('.tts-btn-text').textContent = hoverEnabled ? 'Kursor: ON' : 'Kursor: OFF';
    btnHover.style.opacity = hoverEnabled ? '1' : '0.6';
    if (!hoverEnabled && !isReadingAll) stopAll();
  });

  btnPause.addEventListener('click', function () {
    if (!window.speechSynthesis.speaking) return;
    if (isPaused) {
      window.speechSynthesis.resume(); 
      isPaused = false;
      btnPause.innerHTML = '<i class="fas fa-pause tts-btn-icon"></i><span class="tts-btn-text">Jeda</span>';
      dot.style.background = '#c7a854';
    } else {
      window.speechSynthesis.pause(); 
      isPaused = true;
      btnPause.innerHTML = '<i class="fas fa-play tts-btn-icon"></i><span class="tts-btn-text">Lanjut</span>';
      statusText.textContent = 'Dijeda'; 
      dot.style.background = '#f59e0b';
    }
  });

  btnStop.addEventListener('click', stopAll);

  // ============ 9. MODE KURSOR (HOVER) ============
  document.addEventListener('mouseover', function (e) {
    if (!hoverEnabled || isReadingAll) return;
    if (panel.contains(e.target) || e.target.closest('.chat-box') || e.target.closest('.chat-button')) return;
    
    const target = e.target.closest(HOVER_SELECTOR);
    if (!target || panel.contains(target) || target.closest('.chat-box')) return;
    
    const text = (target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2 || (target === currentEl && window.speechSynthesis.speaking)) return;
    
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => speakText(target, text, 'Membaca...'), 350);
  });

  document.addEventListener('mouseout', function (e) {
    const target = e.target.closest(HOVER_SELECTOR);
    if (target && !target.contains(e.relatedTarget)) clearTimeout(hoverTimer);
  });

  // ============ 10. DEBUG INFO ============
  console.log('✅ TTS SMAN 1 Cluring v5.0 berhasil dimuat');
  console.log('📋 Elemen yang akan dibaca:', document.querySelectorAll(READ_ALL_SELECTOR).length);
  console.log('🌐 Bahasa default:', detectLanguage('test'));
})();
