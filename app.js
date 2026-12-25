(function () {
  "use strict";

  const data = window.PORTFOLIO_DATA || { profile: {}, videos: [] };
  const profile = data.profile || {};
  const allVideos = Array.isArray(data.videos) ? data.videos : [];

  const SPEEDS = [1, 1.25, 1.5, 0.75];
  const WELCOME_STORAGE_KEY = "portfolio_welcome_v1";
  const WELCOME_SEEN_KEY = "portfolio_welcome_seen";
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const ICONS = {
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>',
    playLg: '<polygon points="7 4 20 12 7 20 7 4"></polygon>',
    pauseLg: '<rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect>',
    volumeOn: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
    volumeOff: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>',
  };

  // State
  const state = {
    activeCategory: "全部",
    filteredVideos: allVideos.slice(),
    autoplayWall: loadBool("reel_autoplay_wall", true),
    visibleCards: new Set(),
    gridObserver: null,
    reelOpen: false,
    reelIndex: 0,
    muted: loadBool("reel_muted", false),
    speedIdx: 0,
    cleanMode: false,
    switching: false,
    scrubbing: false,
    activeHoverCard: null,
    hoverTimer: null,
    wheelCooldown: 0,
    shownSwipeHint: false,
    welcomeFromUrl: false,
    welcomeConfig: null,
  };

  // DOM References
  const dom = {
    brandName: document.getElementById("brandName"),
    availabilityText: document.getElementById("availabilityText"),
    availabilityPill: document.getElementById("availabilityPill"),
    heroTagline: document.getElementById("heroTagline"),
    heroBio: document.getElementById("heroBio"),
    statCount: document.getElementById("statCount"),
    footerBrand: document.getElementById("footerBrand"),
    categoryTabs: document.getElementById("categoryTabs"),
    videoGrid: document.getElementById("videoGrid"),
    emptyState: document.getElementById("emptyState"),
    resetFilterBtn: document.getElementById("resetFilterBtn"),
    openFeedBtn: document.getElementById("openFeedBtn"),
    openContactBtn: document.getElementById("openContactBtn"),
    openWelcomeEditorBtn: document.getElementById("openWelcomeEditorBtn"),
    autoplayToggleBtn: document.getElementById("autoplayToggleBtn"),
    autoplayToggleLabel: document.getElementById("autoplayToggleLabel"),
    densityBtns: document.querySelectorAll(".density-btn"),

    // Reel Viewer
    reelOverlay: document.getElementById("reelOverlay"),
    reelBlurVideo: document.getElementById("reelBlurVideo"),
    reelAmbient: document.getElementById("reelAmbient"),
    reelCloseBtn: document.getElementById("reelCloseBtn"),
    reelCounter: document.getElementById("reelCounter"),
    reelCleanBtn: document.getElementById("reelCleanBtn"),
    reelShareBtn: document.getElementById("reelShareBtn"),
    reelPrevBtn: document.getElementById("reelPrevBtn"),
    reelNextBtn: document.getElementById("reelNextBtn"),
    reelDots: document.getElementById("reelDots"),
    reelStage: document.getElementById("reelStage"),
    reelFrame: document.getElementById("reelFrame"),
    reelVideo: document.getElementById("reelVideo"),
    reelSpinner: document.getElementById("reelSpinner"),
    reelTapIndicator: document.getElementById("reelTapIndicator"),
    reelTapIcon: document.getElementById("reelTapIcon"),
    unmuteNudge: document.getElementById("unmuteNudge"),
    swipeHint: document.getElementById("swipeHint"),

    // Controls
    reelScrubber: document.getElementById("reelScrubber"),
    scrubberBuffered: document.getElementById("scrubberBuffered"),
    scrubberFill: document.getElementById("scrubberFill"),
    scrubberThumb: document.getElementById("scrubberThumb"),
    ctrlPlayBtn: document.getElementById("ctrlPlayBtn"),
    ctrlTimecode: document.getElementById("ctrlTimecode"),
    ctrlSpeedBtn: document.getElementById("ctrlSpeedBtn"),
    ctrlMuteBtn: document.getElementById("ctrlMuteBtn"),
    ctrlFullscreenBtn: document.getElementById("ctrlFullscreenBtn"),

    // Mobile HUD
    mobileCategory: document.getElementById("mobileCategory"),
    mobileTitle: document.getElementById("mobileTitle"),
    mobileDesc: document.getElementById("mobileDesc"),
    mobileMuteBtn: document.getElementById("mobileMuteBtn"),
    mobileMuteIcon: document.getElementById("mobileMuteIcon"),
    mobileMuteText: document.getElementById("mobileMuteText"),
    mobileSpeedBtn: document.getElementById("mobileSpeedBtn"),
    mobileSpeedText: document.getElementById("mobileSpeedText"),
    mobileShareBtn: document.getElementById("mobileShareBtn"),

    // Desktop Sidebar
    sideCategory: document.getElementById("sideCategory"),
    sideYear: document.getElementById("sideYear"),
    sideTitle: document.getElementById("sideTitle"),
    sideClient: document.getElementById("sideClient"),
    sideDesc: document.getElementById("sideDesc"),
    sideTags: document.getElementById("sideTags"),
    sideRatio: document.getElementById("sideRatio"),
    sideRes: document.getElementById("sideRes"),
    sideDuration: document.getElementById("sideDuration"),

    // Welcome Splash Overlay
    welcomeOverlay: document.getElementById("welcomeOverlay"),
    welcomeCloseBtn: document.getElementById("welcomeCloseBtn"),
    welcomeBadge: document.getElementById("welcomeBadge"),
    welcomeTitle: document.getElementById("welcomeTitle"),
    welcomeMessage: document.getElementById("welcomeMessage"),
    welcomeEnterBtn: document.getElementById("welcomeEnterBtn"),
    welcomeBtnText: document.getElementById("welcomeBtnText"),

    // Welcome Editor Modal
    welcomeEditorModal: document.getElementById("welcomeEditorModal"),
    closeWelcomeEditorBtn: document.getElementById("closeWelcomeEditorBtn"),
    welcomeEnabledInput: document.getElementById("welcomeEnabledInput"),
    welcomeTitleInput: document.getElementById("welcomeTitleInput"),
    welcomeMsgInput: document.getElementById("welcomeMsgInput"),
    welcomeBtnInput: document.getElementById("welcomeBtnInput"),
    saveAndPreviewWelcomeBtn: document.getElementById("saveAndPreviewWelcomeBtn"),
    copyWelcomeLinkBtn: document.getElementById("copyWelcomeLinkBtn"),
    resetWelcomeBtn: document.getElementById("resetWelcomeBtn"),

    // Contact Modal
    contactModal: document.getElementById("contactModal"),
    closeContactBtn: document.getElementById("closeContactBtn"),
    contactNote: document.getElementById("contactNote"),
    contactWechat: document.getElementById("contactWechat"),
    contactEmail: document.getElementById("contactEmail"),
    socialLinks: document.getElementById("socialLinks"),

    toast: document.getElementById("toast"),
  };

  // ========================================================================
  // Helpers
  // ========================================================================

  function loadBool(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val === null ? fallback : val === "1";
    } catch {
      return fallback;
    }
  }

  function saveBool(key, val) {
    try {
      localStorage.setItem(key, val ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }

  function resolveMediaUrl(url) {
    if (!url) return "";
    if (/^(https?:|data:|blob:)/i.test(url)) return url;
    const base = (profile.videoBaseUrl || "").trim();
    const joined = !base
      ? url
      : base.replace(/\/+$/, "") + "/" + url.replace(/^\/+/, "");
    return encodeURI(decodeURI(joined));
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  let toastTimer = null;
  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.remove("is-visible");
    }, 2400);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(successMsg);
    } catch {
      showToast("复制失败，请手动复制");
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateBodyScrollLock() {
    const anyModalOpen =
      state.reelOpen ||
      dom.contactModal.classList.contains("is-open") ||
      dom.welcomeEditorModal.classList.contains("is-open") ||
      dom.welcomeOverlay.classList.contains("is-open");
    document.body.classList.toggle("no-scroll", anyModalOpen);
  }

  // ========================================================================
  // Profile & Contact Hydration
  // ========================================================================

  function hydrateProfile() {
    const brand = profile.brand || "REEL.STUDIO";
    const tagline = profile.tagline || "9:16 竖屏视频作品集";
    document.title = tagline.includes(brand) ? `${tagline} · 9:16 竖屏视频` : `${brand} · ${tagline}`;

    dom.brandName.textContent = brand;
    dom.heroTagline.textContent = tagline;

    if (Array.isArray(profile.bioLines) && profile.bioLines.length) {
      const rowsHtml = profile.bioLines
        .map(
          (line) => `
          <div class="bio-row">
            <span class="bio-tag${line.accent ? " is-accent" : ""}">${escapeHtml(line.label)}</span>
            <span class="bio-text">${escapeHtml(line.text)}</span>
          </div>`
        )
        .join("");
      const catHtml = profile.categoryLine
        ? `<div class="bio-category-line">${escapeHtml(profile.categoryLine)}</div>`
        : "";
      dom.heroBio.innerHTML = `<div class="bio-stack">${rowsHtml}${catHtml}</div>`;
    } else {
      dom.heroBio.textContent = profile.bio || "";
    }

    dom.statCount.textContent = String(allVideos.length).padStart(2, "0");
    dom.footerBrand.textContent = `© ${new Date().getFullYear()} ${brand} · 9:16 VERTICAL PORTFOLIO`;

    if (profile.availability) {
      dom.availabilityText.textContent = profile.availability;
    } else {
      dom.availabilityPill.hidden = true;
    }

    const contact = profile.contact || {};
    dom.contactNote.textContent = contact.note || "";
    dom.contactWechat.textContent = contact.wechat || "未设置";
    dom.contactEmail.textContent = contact.email || "未设置";

    const socials = contact.socials || [];
    dom.socialLinks.innerHTML = "";
    dom.socialLinks.hidden = socials.length === 0;
    socials.forEach((s) => {
      const a = document.createElement("a");
      a.className = "social-pill";
      a.href = s.url || "#";
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = s.handle ? `${s.label} · ${s.handle}` : s.label;
      dom.socialLinks.appendChild(a);
    });
  }

  // ========================================================================
  // Welcome Greeting System (Config + Local Override + Shareable URL Params)
  // ========================================================================

  function getDefaultWelcome() {
    const w = profile.welcome || {};
    return {
      enabled: w.enabled !== false,
      badge: w.badge || `WELCOME · ${profile.brand || "REEL.STUDIO"}`,
      title: w.title || `你好，欢迎来到${profile.tagline || "作品集"}`,
      message: w.message || "点击任意竖屏作品即可全屏有声观看。",
      buttonText: w.buttonText || "进入作品集",
    };
  }

  function loadWelcomeConfig() {
    const def = getDefaultWelcome();
    let cfg = Object.assign({}, def);

    try {
      const savedRaw = localStorage.getItem(WELCOME_STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        cfg = Object.assign(cfg, parsed);
      }
    } catch {
      // ignore invalid storage
    }

    // URL query parameters (?wt=标题&wm=正文&wb=按钮) take highest priority for personalized sharing
    try {
      const params = new URLSearchParams(location.search);
      const wt = params.get("wt");
      const wm = params.get("wm");
      const wb = params.get("wb");
      if (wt || wm || wb) {
        state.welcomeFromUrl = true;
        cfg.enabled = true;
        if (wt) cfg.title = wt;
        if (wm) cfg.message = wm;
        if (wb) cfg.buttonText = wb;
      }
    } catch {
      // ignore query parse errors
    }

    state.welcomeConfig = cfg;
    applyWelcomeToOverlay();
  }

  function applyWelcomeToOverlay() {
    const cfg = state.welcomeConfig || getDefaultWelcome();
    dom.welcomeBadge.textContent = cfg.badge;
    dom.welcomeTitle.textContent = cfg.title;
    dom.welcomeMessage.textContent = cfg.message;
    dom.welcomeBtnText.textContent = cfg.buttonText || "进入作品集";
  }

  function openWelcomeOverlay() {
    applyWelcomeToOverlay();
    dom.welcomeOverlay.classList.add("is-open");
    dom.welcomeOverlay.setAttribute("aria-hidden", "false");
    updateBodyScrollLock();
  }

  function closeWelcomeOverlay() {
    if (!dom.welcomeOverlay.classList.contains("is-open")) return;
    dom.welcomeOverlay.classList.remove("is-open");
    dom.welcomeOverlay.setAttribute("aria-hidden", "true");
    try {
      sessionStorage.setItem(WELCOME_SEEN_KEY, "1");
    } catch {
      // ignore
    }
    updateBodyScrollLock();
    // Entering via click gesture also ensures gallery autoplay resumes on strict browsers
    if (state.autoplayWall && !state.reelOpen) {
      resumeVisibleGridVideos();
    }
  }

  function openWelcomeEditor() {
    const cfg = state.welcomeConfig || getDefaultWelcome();
    dom.welcomeEnabledInput.checked = Boolean(cfg.enabled);
    dom.welcomeTitleInput.value = cfg.title || "";
    dom.welcomeMsgInput.value = cfg.message || "";
    dom.welcomeBtnInput.value = cfg.buttonText || "进入作品集";
    dom.welcomeEditorModal.classList.add("is-open");
    dom.welcomeEditorModal.setAttribute("aria-hidden", "false");
    updateBodyScrollLock();
  }

  function closeWelcomeEditor() {
    dom.welcomeEditorModal.classList.remove("is-open");
    dom.welcomeEditorModal.setAttribute("aria-hidden", "true");
    updateBodyScrollLock();
  }

  function readWelcomeForm() {
    const def = getDefaultWelcome();
    return {
      enabled: dom.welcomeEnabledInput.checked,
      badge: def.badge,
      title: dom.welcomeTitleInput.value.trim() || def.title,
      message: dom.welcomeMsgInput.value.trim() || def.message,
      buttonText: dom.welcomeBtnInput.value.trim() || "进入作品集",
    };
  }

  function maybeShowInitialWelcome() {
    // Skip welcome overlay when landing on a direct #v= video deep-link
    if (location.hash.startsWith("#v=")) return;
    const cfg = state.welcomeConfig || getDefaultWelcome();
    if (!cfg.enabled) return;

    let seen = false;
    try {
      seen = sessionStorage.getItem(WELCOME_SEEN_KEY) === "1";
    } catch {
      seen = false;
    }

    if (state.welcomeFromUrl || !seen) {
      openWelcomeOverlay();
    }
  }

  // ========================================================================
  // Categories, Autoplay Wall & Gallery Grid
  // ========================================================================

  function syncAutoplayToggleUi() {
    dom.autoplayToggleBtn.classList.toggle("is-active", state.autoplayWall);
    dom.autoplayToggleBtn.setAttribute("aria-pressed", String(state.autoplayWall));
    dom.autoplayToggleLabel.textContent = state.autoplayWall ? "自动播放" : "已暂停预览";
  }

  function renderCategories() {
    const counts = new Map();
    counts.set("全部", allVideos.length);
    const distinctCats = new Set();
    allVideos.forEach((v) => {
      const cat = v.category || "未分类";
      distinctCats.add(cat);
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });

    const entries =
      distinctCats.size <= 1
        ? [["全部", allVideos.length]]
        : Array.from(counts.entries());

    dom.categoryTabs.innerHTML = "";
    entries.forEach(([cat, count]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-tab" + (cat === state.activeCategory ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(cat === state.activeCategory));
      btn.innerHTML = `${escapeHtml(cat)} <span class="cat-count">${count}</span>`;
      btn.addEventListener("click", () => selectCategory(cat));
      dom.categoryTabs.appendChild(btn);
    });
  }

  function selectCategory(cat) {
    pauseAllGridVideos();
    state.activeCategory = cat;
    state.filteredVideos =
      cat === "全部"
        ? allVideos.slice()
        : allVideos.filter((v) => (v.category || "未分类") === cat);
    renderCategories();
    renderGallery();
  }

  function playCardVideo(card) {
    if (!card || state.reelOpen) return;
    const vid = card.querySelector(".card-video");
    if (!vid) return;

    if (!vid.getAttribute("src") && vid.dataset.src) {
      vid.src = vid.dataset.src;
    }

    const markPlaying = () => {
      if (state.reelOpen) return;
      if (!state.autoplayWall && state.activeHoverCard !== card) return;
      card.classList.add("is-previewing");
    };

    if (vid.readyState >= 3 && !vid.paused) {
      markPlaying();
      return;
    }

    vid.addEventListener("playing", markPlaying, { once: true });
    vid.play().catch(() => {
      // Browser autoplay restriction: poster remains visible gracefully
    });
  }

  function pauseCardVideo(card, hideVideo) {
    if (!card) return;
    const vid = card.querySelector(".card-video");
    if (vid) {
      vid.pause();
    }
    if (hideVideo) {
      card.classList.remove("is-previewing");
      const bar = card.querySelector(".card-progress-fill");
      if (bar) bar.style.width = "0%";
    }
  }

  function pauseAllGridVideos(hideVideo) {
    clearTimeout(state.hoverTimer);
    state.activeHoverCard = null;
    dom.videoGrid.querySelectorAll(".video-card").forEach((card) => {
      pauseCardVideo(card, Boolean(hideVideo));
    });
  }

  function resumeVisibleGridVideos() {
    if (!state.autoplayWall || state.reelOpen) return;
    state.visibleCards.forEach((card) => {
      playCardVideo(card);
    });
  }

  function setupGridObserver() {
    if (state.gridObserver) {
      state.gridObserver.disconnect();
    }
    state.visibleCards.clear();

    if (typeof IntersectionObserver === "undefined") {
      dom.videoGrid.querySelectorAll(".video-card").forEach((card) => {
        state.visibleCards.add(card);
        if (state.autoplayWall && !state.reelOpen) playCardVideo(card);
      });
      return;
    }

    state.gridObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const card = entry.target;
          if (entry.isIntersecting) {
            state.visibleCards.add(card);
            if (state.autoplayWall && !state.reelOpen) {
              playCardVideo(card);
            }
          } else {
            state.visibleCards.delete(card);
            pauseCardVideo(card, false);
          }
        });
      },
      { rootMargin: "160px 0px", threshold: 0.1 }
    );

    dom.videoGrid.querySelectorAll(".video-card").forEach((card) => {
      state.gridObserver.observe(card);
    });
  }

  function renderGallery() {
    pauseAllGridVideos(true);
    dom.videoGrid.innerHTML = "";

    if (!state.filteredVideos.length) {
      dom.emptyState.hidden = false;
      return;
    }
    dom.emptyState.hidden = true;

    const frag = document.createDocumentFragment();

    state.filteredVideos.forEach((video, idx) => {
      const card = document.createElement("article");
      card.className = "video-card";
      card.tabIndex = 0;
      card.dataset.index = String(idx);
      card.dataset.id = video.id;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `全屏播放视频：${video.title || video.id}`);

      const posterUrl = video.poster ? resolveMediaUrl(video.poster) : "";
      const videoUrl = resolveMediaUrl(video.src);
      const indexLabel = String(idx + 1).padStart(2, "0");

      const posterHtml = posterUrl
        ? `<img class="card-poster" src="${escapeHtml(posterUrl)}" alt="${escapeHtml(video.title)}" loading="lazy" decoding="async" />`
        : "";

      card.innerHTML = `
        <div class="card-media">
          <video class="card-video" data-src="${escapeHtml(videoUrl)}" muted loop playsinline webkit-playsinline preload="none"></video>
          ${posterHtml}
        </div>
        <div class="card-scrim"></div>
        <div class="card-top">
          <span class="card-badge">${escapeHtml(video.category || "作品")}</span>
          <span class="card-duration">
            <span class="preview-live-dot" aria-hidden="true"></span>
            <span>${escapeHtml(video.duration || "9:16")}</span>
          </span>
        </div>
        <div class="card-play-badge" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="7 4 20 12 7 20 7 4"></polygon>
          </svg>
        </div>
        <div class="card-bottom">
          <span class="card-index">REEL ${indexLabel}</span>
          <h3 class="card-title">${escapeHtml(video.title || video.id)}</h3>
          ${video.client ? `<p class="card-client">${escapeHtml(video.client)}</p>` : ""}
        </div>
        <div class="card-progress" aria-hidden="true">
          <div class="card-progress-fill"></div>
        </div>
      `;

      // Update subtle bottom progress bar while playing
      const vid = card.querySelector(".card-video");
      const fillBar = card.querySelector(".card-progress-fill");
      if (vid && fillBar) {
        vid.addEventListener("timeupdate", () => {
          if (vid.duration > 0) {
            fillBar.style.width = `${(vid.currentTime / vid.duration) * 100}%`;
          }
        });
      }

      // Click / Enter opens full-viewport Gaussian cinema reel player
      card.addEventListener("click", () => openReel(idx));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openReel(idx);
        }
      });

      // When Autoplay Wall is toggled OFF, desktop hover still plays the hovered card smoothly
      if (canHover) {
        card.addEventListener("pointerenter", () => {
          if (state.autoplayWall || state.reelOpen) return;
          clearTimeout(state.hoverTimer);
          state.hoverTimer = setTimeout(() => {
            if (state.activeHoverCard && state.activeHoverCard !== card) {
              pauseCardVideo(state.activeHoverCard, true);
            }
            state.activeHoverCard = card;
            playCardVideo(card);
          }, 90);
        });
        card.addEventListener("pointerleave", () => {
          if (state.autoplayWall) return;
          clearTimeout(state.hoverTimer);
          if (state.activeHoverCard === card) {
            pauseCardVideo(card, true);
            state.activeHoverCard = null;
          }
        });
      }

      frag.appendChild(card);
    });

    dom.videoGrid.appendChild(frag);
    setupGridObserver();
  }

  // ========================================================================
  // Fullscreen 9:16 Vertical Swipeable Reel Player + Synced Gaussian Blur
  // ========================================================================

  function syncBlurVideoState() {
    const vid = dom.reelVideo;
    const blur = dom.reelBlurVideo;
    if (!blur) return;
    blur.playbackRate = vid.playbackRate;
    if (Math.abs((blur.currentTime || 0) - (vid.currentTime || 0)) > 0.5) {
      try {
        blur.currentTime = vid.currentTime;
      } catch {
        // ignore seek before metadata
      }
    }
    if (vid.paused) {
      blur.pause();
    } else {
      blur.play().catch(() => {});
    }
  }

  function openReel(index, opts) {
    const options = opts || {};
    if (!state.filteredVideos.length) return;
    pauseAllGridVideos(false);

    state.reelIndex = Math.max(0, Math.min(index, state.filteredVideos.length - 1));
    state.reelOpen = true;
    state.cleanMode = false;
    dom.reelOverlay.classList.remove("is-clean");
    dom.reelCleanBtn.classList.remove("is-active");
    dom.reelOverlay.classList.add("is-open");
    dom.reelOverlay.setAttribute("aria-hidden", "false");
    updateBodyScrollLock();

    loadReelVideo(state.reelIndex, { fromDeepLink: Boolean(options.fromDeepLink) });

    if (!canHover && !state.shownSwipeHint && state.filteredVideos.length > 1) {
      state.shownSwipeHint = true;
      dom.swipeHint.hidden = false;
      setTimeout(() => {
        dom.swipeHint.hidden = true;
      }, 3100);
    }
  }

  function closeReel() {
    if (!state.reelOpen) return;
    state.reelOpen = false;
    dom.reelOverlay.classList.remove("is-open");
    dom.reelOverlay.setAttribute("aria-hidden", "true");
    updateBodyScrollLock();

    dom.reelVideo.pause();
    dom.reelVideo.removeAttribute("src");
    dom.reelVideo.load();

    if (dom.reelBlurVideo) {
      dom.reelBlurVideo.classList.remove("is-ready");
      dom.reelBlurVideo.pause();
      dom.reelBlurVideo.removeAttribute("src");
      dom.reelBlurVideo.load();
    }

    dom.unmuteNudge.hidden = true;
    dom.reelTapIndicator.classList.remove("is-paused", "is-visible");

    if (location.hash.startsWith("#v=")) {
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch {
        location.hash = "";
      }
    }

    // Resume live gallery wall smoothly
    if (state.autoplayWall) {
      resumeVisibleGridVideos();
    }
  }

  function loadReelVideo(index, opts) {
    const options = opts || {};
    const video = state.filteredVideos[index];
    if (!video) return;

    const total = state.filteredVideos.length;
    dom.reelCounter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    dom.reelAmbient.style.setProperty("--reel-accent", video.accent || "#25F4EE");

    // Update Floating Sidebar & Mobile HUD metadata
    dom.sideCategory.textContent = video.category || "作品";
    dom.sideYear.textContent = video.year || "";
    dom.sideTitle.textContent = video.title || video.id;
    dom.sideClient.textContent = video.client || "";
    dom.sideClient.hidden = !video.client;
    dom.sideDesc.textContent = video.description || "";
    dom.sideDesc.hidden = !video.description;
    dom.sideRatio.textContent = video.ratio || "9:16";
    dom.sideRes.textContent = video.resolution || "1080×1920";
    dom.sideDuration.textContent = video.duration || "--:--";

    dom.sideTags.innerHTML = "";
    (video.tags || []).forEach((tag) => {
      const span = document.createElement("span");
      span.className = "tag-chip";
      span.textContent = "#" + tag;
      dom.sideTags.appendChild(span);
    });

    dom.mobileCategory.textContent = video.category || "9:16 作品";
    dom.mobileTitle.textContent = video.title || video.id;
    dom.mobileDesc.textContent = video.description || "";

    renderNavDots(index, total);

    try {
      history.replaceState(null, "", "#v=" + encodeURIComponent(video.id));
    } catch {
      // ignore on file://
    }

    // Reset progress UI
    dom.scrubberFill.style.width = "0%";
    dom.scrubberThumb.style.left = "0%";
    dom.scrubberBuffered.style.width = "0%";
    dom.ctrlTimecode.textContent = `00:00 / ${video.duration || "00:00"}`;
    dom.reelSpinner.hidden = false;
    dom.unmuteNudge.hidden = true;
    dom.reelTapIndicator.classList.remove("is-paused");

    const mediaSrc = resolveMediaUrl(video.src);
    const posterSrc = video.poster ? resolveMediaUrl(video.poster) : "";

    // Bind main video
    const vid = dom.reelVideo;
    vid.poster = posterSrc;
    vid.src = mediaSrc;
    vid.playbackRate = SPEEDS[state.speedIdx];
    vid.muted = options.fromDeepLink ? true : state.muted;
    syncControlIcons();

    // Bind synced real-time Gaussian-blurred background mirror video
    if (dom.reelBlurVideo) {
      const blur = dom.reelBlurVideo;
      blur.classList.remove("is-ready");
      blur.poster = posterSrc;
      blur.src = mediaSrc;
      blur.muted = true;
      blur.playbackRate = SPEEDS[state.speedIdx];
      const markBlurReady = () => blur.classList.add("is-ready");
      blur.addEventListener("loadeddata", markBlurReady, { once: true });
      blur.play().catch(() => {});
    }

    const playPromise = vid.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          if (options.fromDeepLink && vid.muted) {
            dom.unmuteNudge.hidden = false;
          }
        })
        .catch(() => {
          vid.muted = true;
          syncControlIcons();
          dom.unmuteNudge.hidden = false;
          vid.play().catch(() => {});
        });
    }

    preloadNextVideo(index);
  }

  let preloaderVideo = null;
  function preloadNextVideo(currentIdx) {
    if (state.filteredVideos.length < 2) return;
    const nextIdx = (currentIdx + 1) % state.filteredVideos.length;
    const nextVideo = state.filteredVideos[nextIdx];
    if (!nextVideo) return;
    if (!preloaderVideo) {
      preloaderVideo = document.createElement("video");
      preloaderVideo.preload = "metadata";
      preloaderVideo.muted = true;
    }
    preloaderVideo.src = resolveMediaUrl(nextVideo.src);
  }

  function renderNavDots(activeIdx, total) {
    dom.reelDots.innerHTML = "";
    const maxDots = 9;
    const count = Math.min(total, maxDots);
    const mappedActive =
      total <= maxDots ? activeIdx : Math.round((activeIdx / (total - 1)) * (maxDots - 1));
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "nav-dot" + (i === mappedActive ? " is-active" : "");
      dom.reelDots.appendChild(dot);
    }
  }

  function stepReel(delta) {
    if (!state.reelOpen || state.switching || state.filteredVideos.length <= 1) return;
    state.switching = true;

    const outClass = delta > 0 ? "anim-up-out" : "anim-down-out";
    dom.reelFrame.classList.add(outClass);

    setTimeout(() => {
      const len = state.filteredVideos.length;
      state.reelIndex = (state.reelIndex + delta + len) % len;
      loadReelVideo(state.reelIndex);

      dom.reelFrame.classList.remove(outClass);
      dom.reelFrame.style.transform = delta > 0 ? "translateY(32px) scale(0.97)" : "translateY(-32px) scale(0.97)";
      dom.reelFrame.style.opacity = "0";
      void dom.reelFrame.offsetHeight;
      dom.reelFrame.style.transform = "";
      dom.reelFrame.style.opacity = "";

      setTimeout(() => {
        state.switching = false;
      }, 250);
    }, 170);
  }

  // ========================================================================
  // Player Controls & Media Events
  // ========================================================================

  function syncControlIcons() {
    const vid = dom.reelVideo;
    const isPlaying = !vid.paused && !vid.ended;
    dom.ctrlPlayBtn.innerHTML = isPlaying ? ICONS.pause : ICONS.play;
    dom.ctrlMuteBtn.innerHTML = vid.muted ? ICONS.volumeOff : ICONS.volumeOn;
    dom.mobileMuteIcon.innerHTML = vid.muted ? ICONS.volumeOff : ICONS.volumeOn;
    dom.mobileMuteText.textContent = vid.muted ? "静音" : "有声";

    const rate = SPEEDS[state.speedIdx];
    dom.ctrlSpeedBtn.textContent = rate.toFixed(rate % 1 === 0 ? 1 : 2).replace(/\.00$/, ".0") + "x";
    dom.mobileSpeedText.textContent = rate + "x";
  }

  let tapFadeTimer = null;
  function flashTapIcon(paused) {
    dom.reelTapIcon.innerHTML = paused ? ICONS.playLg : ICONS.pauseLg;
    dom.reelTapIndicator.classList.toggle("is-paused", paused);
    dom.reelTapIndicator.classList.add("is-visible");
    clearTimeout(tapFadeTimer);
    if (!paused) {
      tapFadeTimer = setTimeout(() => {
        dom.reelTapIndicator.classList.remove("is-visible");
      }, 420);
    }
  }

  function togglePlay() {
    const vid = dom.reelVideo;
    if (vid.paused) {
      vid.play().catch(() => {});
      flashTapIcon(false);
    } else {
      vid.pause();
      flashTapIcon(true);
    }
    syncControlIcons();
    syncBlurVideoState();
  }

  function toggleMute() {
    const vid = dom.reelVideo;
    vid.muted = !vid.muted;
    state.muted = vid.muted;
    saveBool("reel_muted", state.muted);
    if (!vid.muted) dom.unmuteNudge.hidden = true;
    syncControlIcons();
  }

  function cycleSpeed() {
    state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
    dom.reelVideo.playbackRate = SPEEDS[state.speedIdx];
    if (dom.reelBlurVideo) dom.reelBlurVideo.playbackRate = SPEEDS[state.speedIdx];
    syncControlIcons();
    showToast(`播放速度 ${SPEEDS[state.speedIdx]}x`);
  }

  function toggleCleanMode() {
    state.cleanMode = !state.cleanMode;
    dom.reelOverlay.classList.toggle("is-clean", state.cleanMode);
    dom.reelCleanBtn.classList.toggle("is-active", state.cleanMode);
  }

  function shareCurrentVideo() {
    const video = state.filteredVideos[state.reelIndex];
    if (!video) return;
    const base = location.origin === "null" ? location.href.split("#")[0] : location.origin + location.pathname;
    const url = base + "#v=" + encodeURIComponent(video.id);
    copyText(url, "已复制该视频专属链接");
  }

  function bindVideoEvents() {
    const vid = dom.reelVideo;

    vid.addEventListener("waiting", () => {
      dom.reelSpinner.hidden = false;
    });

    vid.addEventListener("playing", () => {
      dom.reelSpinner.hidden = true;
      dom.reelTapIndicator.classList.remove("is-paused");
      syncControlIcons();
      syncBlurVideoState();
    });

    vid.addEventListener("canplay", () => {
      dom.reelSpinner.hidden = true;
    });

    vid.addEventListener("pause", () => {
      syncControlIcons();
      if (dom.reelBlurVideo) dom.reelBlurVideo.pause();
    });

    vid.addEventListener("play", () => {
      syncControlIcons();
      syncBlurVideoState();
    });

    vid.addEventListener("seeked", () => {
      if (dom.reelBlurVideo) {
        try {
          dom.reelBlurVideo.currentTime = vid.currentTime;
        } catch {
          // ignore
        }
      }
    });

    vid.addEventListener("loadedmetadata", () => {
      if (vid.videoWidth && vid.videoHeight) {
        dom.sideRes.textContent = `${vid.videoWidth}×${vid.videoHeight}`;
      }
      if (Number.isFinite(vid.duration) && vid.duration > 0) {
        dom.sideDuration.textContent = formatTime(vid.duration);
        dom.ctrlTimecode.textContent = `${formatTime(vid.currentTime)} / ${formatTime(vid.duration)}`;
      }
    });

    vid.addEventListener("timeupdate", () => {
      if (state.scrubbing || !vid.duration) return;
      const pct = (vid.currentTime / vid.duration) * 100;
      dom.scrubberFill.style.width = pct + "%";
      dom.scrubberThumb.style.left = pct + "%";
      dom.reelScrubber.setAttribute("aria-valuenow", String(Math.round(pct)));
      dom.ctrlTimecode.textContent = `${formatTime(vid.currentTime)} / ${formatTime(vid.duration)}`;

      // Gentle drift sync for Gaussian backdrop video
      if (dom.reelBlurVideo && !vid.paused && Math.abs((dom.reelBlurVideo.currentTime || 0) - vid.currentTime) > 0.7) {
        try {
          dom.reelBlurVideo.currentTime = vid.currentTime;
        } catch {
          // ignore
        }
      }
    });

    vid.addEventListener("progress", () => {
      if (!vid.duration || !vid.buffered.length) return;
      const end = vid.buffered.end(vid.buffered.length - 1);
      dom.scrubberBuffered.style.width = Math.min(100, (end / vid.duration) * 100) + "%";
    });
  }

  function bindScrubber() {
    const scrub = dom.reelScrubber;

    const seekByClientX = (clientX) => {
      const rect = scrub.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const pct = ratio * 100;
      dom.scrubberFill.style.width = pct + "%";
      dom.scrubberThumb.style.left = pct + "%";
      if (dom.reelVideo.duration) {
        const targetTime = ratio * dom.reelVideo.duration;
        dom.reelVideo.currentTime = targetTime;
        if (dom.reelBlurVideo) {
          try {
            dom.reelBlurVideo.currentTime = targetTime;
          } catch {
            // ignore
          }
        }
        dom.ctrlTimecode.textContent = `${formatTime(targetTime)} / ${formatTime(dom.reelVideo.duration)}`;
      }
    };

    scrub.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      state.scrubbing = true;
      scrub.classList.add("is-scrubbing");
      scrub.setPointerCapture(e.pointerId);
      seekByClientX(e.clientX);
    });

    scrub.addEventListener("pointermove", (e) => {
      if (!state.scrubbing) return;
      e.stopPropagation();
      seekByClientX(e.clientX);
    });

    const endScrub = (e) => {
      if (!state.scrubbing) return;
      e.stopPropagation();
      state.scrubbing = false;
      scrub.classList.remove("is-scrubbing");
    };
    scrub.addEventListener("pointerup", endScrub);
    scrub.addEventListener("pointercancel", endScrub);
  }

  function bindFrameGestures() {
    const frame = dom.reelFrame;
    let startY = 0;
    let startX = 0;
    let startTime = 0;
    let deltaY = 0;
    let isSwiping = false;
    let activePointerId = null;

    frame.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, .reel-hud, .mobile-actions, .scrubber")) return;
      activePointerId = e.pointerId;
      startY = e.clientY;
      startX = e.clientX;
      startTime = Date.now();
      deltaY = 0;
      isSwiping = false;
    });

    frame.addEventListener("pointermove", (e) => {
      if (e.pointerId !== activePointerId) return;
      const dy = e.clientY - startY;
      const dx = e.clientX - startX;

      if (!isSwiping && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        isSwiping = true;
        frame.classList.add("is-dragging");
      }

      if (isSwiping) {
        deltaY = dy;
        const damped = dy * 0.45;
        frame.style.transform = `translateY(${damped}px)`;
      }
    });

    const finishGesture = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      frame.classList.remove("is-dragging");

      if (isSwiping) {
        frame.style.transform = "";
        const elapsed = Math.max(1, Date.now() - startTime);
        const velocity = Math.abs(deltaY) / elapsed;
        if (Math.abs(deltaY) > 65 || (Math.abs(deltaY) > 28 && velocity > 0.35)) {
          stepReel(deltaY < 0 ? 1 : -1);
        }
        isSwiping = false;
        return;
      }

      if (Math.abs(e.clientY - startY) < 10 && Math.abs(e.clientX - startX) < 10) {
        togglePlay();
      }
    };

    frame.addEventListener("pointerup", finishGesture);
    frame.addEventListener("pointercancel", finishGesture);

    dom.reelOverlay.addEventListener(
      "wheel",
      (e) => {
        if (!state.reelOpen) return;
        if (e.target.closest(".reel-sidebar")) return;
        e.preventDefault();
        const now = Date.now();
        if (now - state.wheelCooldown < 560) return;
        if (Math.abs(e.deltaY) < 24) return;
        state.wheelCooldown = now;
        stepReel(e.deltaY > 0 ? 1 : -1);
      },
      { passive: false }
    );
  }

  // ========================================================================
  // Contact Modal & Global Bindings
  // ========================================================================

  function openContact() {
    dom.contactModal.classList.add("is-open");
    dom.contactModal.setAttribute("aria-hidden", "false");
    updateBodyScrollLock();
  }

  function closeContact() {
    dom.contactModal.classList.remove("is-open");
    dom.contactModal.setAttribute("aria-hidden", "true");
    updateBodyScrollLock();
  }

  function bindEvents() {
    dom.openFeedBtn.addEventListener("click", () => openReel(0));
    dom.resetFilterBtn.addEventListener("click", () => selectCategory("全部"));

    // Autoplay Wall toggle
    dom.autoplayToggleBtn.addEventListener("click", () => {
      state.autoplayWall = !state.autoplayWall;
      saveBool("reel_autoplay_wall", state.autoplayWall);
      syncAutoplayToggleUi();
      if (state.autoplayWall) {
        resumeVisibleGridVideos();
        showToast("已开启全部自动播放");
      } else {
        pauseAllGridVideos(true);
        showToast("已暂停画廊自动播放（悬停仍可预览）");
      }
    });

    // Column density buttons
    dom.densityBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const cols = btn.dataset.cols;
        dom.videoGrid.dataset.cols = cols;
        dom.densityBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });

    // Welcome Overlay & Editor
    dom.welcomeEnterBtn.addEventListener("click", closeWelcomeOverlay);
    dom.welcomeCloseBtn.addEventListener("click", closeWelcomeOverlay);
    dom.welcomeOverlay.addEventListener("click", (e) => {
      if (e.target === dom.welcomeOverlay) closeWelcomeOverlay();
    });

    dom.openWelcomeEditorBtn.addEventListener("click", openWelcomeEditor);
    dom.closeWelcomeEditorBtn.addEventListener("click", closeWelcomeEditor);
    dom.welcomeEditorModal.addEventListener("click", (e) => {
      if (e.target === dom.welcomeEditorModal) closeWelcomeEditor();
    });

    dom.saveAndPreviewWelcomeBtn.addEventListener("click", () => {
      const next = readWelcomeForm();
      state.welcomeConfig = next;
      try {
        localStorage.setItem(WELCOME_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      closeWelcomeEditor();
      openWelcomeOverlay();
      showToast("欢迎语已保存");
    });

    dom.copyWelcomeLinkBtn.addEventListener("click", () => {
      const next = readWelcomeForm();
      state.welcomeConfig = next;
      try {
        localStorage.setItem(WELCOME_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      const base = location.origin === "null" ? location.href.split("?")[0].split("#")[0] : location.origin + location.pathname;
      const params = new URLSearchParams();
      params.set("wt", next.title);
      params.set("wm", next.message);
      if (next.buttonText && next.buttonText !== "进入作品集") {
        params.set("wb", next.buttonText);
      }
      const shareUrl = `${base}?${params.toString()}`;
      copyText(shareUrl, "已复制专属欢迎链接，发给对方即可看到定制问候");
    });

    dom.resetWelcomeBtn.addEventListener("click", () => {
      try {
        localStorage.removeItem(WELCOME_STORAGE_KEY);
      } catch {
        // ignore
      }
      state.welcomeConfig = getDefaultWelcome();
      dom.welcomeEnabledInput.checked = Boolean(state.welcomeConfig.enabled);
      dom.welcomeTitleInput.value = state.welcomeConfig.title;
      dom.welcomeMsgInput.value = state.welcomeConfig.message;
      dom.welcomeBtnInput.value = state.welcomeConfig.buttonText;
      applyWelcomeToOverlay();
      showToast("已恢复默认欢迎语");
    });

    // Reel controls
    dom.reelCloseBtn.addEventListener("click", closeReel);
    dom.reelPrevBtn.addEventListener("click", () => stepReel(-1));
    dom.reelNextBtn.addEventListener("click", () => stepReel(1));
    dom.reelCleanBtn.addEventListener("click", toggleCleanMode);
    dom.reelShareBtn.addEventListener("click", shareCurrentVideo);
    dom.mobileShareBtn.addEventListener("click", shareCurrentVideo);
    dom.ctrlPlayBtn.addEventListener("click", togglePlay);
    dom.ctrlMuteBtn.addEventListener("click", toggleMute);
    dom.mobileMuteBtn.addEventListener("click", toggleMute);
    dom.ctrlSpeedBtn.addEventListener("click", cycleSpeed);
    dom.mobileSpeedBtn.addEventListener("click", cycleSpeed);

    dom.unmuteNudge.addEventListener("click", () => {
      dom.reelVideo.muted = false;
      state.muted = false;
      saveBool("reel_muted", false);
      dom.unmuteNudge.hidden = true;
      syncControlIcons();
    });

    dom.ctrlFullscreenBtn.addEventListener("click", () => {
      const el = dom.reelOverlay;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (dom.reelVideo.webkitEnterFullscreen) {
        dom.reelVideo.webkitEnterFullscreen();
      }
    });

    dom.reelOverlay.addEventListener("click", (e) => {
      if (e.target === dom.reelOverlay || e.target === dom.reelStage) {
        closeReel();
      }
    });

    // Contact Modal
    dom.openContactBtn.addEventListener("click", openContact);
    dom.closeContactBtn.addEventListener("click", closeContact);
    dom.contactModal.addEventListener("click", (e) => {
      if (e.target === dom.contactModal) closeContact();
    });

    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const contact = profile.contact || {};
        const key = btn.dataset.copyTarget;
        if (key === "wechat" && contact.wechat) {
          copyText(contact.wechat, "已复制电话 / 微信号");
        } else if (key === "email" && contact.email) {
          copyText(contact.email, "已复制 QQ 邮箱");
        }
      });
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (dom.welcomeEditorModal.classList.contains("is-open")) {
        if (e.key === "Escape") closeWelcomeEditor();
        return;
      }
      if (dom.welcomeOverlay.classList.contains("is-open")) {
        if (e.key === "Escape" || e.key === "Enter") closeWelcomeOverlay();
        return;
      }
      if (dom.contactModal.classList.contains("is-open")) {
        if (e.key === "Escape") closeContact();
        return;
      }
      if (!state.reelOpen) return;

      if (e.key === "Escape") {
        closeReel();
      } else if (e.key === "ArrowDown" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        stepReel(1);
      } else if (e.key === "ArrowUp" || e.key === "k" || e.key === "K") {
        e.preventDefault();
        stepReel(-1);
      } else if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "m" || e.key === "M") {
        toggleMute();
      } else if (e.key === "h" || e.key === "H") {
        toggleCleanMode();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        dom.reelVideo.currentTime = Math.min(dom.reelVideo.duration || 0, dom.reelVideo.currentTime + 5);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        dom.reelVideo.currentTime = Math.max(0, dom.reelVideo.currentTime - 5);
      }
    });

    bindVideoEvents();
    bindScrubber();
    bindFrameGestures();
  }

  function checkInitialHash() {
    if (!location.hash.startsWith("#v=")) return;
    const targetId = decodeURIComponent(location.hash.slice(3));
    const idx = state.filteredVideos.findIndex((v) => v.id === targetId);
    if (idx !== -1) {
      openReel(idx, { fromDeepLink: true });
    }
  }

  // Init
  hydrateProfile();
  syncAutoplayToggleUi();
  loadWelcomeConfig();
  renderCategories();
  renderGallery();
  bindEvents();
  checkInitialHash();
  maybeShowInitialWelcome();
})();
