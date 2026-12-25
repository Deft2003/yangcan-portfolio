(function () {
  "use strict";

  const data = window.PORTFOLIO_DATA || { profile: {}, videos: [] };
  const profile = data.profile || {};
  const allVideos = Array.isArray(data.videos) ? data.videos : [];

  const SPEEDS = [1, 1.25, 1.5, 0.75];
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
    reelOpen: false,
    reelIndex: 0,
    muted: loadBool("reel_muted", false),
    speedIdx: 0,
    cleanMode: false,
    switching: false,
    scrubbing: false,
    activePreviewCard: null,
    previewTimer: null,
    previewRaf: null,
    wheelCooldown: 0,
    shownSwipeHint: false,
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
    densityBtns: document.querySelectorAll(".density-btn"),

    // Reel Viewer
    reelOverlay: document.getElementById("reelOverlay"),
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
      // ignore storage errors on restricted file:// origins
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
    }, 2200);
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
  // Categories & Gallery Grid
  // ========================================================================

  function renderCategories() {
    const counts = new Map();
    counts.set("全部", allVideos.length);
    const distinctCats = new Set();
    allVideos.forEach((v) => {
      const cat = v.category || "未分类";
      distinctCats.add(cat);
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });

    // If all videos share a single category, only show "全部" to avoid redundant duplicate tab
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
    stopHoverPreview();
    state.activeCategory = cat;
    state.filteredVideos =
      cat === "全部"
        ? allVideos.slice()
        : allVideos.filter((v) => (v.category || "未分类") === cat);
    renderCategories();
    renderGallery();
  }

  function renderGallery() {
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
      card.setAttribute("aria-label", `播放视频：${video.title || video.id}`);

      const posterUrl = video.poster ? resolveMediaUrl(video.poster) : "";
      const videoUrl = resolveMediaUrl(video.src);
      const indexLabel = String(idx + 1).padStart(2, "0");

      const mediaHtml = posterUrl
        ? `<img class="card-poster" src="${escapeHtml(posterUrl)}" alt="${escapeHtml(video.title)}" loading="lazy" decoding="async" />`
        : `<video class="card-poster card-fallback-video" src="${escapeHtml(videoUrl)}#t=0.1" muted playsinline preload="metadata"></video>`;

      card.innerHTML = `
        <div class="card-media">${mediaHtml}</div>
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

      // Click / Enter opens immersive vertical reel player
      card.addEventListener("click", () => openReel(idx));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openReel(idx);
        }
      });

      // Desktop hover muted auto-preview (with 110ms intent delay)
      if (canHover) {
        card.addEventListener("pointerenter", () => scheduleHoverPreview(card, video));
        card.addEventListener("pointerleave", () => {
          clearTimeout(state.previewTimer);
          if (state.activePreviewCard === card) {
            stopHoverPreview();
          }
        });
      }

      frag.appendChild(card);
    });

    dom.videoGrid.appendChild(frag);
  }

  // ========================================================================
  // Desktop Card Hover Auto-Preview Engine (Zero Black-Flash, Single Active)
  // ========================================================================

  function scheduleHoverPreview(card, video) {
    if (state.reelOpen) return;
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(() => {
      startHoverPreview(card, video);
    }, 110);
  }

  function startHoverPreview(card, video) {
    if (state.reelOpen) return;
    if (state.activePreviewCard && state.activePreviewCard !== card) {
      stopHoverPreview();
    }
    state.activePreviewCard = card;

    const mediaBox = card.querySelector(".card-media");
    const fillBar = card.querySelector(".card-progress-fill");
    if (!mediaBox) return;

    const vid = document.createElement("video");
    vid.className = "card-video";
    vid.src = resolveMediaUrl(video.src);
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.preload = "auto";
    mediaBox.appendChild(vid);

    const onPlaying = () => {
      if (state.activePreviewCard !== card) return;
      card.classList.add("is-previewing");
      const tick = () => {
        if (state.activePreviewCard !== card) return;
        if (vid.duration > 0) {
          fillBar.style.width = `${(vid.currentTime / vid.duration) * 100}%`;
        }
        state.previewRaf = requestAnimationFrame(tick);
      };
      state.previewRaf = requestAnimationFrame(tick);
    };

    vid.addEventListener("playing", onPlaying, { once: true });
    vid.play().catch(() => {
      // Autoplay blocked or file missing — silently keep poster visible
    });
  }

  function stopHoverPreview() {
    clearTimeout(state.previewTimer);
    if (state.previewRaf) {
      cancelAnimationFrame(state.previewRaf);
      state.previewRaf = null;
    }
    const card = state.activePreviewCard;
    if (!card) return;

    card.classList.remove("is-previewing");
    const vid = card.querySelector(".card-video");
    if (vid) {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
      vid.remove();
    }
    const fillBar = card.querySelector(".card-progress-fill");
    if (fillBar) fillBar.style.width = "0%";
    state.activePreviewCard = null;
  }

  // ========================================================================
  // Immersive 9:16 Vertical Swipeable Reel Player
  // ========================================================================

  function openReel(index, opts) {
    const options = opts || {};
    if (!state.filteredVideos.length) return;
    stopHoverPreview();

    state.reelIndex = Math.max(0, Math.min(index, state.filteredVideos.length - 1));
    state.reelOpen = true;
    state.cleanMode = false;
    dom.reelOverlay.classList.remove("is-clean");
    dom.reelCleanBtn.classList.remove("is-active");
    dom.reelOverlay.classList.add("is-open");
    dom.reelOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");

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
    document.body.classList.remove("no-scroll");

    dom.reelVideo.pause();
    dom.reelVideo.removeAttribute("src");
    dom.reelVideo.load();
    dom.unmuteNudge.hidden = true;
    dom.reelTapIndicator.classList.remove("is-paused", "is-visible");

    // Clear #v=... hash cleanly (safe on both http:// and file://)
    if (location.hash.startsWith("#v=")) {
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch {
        location.hash = "";
      }
    }
  }

  function loadReelVideo(index, opts) {
    const options = opts || {};
    const video = state.filteredVideos[index];
    if (!video) return;

    const total = state.filteredVideos.length;
    dom.reelCounter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    dom.reelAmbient.style.setProperty("--reel-accent", video.accent || "#E8C58E");

    // Update Sidebar & Mobile HUD metadata
    dom.sideCategory.textContent = video.category || "作品";
    dom.sideYear.textContent = video.year || "";
    dom.sideTitle.textContent = video.title || video.id;
    dom.sideClient.textContent = video.client || "";
    dom.sideClient.hidden = !video.client;
    dom.sideDesc.textContent = video.description || "";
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

    // Update URL hash for deep-linking (safe on both http:// and file://)
    try {
      history.replaceState(null, "", "#v=" + encodeURIComponent(video.id));
    } catch {
      // ignore SecurityError on restricted file:// origins
    }

    // Reset progress UI
    dom.scrubberFill.style.width = "0%";
    dom.scrubberThumb.style.left = "0%";
    dom.scrubberBuffered.style.width = "0%";
    dom.ctrlTimecode.textContent = `00:00 / ${video.duration || "00:00"}`;
    dom.reelSpinner.hidden = false;
    dom.unmuteNudge.hidden = true;
    dom.reelTapIndicator.classList.remove("is-paused");

    // Bind video source
    const vid = dom.reelVideo;
    vid.poster = video.poster ? resolveMediaUrl(video.poster) : "";
    vid.src = resolveMediaUrl(video.src);
    vid.playbackRate = SPEEDS[state.speedIdx];
    vid.muted = options.fromDeepLink ? true : state.muted;
    syncControlIcons();

    const playPromise = vid.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          if (options.fromDeepLink && vid.muted) {
            dom.unmuteNudge.hidden = false;
          }
        })
        .catch(() => {
          // Browser blocked autoplay with sound -> fallback to muted + show nudge
          vid.muted = true;
          syncControlIcons();
          dom.unmuteNudge.hidden = false;
          vid.play().catch(() => {});
        });
    }

    // Hint preload for the next video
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
    const maxDots = 8;
    const count = Math.min(total, maxDots);
    const mappedActive = total <= maxDots ? activeIdx : Math.round((activeIdx / (total - 1)) * (maxDots - 1));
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
      dom.reelFrame.style.transform = delta > 0 ? "translateY(28px)" : "translateY(-28px)";
      dom.reelFrame.style.opacity = "0";
      // Force reflow for smooth enter transition
      void dom.reelFrame.offsetHeight;
      dom.reelFrame.style.transform = "";
      dom.reelFrame.style.opacity = "";

      setTimeout(() => {
        state.switching = false;
      }, 240);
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
    const url = location.href.split("#")[0] + "#v=" + encodeURIComponent(video.id);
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
    });

    vid.addEventListener("canplay", () => {
      dom.reelSpinner.hidden = true;
    });

    vid.addEventListener("pause", syncControlIcons);
    vid.addEventListener("play", syncControlIcons);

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
    });

    vid.addEventListener("progress", () => {
      if (!vid.duration || !vid.buffered.length) return;
      const end = vid.buffered.end(vid.buffered.length - 1);
      dom.scrubberBuffered.style.width = Math.min(100, (end / vid.duration) * 100) + "%";
    });
  }

  // Interactive Scrubber (Mouse + Touch)
  function bindScrubber() {
    const scrub = dom.reelScrubber;

    const seekByClientX = (clientX) => {
      const rect = scrub.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const pct = ratio * 100;
      dom.scrubberFill.style.width = pct + "%";
      dom.scrubberThumb.style.left = pct + "%";
      if (dom.reelVideo.duration) {
        dom.reelVideo.currentTime = ratio * dom.reelVideo.duration;
        dom.ctrlTimecode.textContent = `${formatTime(dom.reelVideo.currentTime)} / ${formatTime(dom.reelVideo.duration)}`;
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

  // Vertical Touch Swipe & Tap-to-Pause on Reel Frame
  function bindFrameGestures() {
    const frame = dom.reelFrame;
    let startY = 0;
    let startX = 0;
    let startTime = 0;
    let deltaY = 0;
    let isSwiping = false;
    let activePointerId = null;

    frame.addEventListener("pointerdown", (e) => {
      // Ignore clicks on buttons, HUD controls, scrubber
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

      // Simple tap -> toggle play/pause (or exit clean mode if active? Keep tap = play/pause)
      if (Math.abs(e.clientY - startY) < 10 && Math.abs(e.clientX - startX) < 10) {
        togglePlay();
      }
    };

    frame.addEventListener("pointerup", finishGesture);
    frame.addEventListener("pointercancel", finishGesture);

    // Desktop Mouse Wheel vertical switching
    dom.reelOverlay.addEventListener(
      "wheel",
      (e) => {
        if (!state.reelOpen) return;
        // Let sidebar scroll normally if pointer is inside sidebar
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
    document.body.classList.add("no-scroll");
  }

  function closeContact() {
    dom.contactModal.classList.remove("is-open");
    dom.contactModal.setAttribute("aria-hidden", "true");
    if (!state.reelOpen) {
      document.body.classList.remove("no-scroll");
    }
  }

  function bindEvents() {
    dom.openFeedBtn.addEventListener("click", () => openReel(0));
    dom.resetFilterBtn.addEventListener("click", () => selectCategory("全部"));

    // Column density buttons
    dom.densityBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const cols = btn.dataset.cols;
        dom.videoGrid.dataset.cols = cols;
        dom.densityBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      });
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
      const el = dom.reelFrame;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (dom.reelVideo.webkitEnterFullscreen) {
        dom.reelVideo.webkitEnterFullscreen();
      }
    });

    // Click backdrop outside reel frame & sidebar closes viewer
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

  // Deep-link support: opening index.html#v=02-ai-visual jumps straight to that video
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
  renderCategories();
  renderGallery();
  bindEvents();
  checkInitialHash();
})();
