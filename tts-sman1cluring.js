// File: tts-sman1cluring.js
// Fitur Baca Semua Otomatis & Baca Kursor (Hover) untuk Website SMAN 1 Cluring
(function () {
  if (!('speechSynthesis' in window)) return;

  // 1. Suntikkan CSS panel kontrol suara & efek highlight sesuai tema SMAN 1 Cluring
  const style = document.createElement('style');
  style.textContent = `
    .tts-reading-highlight {
      background-color: rgba(158, 123, 75, 0.16) !important;
      outline: 2px solid rgba(158, 123, 75, 0.65) !important;
      outline-offset: 4px;
      border-radius: 10px;
      transition: background-color 0.2s ease, outline-color 0.2s ease;
    }
    .tts-float-panel {
      position: fixed;
      bottom: 30px;
      left: 30px;
      z-index: 999;
      background: var(--primary, #0a2a5e);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.22);
      padding: 10px 14px;
      border-radius: 999px;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-family: 'Inter', sans-serif;
      font-size: 13px;
      max-width: calc(100vw - 120px);
    }
    .tts-float-panel .tts-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #4caf50;
      flex-shrink: 0;
    }
    .tts-float-panel button {
      border: none;
      border-radius: 999px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      color: #fff;
      background: rgba(255, 255, 255, 0.16);
      transition: 0.25s ease;
    }
    .tts-float-panel button:hover:not(:disabled) {
      background: var(--secondary, #9e7b4b);
    }
    .tts-float-panel button:disabled {
      opacity: 0.45;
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
        bottom: 20px;
        left: 15px;
        padding: 8px 10px;
        max-width: calc(100vw - 95px);
      }
    }
  `;
  document.head.appendChild(style);

  // 2. Suntikkan HTML panel kontrol suara di pojok kiri bawah
  const panel = document.createElement('div');
  panel.id = 'sman-tts-panel';
  panel.className = 'tts-float-panel';
  panel.innerHTML = `
    <span id="sman-tts-dot" class="tts-dot"></span>
    <span id="sman-tts-status" style="white-space:nowrap;">Siap baca</span>
    <button id="sman-tts-all" type="button" class="tts-btn-primary">Baca Semua</button>
    <button id="sman-tts-pause" type="button" disabled>Jeda</button>
    <button id="sman-tts-stop" type="button" class="tts-btn-danger" disabled>Stop</button>
    <button id="sman-tts-hover" type="button">Kursor: ON</button>
  `;
  document.body.appendChild(panel);

  const dot = document.getElementById('sman-tts-dot');
  const statusText = document.getElementById('sman-tts-status');
  const btnAll = document.getElementById('sman-tts-all');
  const btnPause = document.getElementById('sman-tts-pause');
  const btnStop = document.getElementById('sman-tts-stop');
  const btnHover = document.getElementById('sman-tts-hover');

  // Target elemen teks untuk dibaca (kompatibel dengan class .hero & .section SMAN 1 Cluring)
  const HOVER_SELECTOR = 'h1, h2, h3, h4, p, li, a, button';
  const READ_ALL_SELECTOR = '.hero h1, .hero p, .section h2, .section h3, .section p, .sambutan-content .vision, .sambutan-content .signature';

  let hoverEnabled = true;
  let isReadingAll = false;
  let isPaused = false;
  let queue = [];
  let currentIndex = 0;
  let currentEl = null;
  let hoverTimer = null;

  // Deteksi otomatis bahasa (ID / EN) dari tombol bilingual website
  function getActiveLang() {
    const toggle = document.getElementById('bilingualToggle');
    if (toggle && toggle.textContent.trim().toUpperCase() === 'EN') {
      return 'en-US';
    }
    return 'id-ID';
  }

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
    btnAll.textContent = 'Baca Semua';
    btnAll.className = 'tts-btn-primary';
    btnPause.textContent = 'Jeda';
    setButtons(false);
    statusText.textContent = hoverEnabled ? 'Siap baca' : 'Kursor OFF';
    dot.style.background = hoverEnabled ? '#4caf50' : '#94a3b8';
  }

  function speakText(el, text, label, onDone) {
    window.speechSynthesis.cancel();
    clearHighlight();
    isPaused = false;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getActiveLang();
    utterance.rate = 1.0;

    utterance.onstart = function () {
      if (el) {
        currentEl = el;
        el.classList.add('tts-reading-highlight');
      }
      statusText.textContent = label || 'Membaca...';
      dot.style.background = '#c7a854';
      btnPause.textContent = 'Jeda';
      setButtons(true);
    };

    utterance.onend = function () {
      if (onDone && isReadingAll) {
        onDone();
        return;
      }
      clearHighlight();
      setButtons(false);
      statusText.textContent = hoverEnabled ? 'Siap baca' : 'Kursor OFF';
      dot.style.background = hoverEnabled ? '#4caf50' : '#94a3b8';
    };

    utterance.onerror = function () {
      clearHighlight();
      setButtons(false);
    };

    window.speechSynthesis.speak(utterance);
  }

  function readNext() {
    if (!isReadingAll || currentIndex >= queue.length) {
      stopAll();
      return;
    }
    const el = queue[currentIndex];
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    speakText(el, text, `Baca ${currentIndex + 1}/${queue.length}...`, function () {
      if (!isReadingAll) return;
      currentIndex++;
      readNext();
    });
  }

  let autoStarted = false;

  // Fungsi mulai baca semua otomatis
  function startReadAll() {
    if (isReadingAll) return;
    const nodes = Array.from(document.querySelectorAll(READ_ALL_SELECTOR));
    queue = nodes.filter((el) => {
      if (panel.contains(el) || el.closest('.chat-box') || el.closest('header') || el.closest('footer')) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || el.offsetParent === null) return false;
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      return text.length >= 2;
    });
    if (!queue.length) return;

    autoStarted = true;
    isReadingAll = true;
    currentIndex = 0;
    btnAll.textContent = 'Stop Semua';
    btnAll.className = 'tts-btn-danger';
    readNext();
  }

  // Tombol Baca Semua Otomatis
  btnAll.addEventListener('click', function () {
    if (isReadingAll) {
      stopAll();
      return;
    }
    startReadAll();
  });

  // Coba jalankan otomatis saat halaman selesai dimuat
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (!autoStarted) startReadAll();
    }, 800);
  });

  // Cadangan jika browser memblokir autoplay: mulai otomatis saat klik/sentuh pertama di mana saja
  function onFirstInteraction(e) {
    if (autoStarted) return;
    if (panel.contains(e.target) || e.target.closest('.chat-box') || e.target.closest('.chat-button')) return;
    startReadAll();
  }
  document.addEventListener('click', onFirstInteraction, { once: true });
  document.addEventListener('touchstart', onFirstInteraction, { once: true });

  // Tombol ON/OFF Mode Kursor
  btnHover.addEventListener('click', function () {
    hoverEnabled = !hoverEnabled;
    btnHover.textContent = hoverEnabled ? 'Kursor: ON' : 'Kursor: OFF';
    if (!hoverEnabled && !isReadingAll) stopAll();
  });

  // Tombol Jeda / Lanjut
  btnPause.addEventListener('click', function () {
    if (!window.speechSynthesis.speaking) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      isPaused = false;
      btnPause.textContent = 'Jeda';
      dot.style.background = '#c7a854';
    } else {
      window.speechSynthesis.pause();
      isPaused = true;
      btnPause.textContent = 'Lanjut';
      statusText.textContent = 'Dijeda';
      dot.style.background = '#f59e0b';
    }
  });

  // Tombol Stop
  btnStop.addEventListener('click', stopAll);

  // Deteksi Hover (Baca otomatis saat kursor diarahkan tanpa perlu blok)
  document.addEventListener('mouseover', function (e) {
    if (!hoverEnabled || isReadingAll) return;
    if (panel.contains(e.target) || e.target.closest('.chat-box') || e.target.closest('.chat-button')) return;
    const target = e.target.closest(HOVER_SELECTOR);
    if (!target || panel.contains(target) || target.closest('.chat-box')) return;
    const text = (target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2) return;
    if (target === currentEl && window.speechSynthesis.speaking) return;

    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => speakText(target, text, 'Membaca...'), 350);
  });

  document.addEventListener('mouseout', function (e) {
    const target = e.target.closest(HOVER_SELECTOR);
    if (target && !target.contains(e.relatedTarget)) clearTimeout(hoverTimer);
  });
})();
