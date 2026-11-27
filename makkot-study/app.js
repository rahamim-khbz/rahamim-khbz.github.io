(function () {
  'use strict';

  const STORAGE_KEYS = {
    audioBase: 'makkot_audio_base_url',
    fontSize: 'makkot_hebrew_font_rem',
    mode: 'makkot_audio_mode',
    rate: 'makkot_playback_rate',
  };

  const state = {
    data: null,
    currentSugyaIndex: 0,
    currentClassSlug: null,
    // Only a custom audio source can play the originals in the page.
    audioMode: (localStorage.getItem(STORAGE_KEYS.audioBase) && localStorage.getItem(STORAGE_KEYS.mode)) || 'cleaned',
    audioBaseUrl: localStorage.getItem(STORAGE_KEYS.audioBase) || '',
    hebrewFontRem: parseFloat(localStorage.getItem(STORAGE_KEYS.fontSize)) || 1.38,
    playbackRate: parseFloat(localStorage.getItem(STORAGE_KEYS.rate)) || 1,
    activeSourceTab: 'miqra',
    sourcesOpen: false,
    isSeeking: false,
    pendingSeekSec: null,
    pendingAutoPlay: false,
  };

  // DOM References
  const el = {
    tractateHe: document.getElementById('tractate-he'),
    headerRange: document.getElementById('header-range'),
    sugyaSelect: document.getElementById('sugya-select'),
    fontDec: document.getElementById('font-dec'),
    fontInc: document.getElementById('font-inc'),
    mobilePlaylistBtn: document.getElementById('mobile-playlist-btn'),
    closeDrawerBtn: document.getElementById('close-drawer-btn'),
    playlistDrawer: document.getElementById('playlist-drawer'),
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    playlistList: document.getElementById('playlist-list'),

    sugyaCounter: document.getElementById('sugya-counter'),
    sugyaDafRange: document.getElementById('sugya-daf-range'),
    prevSugyaTop: document.getElementById('prev-sugya-top'),
    nextSugyaTop: document.getElementById('next-sugya-top'),
    sugyaTitleHe: document.getElementById('sugya-title-he'),
    sugyaClassChips: document.getElementById('sugya-class-chips'),
    sugyaLines: document.getElementById('sugya-lines'),

    sourcesToggle: document.getElementById('sources-toggle'),
    sourcesToggleLabel: document.getElementById('sources-toggle-label'),
    sourcesBody: document.getElementById('sources-body'),
    tabMiqra: document.getElementById('tab-miqra'),
    tabMt: document.getElementById('tab-mt'),
    countMiqra: document.getElementById('count-miqra'),
    countMt: document.getElementById('count-mt'),
    sourcesList: document.getElementById('sources-list'),

    prevSugyaBottom: document.getElementById('prev-sugya-bottom'),
    nextSugyaBottom: document.getElementById('next-sugya-bottom'),
    prevSugyaTitle: document.getElementById('prev-sugya-title'),
    prevSugyaDaf: document.getElementById('prev-sugya-daf'),
    nextSugyaTitle: document.getElementById('next-sugya-title'),
    nextSugyaDaf: document.getElementById('next-sugya-daf'),

    audioEl: document.getElementById('audio-el'),
    playerTitle: document.getElementById('player-title'),
    playerYb: document.getElementById('player-yb'),
    driveLink: document.getElementById('drive-link'),
    modeCleaned: document.getElementById('mode-cleaned'),
    modeOriginal: document.getElementById('mode-original'),
    btnRewind: document.getElementById('btn-rewind'),
    btnPlayPause: document.getElementById('btn-play-pause'),
    iconPlay: document.getElementById('icon-play'),
    iconPause: document.getElementById('icon-pause'),
    btnForward: document.getElementById('btn-forward'),
    timeCurrent: document.getElementById('time-current'),
    timeDuration: document.getElementById('time-duration'),
    seekBar: document.getElementById('seek-bar'),
    playbackRate: document.getElementById('playback-rate'),

    audioError: document.getElementById('audio-error'),
    audioErrorText: document.getElementById('audio-error-text'),
    audioErrorDriveLink: document.getElementById('audio-error-drive-link'),
    audioErrorSettingsBtn: document.getElementById('audio-error-settings-btn'),
    audioErrorDismiss: document.getElementById('audio-error-dismiss'),

    btnAudioSettings: document.getElementById('btn-audio-settings'),
    settingsPopover: document.getElementById('audio-settings-popover'),
    closeSettingsBtn: document.getElementById('close-settings-btn'),
    audioBaseInput: document.getElementById('audio-base-input'),
    resetAudioBase: document.getElementById('reset-audio-base'),
    saveAudioBase: document.getElementById('save-audio-base'),
  };

  /* ========================================================================
     Utilities
     ======================================================================== */

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  function getClassBySlug(slug) {
    return state.data.classes.find((c) => c.slug === slug) || state.data.classes[0];
  }

  function getCurrentSugya() {
    return state.data.sugyot[state.currentSugyaIndex];
  }

  function getCurrentClass() {
    return getClassBySlug(state.currentClassSlug);
  }

  function getDriveViewUrl(fileId) {
    return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;
  }

  function resolveAudioUrl(cls, mode) {
    const fileId = mode === 'original' ? cls.originalId : cls.cleanedId;
    const base = (state.audioBaseUrl || '').trim();
    if (!base) {
      // The cleaned recordings are hosted with the site.
      return `audio/${cls.slug}_cleaned.mp3`;
    }
    if (base.includes('{id}') || base.includes('{slug}') || base.includes('{mode}')) {
      return base
        .replace(/\{id\}/g, encodeURIComponent(fileId))
        .replace(/\{slug\}/g, encodeURIComponent(cls.slug))
        .replace(/\{mode\}/g, encodeURIComponent(mode));
    }
    const normalized = base.endsWith('/') ? base : `${base}/`;
    return `${normalized}${cls.slug}_${mode}.mp3`;
  }

  function applyHebrewFontSize() {
    document.documentElement.style.setProperty('--hebrew-size', `${state.hebrewFontRem.toFixed(2)}rem`);
    localStorage.setItem(STORAGE_KEYS.fontSize, state.hebrewFontRem.toFixed(2));
  }

  /* ========================================================================
     Data Loading (supports both GitHub Pages fetch and inline self-contained)
     ======================================================================== */

  async function loadStudyData() {
    const inlineEl = document.getElementById('study-data');
    if (inlineEl && inlineEl.textContent.trim()) {
      return JSON.parse(inlineEl.textContent);
    }
    const res = await fetch('data/study-data.json');
    if (!res.ok) {
      throw new Error(`Failed to load study-data.json (HTTP ${res.status})`);
    }
    return res.json();
  }

  /* ========================================================================
     Rendering: Sugya Selector & Reader
     ======================================================================== */

  function populateSugyaSelect() {
    el.sugyaSelect.innerHTML = '';
    state.data.sugyot.forEach((sugya, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      const shortTitle = sugya.title_he.length > 36 ? `${sugya.title_he.slice(0, 36)}…` : sugya.title_he;
      opt.textContent = `${sugya.number}. (${sugya.daf_range}) ${shortTitle}`;
      el.sugyaSelect.appendChild(opt);
    });
  }

  function renderSugya() {
    const sugya = getCurrentSugya();
    const total = state.data.sugyot.length;

    el.sugyaSelect.value = String(state.currentSugyaIndex);
    el.sugyaCounter.textContent = `Sugya ${sugya.number} of ${total}`;
    el.sugyaDafRange.textContent = `Daf ${sugya.daf_range}`;
    el.sugyaTitleHe.textContent = sugya.title_he;

    // Top Nav buttons
    el.prevSugyaTop.disabled = state.currentSugyaIndex === 0;
    el.nextSugyaTop.disabled = state.currentSugyaIndex === total - 1;

    // Bottom Chapter Nav cards
    if (state.currentSugyaIndex > 0) {
      const prev = state.data.sugyot[state.currentSugyaIndex - 1];
      el.prevSugyaBottom.disabled = false;
      el.prevSugyaTitle.textContent = prev.title_he;
      el.prevSugyaDaf.textContent = `Sugya ${prev.number} · Daf ${prev.daf_range}`;
    } else {
      el.prevSugyaBottom.disabled = true;
      el.prevSugyaTitle.textContent = 'Beginning of Chapter';
      el.prevSugyaDaf.textContent = '';
    }

    if (state.currentSugyaIndex < total - 1) {
      const next = state.data.sugyot[state.currentSugyaIndex + 1];
      el.nextSugyaBottom.disabled = false;
      el.nextSugyaTitle.textContent = next.title_he;
      el.nextSugyaDaf.textContent = `Sugya ${next.number} · Daf ${next.daf_range}`;
    } else {
      el.nextSugyaBottom.disabled = true;
      el.nextSugyaTitle.textContent = 'End of Daf 2a–3b';
      el.nextSugyaDaf.textContent = '';
    }

    renderSugyaClassChips(sugya);
    renderSugyaLines(sugya);
    renderSources(sugya);
    renderPlaylist();

    // Update URL hash cleanly without jumping scroll
    if (window.location.hash !== `#${sugya.id}`) {
      history.replaceState(null, '', `#${sugya.id}`);
    }
  }

  function renderSugyaClassChips(sugya) {
    el.sugyaClassChips.innerHTML = '';
    (sugya.classes || []).forEach((sc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'class-chip';
      if (sc.slug === state.currentClassSlug) {
        btn.classList.add('is-playing');
      }
      const playGlyph = document.createElement('span');
      playGlyph.setAttribute('aria-hidden', 'true');
      playGlyph.textContent = '▶';

      const titleSpan = document.createElement('span');
      titleSpan.textContent = sc.title;

      const timeSpan = document.createElement('span');
      timeSpan.className = 'class-chip-time';
      timeSpan.textContent = sc.timestamp_note || formatTime(sc.start_sec || 0);

      btn.append(playGlyph, titleSpan, timeSpan);
      btn.addEventListener('click', () => {
        loadClass(sc.slug, { startSec: sc.start_sec || 0, autoPlay: true });
      });
      el.sugyaClassChips.appendChild(btn);
    });
  }

  function renderSugyaLines(sugya) {
    el.sugyaLines.innerHTML = '';
    let lastDaf = null;
    let lastType = null;

    sugya.lines.forEach((line) => {
      // Subtle Daf/Amud Hebrew marker whenever daf changes
      if (line.daf && line.daf !== lastDaf) {
        const divider = document.createElement('div');
        divider.className = 'daf-divider';
        const marker = document.createElement('span');
        marker.className = 'daf-marker';
        marker.textContent = `דף ${line.daf}`;
        divider.appendChild(marker);
        el.sugyaLines.appendChild(divider);
        lastDaf = line.daf;
      }

      // Subtle Hebrew section header on Mishnah <-> Gemara transition
      if (line.type && line.type !== lastType) {
        const label = document.createElement('div');
        label.className = 'section-label-he';
        label.textContent = line.type === 'mishnah' ? 'משנה' : 'גמרא';
        el.sugyaLines.appendChild(label);
        lastType = line.type;
      }

      const p = document.createElement('p');
      p.className = `sugya-line type-${line.type || 'gemara'}`;
      p.textContent = line.text;
      el.sugyaLines.appendChild(p);
    });
  }

  /* ========================================================================
     Rendering: Collapsible Sources Pane
     ======================================================================== */

  function renderSources(sugya) {
    const miqra = (sugya.sources && sugya.sources.miqra) || [];
    const mt = (sugya.sources && sugya.sources.mishneh_torah) || [];

    el.sourcesToggleLabel.textContent = `Sources · ${miqra.length} Miqra · ${mt.length} Mishneh Torah`;
    el.countMiqra.textContent = String(miqra.length);
    el.countMt.textContent = String(mt.length);

    // If current active tab has 0 items and the other has items, switch automatically
    if (state.activeSourceTab === 'miqra' && miqra.length === 0 && mt.length > 0) {
      state.activeSourceTab = 'mishneh_torah';
    } else if (state.activeSourceTab === 'mishneh_torah' && mt.length === 0 && miqra.length > 0) {
      state.activeSourceTab = 'miqra';
    }

    el.tabMiqra.setAttribute('aria-selected', String(state.activeSourceTab === 'miqra'));
    el.tabMt.setAttribute('aria-selected', String(state.activeSourceTab === 'mishneh_torah'));

    const items = state.activeSourceTab === 'miqra' ? miqra : mt;
    el.sourcesList.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'sources-empty';
      empty.textContent =
        state.activeSourceTab === 'miqra'
          ? 'No Miqra verses cited in this sugya.'
          : 'No Mishneh Torah halakhot linked for this sugya.';
      el.sourcesList.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'source-card';

      const header = document.createElement('div');
      header.className = 'source-card-header';

      const citations = document.createElement('div');
      citations.className = 'source-citations';

      const refHe = document.createElement('span');
      refHe.className = 'source-ref-he';
      refHe.dir = 'rtl';
      refHe.textContent = item.ref_he || '';

      const refEn = document.createElement('span');
      refEn.className = 'source-ref-en';
      refEn.textContent = item.ref_en || '';

      citations.append(refHe, refEn);
      header.appendChild(citations);

      if (item.url) {
        const link = document.createElement('a');
        link.className = 'source-ext-link';
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Mechon Mamre ↗';
        header.appendChild(link);
      }

      const text = document.createElement('p');
      text.className = 'source-text-he';
      text.dir = 'rtl';
      text.lang = 'he';
      text.textContent = item.text_he || '';

      card.append(header, text);
      el.sourcesList.appendChild(card);
    });
  }

  /* ========================================================================
     Rendering: Playlist Sidebar (All 8 Classes + Archive Gap Notes)
     ======================================================================== */

  function renderPlaylist() {
    const sugya = getCurrentSugya();
    const sugyaClassMap = new Map();
    (sugya.classes || []).forEach((sc) => {
      sugyaClassMap.set(sc.slug, sc);
    });

    el.playlistList.innerHTML = '';

    let prevNumber = 0;
    state.data.classes.forEach((cls) => {
      // Insert subtle archive gap note for missing classes (Makkot 5, Makkot 9)
      if (prevNumber > 0 && cls.number > prevNumber + 1) {
        for (let missing = prevNumber + 1; missing < cls.number; missing++) {
          const gap = document.createElement('div');
          gap.className = 'class-gap-note';
          gap.setAttribute('role', 'listitem');
          gap.innerHTML = `<span>Makkot ${missing}</span><span>Absent from YafeBeito archive</span>`;
          el.playlistList.appendChild(gap);
        }
      }
      prevNumber = cls.number;

      const match = sugyaClassMap.get(cls.slug);
      const isActive = cls.slug === state.currentClassSlug;

      const card = document.createElement('div');
      card.className = 'class-card';
      card.setAttribute('role', 'listitem');
      card.tabIndex = 0;
      if (match) card.classList.add('is-sugya-match');
      if (isActive) card.classList.add('is-active');

      const topRow = document.createElement('div');
      topRow.className = 'class-card-top';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'class-title-wrap';

      if (isActive) {
        const dot = document.createElement('span');
        dot.className = 'playing-indicator';
        dot.setAttribute('aria-hidden', 'true');
        titleWrap.appendChild(dot);
      }

      const title = document.createElement('span');
      title.className = 'class-card-title';
      title.textContent = cls.title;
      titleWrap.appendChild(title);

      const dur = document.createElement('span');
      dur.className = 'class-card-duration';
      dur.textContent = formatTime(cls.durationSec);

      topRow.append(titleWrap, dur);

      const metaRow = document.createElement('div');
      metaRow.className = 'class-card-meta';

      const ybTag = document.createElement('span');
      ybTag.className = 'meta-tag';
      ybTag.textContent = `YB ${cls.yb}`;

      const dafTag = document.createElement('span');
      dafTag.className = 'meta-tag';
      dafTag.textContent = `Daf ${cls.daf_range}`;

      metaRow.append(ybTag, dafTag);

      if (cls.bridges_sugyot) {
        const bridgeTag = document.createElement('span');
        bridgeTag.className = 'meta-tag bridge';
        bridgeTag.textContent = 'Bridges sugyot';
        metaRow.appendChild(bridgeTag);
      }

      card.append(topRow, metaRow);

      if (match) {
        const jumpBtn = document.createElement('button');
        jumpBtn.type = 'button';
        jumpBtn.className = 'sugya-jump-badge';
        jumpBtn.textContent = `▶ Sugya ${sugya.number} · ${match.timestamp_note || formatTime(match.start_sec || 0)}`;
        jumpBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          loadClass(cls.slug, { startSec: match.start_sec || 0, autoPlay: true });
          closeMobileDrawer();
        });
        card.appendChild(jumpBtn);
      }

      const activateCard = () => {
        const startSec = match && cls.slug !== state.currentClassSlug ? match.start_sec || 0 : 0;
        if (cls.slug === state.currentClassSlug) {
          togglePlayPause();
        } else {
          loadClass(cls.slug, { startSec, autoPlay: true });
        }
        closeMobileDrawer();
      };

      card.addEventListener('click', activateCard);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateCard();
        }
      });

      el.playlistList.appendChild(card);
    });
  }

  /* ========================================================================
     Audio Player Controller
     ======================================================================== */

  function updateModeButtons() {
    const isCleaned = state.audioMode === 'cleaned';
    el.modeCleaned.classList.toggle('active', isCleaned);
    el.modeCleaned.setAttribute('aria-checked', String(isCleaned));
    el.modeOriginal.classList.toggle('active', !isCleaned);
    el.modeOriginal.setAttribute('aria-checked', String(!isCleaned));
    el.modeOriginal.textContent = state.audioBaseUrl ? 'Original' : 'Original ↗';
    el.modeOriginal.title = state.audioBaseUrl ? '' : 'Opens the original recording in Google Drive';
  }

  function updatePlayPauseUI() {
    const playing = !el.audioEl.paused && !el.audioEl.ended;
    el.iconPlay.hidden = playing;
    el.iconPause.hidden = !playing;
    el.btnPlayPause.setAttribute('aria-label', playing ? 'Pause audio' : 'Play audio');
  }

  function hideAudioError() {
    el.audioError.hidden = true;
  }

  function showAudioError(cls) {
    const fileId = state.audioMode === 'original' ? cls.originalId : cls.cleanedId;
    const driveUrl = getDriveViewUrl(fileId);
    el.audioErrorDriveLink.href = driveUrl;
    el.audioErrorText.textContent = state.audioBaseUrl
      ? `Unable to load audio from "${resolveAudioUrl(cls, state.audioMode)}". Check your Audio Source URL or open directly in Google Drive.`
      : `Could not load the audio for "${cls.title}". Check your connection and press play again.`;
    el.audioError.hidden = false;
  }

  function loadClass(slug, options = {}) {
    const cls = getClassBySlug(slug);
    if (!cls) return;

    const { startSec = 0, autoPlay = false } = options;
    state.currentClassSlug = cls.slug;
    state.pendingSeekSec = startSec;
    state.pendingAutoPlay = autoPlay;

    hideAudioError();

    const fileId = state.audioMode === 'original' ? cls.originalId : cls.cleanedId;
    const driveUrl = getDriveViewUrl(fileId);
    const streamUrl = resolveAudioUrl(cls, state.audioMode);

    el.playerTitle.textContent = cls.title;
    el.playerYb.textContent = `YB ${cls.yb}`;
    el.driveLink.href = driveUrl;

    el.timeCurrent.textContent = formatTime(startSec);
    el.timeDuration.textContent = formatTime(cls.durationSec);
    el.seekBar.max = String(cls.durationSec || 100);
    el.seekBar.value = String(startSec);

    el.audioEl.src = streamUrl;
    el.audioEl.playbackRate = state.playbackRate;
    el.audioEl.load();

    if (autoPlay) {
      el.audioEl.play().catch(() => {
        // Error handler or autoplay policy will handle UI state
        updatePlayPauseUI();
      });
    } else {
      updatePlayPauseUI();
    }

    renderPlaylist();
    renderSugyaClassChips(getCurrentSugya());
  }

  function switchAudioMode(newMode) {
    const cls = getCurrentClass();
    if (newMode === 'original' && !state.audioBaseUrl) {
      window.open(getDriveViewUrl(cls.originalId), '_blank', 'noopener');
      return;
    }
    if (newMode === state.audioMode) return;
    const wasPlaying = !el.audioEl.paused && !el.audioEl.ended;
    const savedTime = Number.isFinite(el.audioEl.currentTime) ? el.audioEl.currentTime : 0;

    state.audioMode = newMode;
    localStorage.setItem(STORAGE_KEYS.mode, newMode);
    updateModeButtons();

    if (cls) {
      loadClass(cls.slug, { startSec: savedTime, autoPlay: wasPlaying });
    }
  }

  function togglePlayPause() {
    if (!el.audioEl.src) {
      loadClass(state.currentClassSlug || state.data.classes[0].slug, { autoPlay: true });
      return;
    }
    if (el.audioEl.paused) {
      hideAudioError();
      el.audioEl.play().catch(() => {
        showAudioError(getCurrentClass());
      });
    } else {
      el.audioEl.pause();
    }
  }

  function seekBy(deltaSec) {
    const cls = getCurrentClass();
    const maxDur = Number.isFinite(el.audioEl.duration) && el.audioEl.duration > 0
      ? el.audioEl.duration
      : (cls ? cls.durationSec : 0);
    const current = Number.isFinite(el.audioEl.currentTime) ? el.audioEl.currentTime : 0;
    const target = Math.max(0, Math.min(maxDur || Infinity, current + deltaSec));
    if (el.audioEl.readyState >= 1) {
      el.audioEl.currentTime = target;
    } else {
      state.pendingSeekSec = target;
    }
    el.timeCurrent.textContent = formatTime(target);
    el.seekBar.value = String(Math.floor(target));
  }

  /* ========================================================================
     Navigation & Drawer Helpers
     ======================================================================== */

  function goToSugya(index, scrollTop = true) {
    const clamped = Math.max(0, Math.min(state.data.sugyot.length - 1, index));
    state.currentSugyaIndex = clamped;
    renderSugya();
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openMobileDrawer() {
    el.playlistDrawer.classList.add('open');
    el.drawerBackdrop.hidden = false;
    el.mobilePlaylistBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMobileDrawer() {
    el.playlistDrawer.classList.remove('open');
    el.drawerBackdrop.hidden = true;
    el.mobilePlaylistBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleSettingsPopover(forceState) {
    const nextOpen = typeof forceState === 'boolean' ? forceState : el.settingsPopover.hidden;
    el.settingsPopover.hidden = !nextOpen;
    el.btnAudioSettings.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) {
      el.audioBaseInput.value = state.audioBaseUrl;
      el.audioBaseInput.focus();
    }
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */

  function bindEvents() {
    // Sugya selection & navigation
    el.sugyaSelect.addEventListener('change', (e) => {
      goToSugya(parseInt(e.target.value, 10));
    });
    el.prevSugyaTop.addEventListener('click', () => goToSugya(state.currentSugyaIndex - 1));
    el.nextSugyaTop.addEventListener('click', () => goToSugya(state.currentSugyaIndex + 1));
    el.prevSugyaBottom.addEventListener('click', () => goToSugya(state.currentSugyaIndex - 1));
    el.nextSugyaBottom.addEventListener('click', () => goToSugya(state.currentSugyaIndex + 1));

    // Hash change (browser back/forward)
    window.addEventListener('hashchange', () => {
      const id = window.location.hash.replace(/^#/, '');
      const idx = state.data.sugyot.findIndex((s) => s.id === id);
      if (idx !== -1 && idx !== state.currentSugyaIndex) {
        goToSugya(idx, false);
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        if (state.currentSugyaIndex > 0) goToSugya(state.currentSugyaIndex - 1);
      } else if (e.key === 'ArrowRight') {
        if (state.currentSugyaIndex < state.data.sugyot.length - 1) goToSugya(state.currentSugyaIndex + 1);
      } else if (e.key === 'Escape') {
        closeMobileDrawer();
        toggleSettingsPopover(false);
      }
    });

    // Font size controls
    el.fontDec.addEventListener('click', () => {
      state.hebrewFontRem = Math.max(1.05, state.hebrewFontRem - 0.1);
      applyHebrewFontSize();
    });
    el.fontInc.addEventListener('click', () => {
      state.hebrewFontRem = Math.min(2.0, state.hebrewFontRem + 0.1);
      applyHebrewFontSize();
    });

    // Mobile playlist drawer
    el.mobilePlaylistBtn.addEventListener('click', openMobileDrawer);
    el.closeDrawerBtn.addEventListener('click', closeMobileDrawer);
    el.drawerBackdrop.addEventListener('click', closeMobileDrawer);

    // Sources pane collapse & tabs
    el.sourcesToggle.addEventListener('click', () => {
      state.sourcesOpen = !state.sourcesOpen;
      el.sourcesToggle.setAttribute('aria-expanded', String(state.sourcesOpen));
      el.sourcesBody.hidden = !state.sourcesOpen;
    });

    el.tabMiqra.addEventListener('click', () => {
      state.activeSourceTab = 'miqra';
      renderSources(getCurrentSugya());
    });
    el.tabMt.addEventListener('click', () => {
      state.activeSourceTab = 'mishneh_torah';
      renderSources(getCurrentSugya());
    });

    // Audio player controls
    el.modeCleaned.addEventListener('click', () => switchAudioMode('cleaned'));
    el.modeOriginal.addEventListener('click', () => switchAudioMode('original'));
    el.btnPlayPause.addEventListener('click', togglePlayPause);
    el.btnRewind.addEventListener('click', () => seekBy(-30));
    el.btnForward.addEventListener('click', () => seekBy(60));

    el.playbackRate.value = String(state.playbackRate);
    el.playbackRate.addEventListener('change', (e) => {
      state.playbackRate = parseFloat(e.target.value) || 1;
      el.audioEl.playbackRate = state.playbackRate;
      localStorage.setItem(STORAGE_KEYS.rate, String(state.playbackRate));
    });

    // Seek bar
    el.seekBar.addEventListener('input', () => {
      state.isSeeking = true;
      el.timeCurrent.textContent = formatTime(parseFloat(el.seekBar.value));
    });
    el.seekBar.addEventListener('change', () => {
      const target = parseFloat(el.seekBar.value);
      if (Number.isFinite(target) && el.audioEl.readyState >= 1) {
        el.audioEl.currentTime = target;
      } else {
        state.pendingSeekSec = target;
      }
      state.isSeeking = false;
    });

    // Native audio element events
    el.audioEl.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(el.audioEl.duration) && el.audioEl.duration > 0) {
        el.seekBar.max = String(Math.floor(el.audioEl.duration));
        el.timeDuration.textContent = formatTime(el.audioEl.duration);
      }
      el.audioEl.playbackRate = state.playbackRate;
      if (state.pendingSeekSec !== null) {
        const clamped = Number.isFinite(el.audioEl.duration)
          ? Math.min(state.pendingSeekSec, el.audioEl.duration)
          : state.pendingSeekSec;
        el.audioEl.currentTime = clamped;
        state.pendingSeekSec = null;
      }
      if (state.pendingAutoPlay) {
        state.pendingAutoPlay = false;
        el.audioEl.play().catch(() => updatePlayPauseUI());
      }
    });

    el.audioEl.addEventListener('timeupdate', () => {
      if (state.isSeeking) return;
      const cur = el.audioEl.currentTime || 0;
      el.timeCurrent.textContent = formatTime(cur);
      el.seekBar.value = String(Math.floor(cur));
    });

    el.audioEl.addEventListener('play', () => {
      hideAudioError();
      updatePlayPauseUI();
    });
    el.audioEl.addEventListener('pause', updatePlayPauseUI);
    el.audioEl.addEventListener('ended', updatePlayPauseUI);
    el.audioEl.addEventListener('error', () => {
      updatePlayPauseUI();
      if (state.currentClassSlug) {
        showAudioError(getCurrentClass());
      }
    });

    // Error banner & settings popover
    el.audioErrorDismiss.addEventListener('click', hideAudioError);
    el.audioErrorSettingsBtn.addEventListener('click', () => toggleSettingsPopover(true));
    el.btnAudioSettings.addEventListener('click', () => toggleSettingsPopover());
    el.closeSettingsBtn.addEventListener('click', () => toggleSettingsPopover(false));

    el.saveAudioBase.addEventListener('click', () => {
      state.audioBaseUrl = el.audioBaseInput.value.trim();
      localStorage.setItem(STORAGE_KEYS.audioBase, state.audioBaseUrl);
      if (!state.audioBaseUrl) state.audioMode = 'cleaned';
      updateModeButtons();
      toggleSettingsPopover(false);
      const cls = getCurrentClass();
      if (cls) {
        const cur = Number.isFinite(el.audioEl.currentTime) ? el.audioEl.currentTime : 0;
        const wasPlaying = !el.audioEl.paused;
        loadClass(cls.slug, { startSec: cur, autoPlay: wasPlaying });
      }
    });

    el.resetAudioBase.addEventListener('click', () => {
      state.audioBaseUrl = '';
      el.audioBaseInput.value = '';
      localStorage.removeItem(STORAGE_KEYS.audioBase);
      state.audioMode = 'cleaned';
      updateModeButtons();
      toggleSettingsPopover(false);
      const cls = getCurrentClass();
      if (cls) {
        const cur = Number.isFinite(el.audioEl.currentTime) ? el.audioEl.currentTime : 0;
        const wasPlaying = !el.audioEl.paused;
        loadClass(cls.slug, { startSec: cur, autoPlay: wasPlaying });
      }
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */

  async function init() {
    try {
      state.data = await loadStudyData();
    } catch (err) {
      el.sugyaTitleHe.textContent = 'Error loading study data';
      el.sugyaLines.textContent = err.message;
      return;
    }

    el.tractateHe.textContent = state.data.tractate_he || 'מסכת מכות';
    el.headerRange.textContent = `Ch. ${state.data.chapter || 1} · Daf ${state.data.daf_range || '2a–3b'}`;

    applyHebrewFontSize();
    updateModeButtons();
    populateSugyaSelect();
    bindEvents();

    // Restore sugya from URL hash if present
    const hashId = window.location.hash.replace(/^#/, '');
    const hashIdx = state.data.sugyot.findIndex((s) => s.id === hashId);
    state.currentSugyaIndex = hashIdx !== -1 ? hashIdx : 0;

    // Load first associated class for the initial sugya (paused)
    const initialSugya = getCurrentSugya();
    const firstClass = (initialSugya.classes && initialSugya.classes[0]) || state.data.classes[0];
    if (firstClass) {
      loadClass(firstClass.slug, { startSec: firstClass.start_sec || 0, autoPlay: false });
    }

    renderSugya();
  }

  init();
})();
