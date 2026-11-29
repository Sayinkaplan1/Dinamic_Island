// Dynamic Island Renderer Logic with Full Customization & Animation Engine

// Window dimension constants (includes shadow/glow safe padding matching main.js)
const COMPACT_WIDTH = 260;
const COMPACT_HEIGHT = 48;
const EXPANDED_WIDTH = 512;
const EXPANDED_HEIGHT = 280;

// State
let isExpanded = false;
let isPinned = false;
let isSettingsOpen = false;
let isDragging = false;
let isVolumeDragging = false;
let collapseDelayTimeout = null;
let collapseWindowTimeout = null;
let animOverlayTimeout = null;
let localPositionInterval = null;
let idleDebounceTimeout = null;
let isInitialStartup = true;
let activeWidgetMode = 'media';

let currentMedia = {
    hasMedia: false,
    title: 'Ready',
    artist: 'Waiting for media',
    album: '',
    sourceApp: 'Media Player',
    isPlaying: false,
    position: 0,
    duration: 0,
    thumbnail: '',
    volume: 0.5,
    isMuted: false
};

let appSettings = {
    positionPreset: 'top-center',
    customX: null,
    customY: null,
    hoverExpand: true,
    collapseDelay: 60,
    autoHideWhenIdle: false,
    scale: 1.0,
    themeGlow: true,
    // Theme & Background Customization
    themePreset: 'jojo',
    customBgType: 'none',
    customBgUrl: '',
    bgOpacity: 0.85,
    bgBlur: 0,
    customThemes: [],
    activeCustomThemeId: null,
    // Animation Customization
    animationEnabled: true,
    animationPreset: 'bongo-cat',
    customOpenAnimUrl: '',
    customCloseAnimUrl: '',
    showMascotInCompact: false,
    // DynamicWin Features: File Tray, Shortcuts & Weather
    trayFiles: [],
    customShortcuts: [],
    weatherCity: 'London'
};

// DOM Elements
const island = document.getElementById('island');
const compactView = document.getElementById('compact-view');
const expandedView = document.getElementById('expanded-view');
const settingsPanel = document.getElementById('settings-panel');

// Background & Animation Layer Elements
const islandBgLayer = document.getElementById('island-bg-layer');
const islandBgVideo = document.getElementById('island-bg-video');
const islandBgImage = document.getElementById('island-bg-image');
const islandBgOverlay = document.getElementById('island-bg-overlay');
const animOverlay = document.getElementById('anim-overlay');
const animContent = document.getElementById('anim-content');
const compactMascot = document.getElementById('compact-mascot');

// Drop Zone Overlay Element
const dropZoneOverlay = document.getElementById('drop-zone-overlay');

// Compact View Elements
const compactCenter = document.getElementById('compact-center');
const textMarquee = document.getElementById('text-marquee');
const compactAlbumArt = document.getElementById('compact-album-art');
const compactIconFallback = document.getElementById('compact-icon-fallback');
const compactTitle = document.getElementById('compact-title');
const compactArtist = document.getElementById('compact-artist');
const waveform = document.getElementById('waveform');
const compactPausedIcon = document.getElementById('compact-paused-icon');

// Compact Status Badges & Volume HUD
const compactTimerBadge = document.getElementById('compact-timer-badge');
const compactBattery = document.getElementById('compact-battery');
const batteryIcon = document.getElementById('battery-icon');
const batteryPct = document.getElementById('battery-pct');
const dotMic = document.getElementById('dot-mic');
const dotCam = document.getElementById('dot-cam');
const compactVolumeHud = document.getElementById('compact-volume-hud');
const volHudFill = document.getElementById('vol-hud-fill');
const volHudPct = document.getElementById('vol-hud-pct');
const volHudIcon = document.getElementById('vol-hud-icon');

// Multi-Widget Navigation & Panes
const widgetPillBtns = document.querySelectorAll('.widget-pill-btn');
const widgetPanes = document.querySelectorAll('.widget-pane');

// File Tray Elements
const btnTrayAdd = document.getElementById('btn-tray-add');
const btnTrayClear = document.getElementById('btn-tray-clear');
const trayEmptyHint = document.getElementById('tray-empty-hint');
const trayFilesList = document.getElementById('tray-files-list');
const trayCountBadge = document.getElementById('tray-count-badge');

// Timer & Stopwatch Elements
const btnModeCountdown = document.getElementById('btn-mode-countdown');
const btnModeStopwatch = document.getElementById('btn-mode-stopwatch');
const timerCountdownView = document.getElementById('timer-countdown-view');
const timerStopwatchView = document.getElementById('timer-stopwatch-view');
const countdownDisplay = document.getElementById('countdown-display');
const btnTimerToggle = document.getElementById('btn-timer-toggle');
const btnTimerReset = document.getElementById('btn-timer-reset');
const stopwatchDisplay = document.getElementById('stopwatch-display');
const btnSwToggle = document.getElementById('btn-sw-toggle');
const btnSwReset = document.getElementById('btn-sw-reset');
const timerPresetBtns = document.querySelectorAll('.btn-timer-preset');

// Weather Elements
const weatherCityName = document.getElementById('weather-city-name');
const btnWeatherChangeCity = document.getElementById('btn-weather-change-city');
const weatherTempIcon = document.getElementById('weather-temp-icon');
const weatherTempVal = document.getElementById('weather-temp-val');
const weatherDesc = document.getElementById('weather-desc');
const weatherWind = document.getElementById('weather-wind');
const weatherHumidity = document.getElementById('weather-humidity');
const btnWeatherRefresh = document.getElementById('btn-weather-refresh');
const weatherUpdateTime = document.getElementById('weather-update-time');

// Shortcuts Elements
const shortcutsGrid = document.getElementById('shortcuts-grid');
const btnAddCustomShortcut = document.getElementById('btn-add-custom-shortcut');

// Calendar Elements
const btnCalPrev = document.getElementById('btn-cal-prev');
const btnCalNext = document.getElementById('btn-cal-next');
const calMonthYear = document.getElementById('cal-month-year');
const calendarDaysGrid = document.getElementById('calendar-days-grid');
const calTodayStr = document.getElementById('cal-today-str');

// Expanded View Elements
const sourceAppIcon = document.getElementById('source-app-icon');
const sourceAppName = document.getElementById('source-app-name');
const expandedAlbumArt = document.getElementById('expanded-album-art');
const expandedArtFallback = document.getElementById('expanded-art-fallback');
const artworkGlow = document.getElementById('artwork-glow');
const expandedTitle = document.getElementById('expanded-title');
const expandedArtist = document.getElementById('expanded-artist');
const expandedAlbum = document.getElementById('expanded-album');
const expandedTitleRow = document.getElementById('expanded-title-row');
const expandedTitleTrack = document.getElementById('expanded-title-track');
const expandedArtistRow = document.getElementById('expanded-artist-row');
const expandedArtistTrack = document.getElementById('expanded-artist-track');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');
const progressBarTrack = document.getElementById('progress-bar-track');
const progressBarFill = document.getElementById('progress-bar-fill');

// Controls
const btnPrev = document.getElementById('btn-prev');
const btnPlayPause = document.getElementById('btn-play-pause');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const btnNext = document.getElementById('btn-next');
const btnMute = document.getElementById('btn-mute');
const iconVolHigh = document.getElementById('icon-volume-high');
const iconVolMuted = document.getElementById('icon-volume-muted');
const volumeSlider = document.getElementById('volume-slider');
const volumePercent = document.getElementById('volume-percent');
const btnPin = document.getElementById('btn-pin');
const btnSettings = document.getElementById('btn-settings');
const btnCloseSettings = document.getElementById('btn-close-settings');
const btnCollapse = document.getElementById('btn-collapse');
const dragHandle = document.getElementById('drag-handle');
const customThemesContainer = document.getElementById('custom-themes-container');
const customThemesCount = document.getElementById('custom-themes-count');

// Settings Elements - Tabs
const settingsTabBtns = document.querySelectorAll('.settings-tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

// Settings Elements - General
const presetButtons = document.querySelectorAll('.btn-preset');
const btnResetPos = document.getElementById('btn-reset-pos');
const scaleSlider = document.getElementById('scale-slider');
const scaleLabel = document.getElementById('scale-label');
const chkHover = document.getElementById('chk-hover');
const chkAutohide = document.getElementById('chk-autohide');

// Settings Elements - Theme
const themePresetBtns = document.querySelectorAll('.btn-theme-preset');
const btnChooseBgImage = document.getElementById('btn-choose-bg-image');
const btnChooseBgVideo = document.getElementById('btn-choose-bg-video');
const btnClearBg = document.getElementById('btn-clear-bg');
const bgFileName = document.getElementById('bg-file-name');
const bgOpacitySlider = document.getElementById('bg-opacity-slider');
const bgOpacityLabel = document.getElementById('bg-opacity-label');
const bgBlurSlider = document.getElementById('bg-blur-slider');
const bgBlurLabel = document.getElementById('bg-blur-label');
const adaptivePaletteRow = document.getElementById('adaptive-palette-row');
const chipPrimary = document.getElementById('chip-primary');
const chipSecondary = document.getElementById('chip-secondary');
const adaptiveStatus = document.getElementById('adaptive-status');

// Settings Elements - Animation
const chkAnimEnable = document.getElementById('chk-anim-enable');
const chkCompactMascot = document.getElementById('chk-compact-mascot');
const animPresetBtns = document.querySelectorAll('.btn-anim-preset');
const customAnimControls = document.getElementById('custom-anim-controls');
const btnChooseOpenAnim = document.getElementById('btn-choose-open-anim');
const btnChooseCloseAnim = document.getElementById('btn-choose-close-anim');
const btnClearAnim = document.getElementById('btn-clear-anim');
const animFileName = document.getElementById('anim-file-name');
const btnTestAnim = document.getElementById('btn-test-anim');

// Artwork image error handling (fallback cleanly)
compactAlbumArt.onerror = () => {
    compactAlbumArt.classList.add('hidden');
    compactIconFallback.classList.remove('hidden');
};

expandedAlbumArt.onerror = () => {
    expandedAlbumArt.classList.add('hidden');
    expandedArtFallback.classList.remove('hidden');
    if (artworkGlow) artworkGlow.classList.add('hidden');
};

// Format seconds into MM:SS
function formatTime(seconds) {
    if (isNaN(seconds) || seconds <= 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Color palettes for known apps
function getAppTheme(sourceApp) {
    const s = (sourceApp || '').toLowerCase();
    if (s.includes('spotify')) return { color: '#1DB954', name: 'Spotify' };
    if (s.includes('youtube music')) return { color: '#FF0000', name: 'YouTube Music' };
    if (s.includes('youtube')) return { color: '#FF0000', name: 'YouTube' };
    if (s.includes('apple')) return { color: '#FC3C44', name: 'Apple Music' };
    if (s.includes('opera gx')) return { color: '#FA1E4E', name: 'Opera GX' };
    if (s.includes('opera')) return { color: '#FF1B2D', name: 'Opera' };
    if (s.includes('chrome')) return { color: '#0A84FF', name: 'Chrome' };
    if (s.includes('edge')) return { color: '#0078D4', name: 'Edge' };
    return { color: '#0A84FF', name: sourceApp || 'Medya' };
}

// Clear all collapse-related timers
function clearAllCollapseTimers() {
    if (collapseDelayTimeout) {
        clearTimeout(collapseDelayTimeout);
        collapseDelayTimeout = null;
    }
    if (collapseWindowTimeout) {
        clearTimeout(collapseWindowTimeout);
        collapseWindowTimeout = null;
    }
}

// Schedule island collapse with single-flight countdown protection (never restarted/cancelled while outside)
function scheduleCollapse(delay = appSettings.collapseDelay || 60) {
    if (isPinned || isDragging || isVolumeDragging || !isExpanded) return;
    // If a collapse countdown is ALREADY running, do not cancel or restart it!
    if (collapseDelayTimeout) return;

    collapseDelayTimeout = setTimeout(() => {
        collapseDelayTimeout = null;
        if (isPinned || isDragging || isVolumeDragging || !isExpanded) return;
        if (isSettingsOpen) {
            isSettingsOpen = false;
            settingsPanel.classList.add('hidden');
        }
        collapseIsland();
    }, delay);
}


// =========================================================
// MASCOT & ANIMATION TEMPLATES
// =========================================================
function getBongoCatSVG(isCompact = false, isSleeping = false) {
    if (isSleeping) {
        return `<svg class="bongo-cat-svg" viewBox="0 0 54 36" width="${isCompact ? 22 : 44}" height="${isCompact ? 16 : 30}">
            <ellipse cx="27" cy="20" rx="18" ry="12" fill="#FFFFFF" stroke="#333333" stroke-width="1.8"/>
            <polygon points="12,12 18,6 20,14" fill="#FFAAA6"/>
            <polygon points="34,14 36,6 42,12" fill="#FFAAA6"/>
            <path d="M 21 18 Q 24 21 27 18" stroke="#333" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <path d="M 27 18 Q 30 21 33 18" stroke="#333" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <text x="36" y="11" font-size="9" fill="#0A84FF" font-weight="bold">Zzz</text>
        </svg>`;
    }
    return `<svg class="bongo-cat-svg" viewBox="0 0 54 36" width="${isCompact ? 22 : 44}" height="${isCompact ? 16 : 30}">
        <ellipse cx="27" cy="20" rx="18" ry="12" fill="#FFFFFF" stroke="#333333" stroke-width="1.8"/>
        <polygon points="12,12 18,6 20,14" fill="#FFAAA6"/>
        <polygon points="34,14 36,6 42,12" fill="#FFAAA6"/>
        <circle cx="21" cy="17" r="2.2" fill="#111111"/>
        <circle cx="33" cy="17" r="2.2" fill="#111111"/>
        <path d="M 25 21 Q 27 23 29 21" stroke="#FF5E7E" stroke-width="1.6" fill="none"/>
        <rect x="10" y="27" width="34" height="4" rx="2" fill="#3A3A3C"/>
        <ellipse class="paw-left" cx="19" cy="24" rx="4.5" ry="3.2" fill="#FFFFFF" stroke="#333" stroke-width="1.2"/>
        <ellipse class="paw-right" cx="35" cy="24" rx="4.5" ry="3.2" fill="#FFFFFF" stroke="#333" stroke-width="1.2"/>
    </svg>`;
}

function getVinylSVG(isCompact = false) {
    return `<svg class="vinyl-svg" viewBox="0 0 40 40" width="${isCompact ? 20 : 42}" height="${isCompact ? 20 : 42}">
        <circle cx="20" cy="20" r="18" fill="#161618" stroke="#3A3A3C" stroke-width="1.5"/>
        <circle cx="20" cy="20" r="14" fill="none" stroke="#2C2C2E" stroke-width="1" stroke-dasharray="3,2"/>
        <circle cx="20" cy="20" r="10" fill="none" stroke="#2C2C2E" stroke-width="1"/>
        <circle cx="20" cy="20" r="6" fill="#FF375F"/>
        <circle cx="20" cy="20" r="2" fill="#FFFFFF"/>
    </svg>`;
}

function getCyberWaveSVG(isCompact = false) {
    return `<svg class="cyber-ring" viewBox="0 0 40 40" width="${isCompact ? 20 : 42}" height="${isCompact ? 20 : 42}">
        <circle cx="20" cy="20" r="17" fill="none" stroke="#00F5FF" stroke-width="2" stroke-dasharray="6,4"/>
        <circle cx="20" cy="20" r="11" fill="none" stroke="#FF007F" stroke-width="1.5"/>
        <circle cx="20" cy="20" r="4" fill="#00F5FF"/>
    </svg>`;
}

function getPixelSparkleSVG(isCompact = false) {
    return `<svg viewBox="0 0 40 40" width="${isCompact ? 20 : 42}" height="${isCompact ? 20 : 42}">
        <path d="M 20 2 L 23 15 L 36 18 L 23 21 L 20 34 L 17 21 L 4 18 L 17 15 Z" fill="#FFD60A"/>
        <circle cx="30" cy="8" r="2.5" fill="#30D158"/>
        <circle cx="9" cy="30" r="2" fill="#0A84FF"/>
    </svg>`;
}

// Render custom media HTML
function renderCustomMediaHTML(url) {
    if (!url) return '';
    const isVideo = url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogg');
    if (isVideo) {
        return `<video src="${url}" class="custom-anim-media" autoplay loop muted playsinline></video>`;
    }
    return `<img src="${url}" class="custom-anim-media" alt="Anim">`;
}

// Update live mascot in compact view (Disabled)
function updateCompactMascot() {
    if (compactMascot) {
        compactMascot.classList.add('hidden');
        compactMascot.innerHTML = '';
    }
}

// Play Opening or Closing Transition Animation
function triggerTransitionAnimation(action = 'open') {
    if (!appSettings.animationEnabled) return;

    if (animOverlayTimeout) {
        clearTimeout(animOverlayTimeout);
        animOverlayTimeout = null;
    }

    animOverlay.className = `anim-overlay playing-${action}`;
    animOverlay.classList.remove('hidden');

    let contentHtml = '';
    let tagText = action === 'open' ? 'Expanding ✨' : 'Collapsing 💤';

    if (appSettings.animationPreset === 'custom') {
        const customUrl = action === 'open' ? appSettings.customOpenAnimUrl : appSettings.customCloseAnimUrl;
        const targetUrl = customUrl || appSettings.customOpenAnimUrl;
        if (targetUrl) {
            contentHtml = renderCustomMediaHTML(targetUrl);
        } else {
            contentHtml = action === 'open' ? getBongoCatSVG(false, false) : getBongoCatSVG(false, true);
        }
    } else if (appSettings.animationPreset === 'vinyl') {
        contentHtml = getVinylSVG(false);
    } else if (appSettings.animationPreset === 'cyber-wave') {
        contentHtml = getCyberWaveSVG(false);
    } else if (appSettings.animationPreset === 'pixel-sparkle') {
        contentHtml = getPixelSparkleSVG(false);
    } else {
        // Bongo Cat
        contentHtml = action === 'open' ? getBongoCatSVG(false, false) : getBongoCatSVG(false, true);
    }

    animContent.innerHTML = `
        ${contentHtml}
        <span class="anim-text-tag">${tagText}</span>
    `;

    animOverlayTimeout = setTimeout(() => {
        animOverlay.classList.add('hidden');
        animOverlay.innerHTML = '<div id="anim-content" class="anim-content"></div>';
        animOverlayTimeout = null;
    }, action === 'open' ? 440 : 360);
}

// =========================================================
// AUTO-ADAPTIVE PALETTE & THEME ENGINE
// Extracts vibrant neon colors from any custom photo like Hinokami & JoJo
// =========================================================
function extractPaletteFromImage(imgSrc) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.decoding = 'async';
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                // Downsample to 24x24 (576 pixels) for ultra-fast, non-blocking color analysis
                canvas.width = 24;
                canvas.height = 24;
                ctx.drawImage(img, 0, 0, 24, 24);
                const imgData = ctx.getImageData(0, 0, 24, 24).data;

                const colorBuckets = {};
                const len = imgData.length;
                for (let i = 0; i < len; i += 4) {
                    const r = imgData[i];
                    const g = imgData[i + 1];
                    const b = imgData[i + 2];
                    const a = imgData[i + 3];

                    if (a < 128) continue;

                    const max = Math.max(r, g, b);
                    const min = Math.min(r, g, b);
                    const d = max - min;
                    const l = (max + min) / 510;

                    if (d === 0) continue;

                    const s = l > 0.5 ? d / (510 - max - min) : d / (max + min);
                    if (s < 0.22 || l < 0.15 || l > 0.88) continue;

                    let h;
                    if (max === r) {
                        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
                    } else if (max === g) {
                        h = ((b - r) / d + 2) / 6;
                    } else {
                        h = ((r - g) / d + 4) / 6;
                    }

                    const bucket = Math.floor(h * 12) % 12;
                    const weight = s * (1 - Math.abs(l - 0.5));

                    if (!colorBuckets[bucket]) {
                        colorBuckets[bucket] = { r: 0, g: 0, b: 0, totalWeight: 0 };
                    }
                    colorBuckets[bucket].r += r * weight;
                    colorBuckets[bucket].g += g * weight;
                    colorBuckets[bucket].b += b * weight;
                    colorBuckets[bucket].totalWeight += weight;
                }

                const sortedBuckets = Object.values(colorBuckets).sort((a, b) => b.totalWeight - a.totalWeight);

                let primaryRGB, secondaryRGB;
                if (sortedBuckets.length >= 1 && sortedBuckets[0].totalWeight > 0) {
                    const b1 = sortedBuckets[0];
                    primaryRGB = {
                        r: Math.round(b1.r / b1.totalWeight),
                        g: Math.round(b1.g / b1.totalWeight),
                        b: Math.round(b1.b / b1.totalWeight)
                    };

                    if (sortedBuckets.length >= 2 && sortedBuckets[1].totalWeight > 0) {
                        const b2 = sortedBuckets[1];
                        secondaryRGB = {
                            r: Math.round(b2.r / b2.totalWeight),
                            g: Math.round(b2.g / b2.totalWeight),
                            b: Math.round(b2.b / b2.totalWeight)
                        };
                    } else {
                        secondaryRGB = {
                            r: Math.min(255, Math.round(primaryRGB.r * 1.35 + 20)),
                            g: Math.min(255, Math.round(primaryRGB.g * 1.2 + 20)),
                            b: Math.min(255, Math.round(primaryRGB.b * 1.4 + 20))
                        };
                    }
                } else {
                    primaryRGB = { r: 0, g: 240, b: 255 };
                    secondaryRGB = { r: 255, g: 230, b: 0 };
                }

                resolve({ primaryRGB, secondaryRGB });
            } catch (e) {
                console.error('Palette extraction error:', e);
                resolve({
                    primaryRGB: { r: 0, g: 240, b: 255 },
                    secondaryRGB: { r: 255, g: 230, b: 0 }
                });
            }
        };
        img.onerror = () => {
            resolve({
                primaryRGB: { r: 0, g: 240, b: 255 },
                secondaryRGB: { r: 255, g: 230, b: 0 }
            });
        };
        img.src = imgSrc;
    });
}

function applyAdaptivePalette(palette) {
    if (!palette || !palette.primaryRGB) return;
    const { primaryRGB, secondaryRGB } = palette;
    const toHex = (c) => `#${((1 << 24) + (c.r << 16) + (c.g << 8) + c.b).toString(16).slice(1)}`;

    const pHex = toHex(primaryRGB);
    const sHex = toHex(secondaryRGB);
    const pGlow = `rgba(${primaryRGB.r}, ${primaryRGB.g}, ${primaryRGB.b}, 0.95)`;
    const pSubtle = `rgba(${primaryRGB.r}, ${primaryRGB.g}, ${primaryRGB.b}, 0.35)`;
    const sGlow = `rgba(${secondaryRGB.r}, ${secondaryRGB.g}, ${secondaryRGB.b}, 0.95)`;

    island.style.setProperty('--auto-primary', pHex);
    island.style.setProperty('--auto-secondary', sHex);
    island.style.setProperty('--auto-glow', pGlow);
    island.style.setProperty('--auto-glow-subtle', pSubtle);
    island.style.setProperty('--auto-secondary-glow', sGlow);

    if (chipPrimary) chipPrimary.style.background = pHex;
    if (chipSecondary) chipSecondary.style.background = sHex;
}

function getCurrentThemeClass() {
    if (appSettings.customBgType === 'image' && appSettings.customBgUrl) {
        return 'theme-adaptive';
    }
    return `theme-${appSettings.themePreset || 'oled-black'}`;
}

function applyThemeAndBackground() {
    const themeClass = getCurrentThemeClass();

    // Custom Background Handling
    if (appSettings.customBgType === 'image' && appSettings.customBgUrl) {
        islandBgImage.style.backgroundImage = `url("${appSettings.customBgUrl}")`;
        islandBgImage.style.filter = `blur(${appSettings.bgBlur || 0}px)`;
        islandBgImage.classList.remove('hidden');

        islandBgVideo.classList.add('hidden');
        islandBgVideo.src = '';

        islandBgOverlay.style.opacity = appSettings.bgOpacity ?? 0.85;
        
        const currentThemeObj = (appSettings.customThemes || []).find(t => t.id === appSettings.activeCustomThemeId);
        const displayName = currentThemeObj ? currentThemeObj.name : (appSettings.customBgUrl.split(/[\\/]/).pop().replace(/\.[^/.]+$/, ""));
        bgFileName.textContent = `🎨 Custom Theme: ${displayName}`;

        if (adaptivePaletteRow) adaptivePaletteRow.classList.remove('hidden');

        if (appSettings.adaptivePalette) {
            applyAdaptivePalette(appSettings.adaptivePalette);
        } else {
            extractPaletteFromImage(appSettings.customBgUrl).then(pal => {
                appSettings.adaptivePalette = pal;
                window.api.saveSettings(appSettings);
                applyAdaptivePalette(pal);
            });
        }
    } else if (appSettings.customBgType === 'video' && appSettings.customBgUrl) {
        if (islandBgVideo.src !== appSettings.customBgUrl) {
            islandBgVideo.src = appSettings.customBgUrl;
        }
        islandBgVideo.style.filter = `blur(${appSettings.bgBlur || 0}px)`;
        islandBgVideo.classList.remove('hidden');

        islandBgImage.classList.add('hidden');

        islandBgOverlay.style.opacity = appSettings.bgOpacity ?? 0.85;
        bgFileName.textContent = `Video: ${appSettings.customBgUrl.split('/').pop()}`;
        if (adaptivePaletteRow) adaptivePaletteRow.classList.add('hidden');
    } else {
        // No custom background, use Theme Presets
        islandBgImage.classList.add('hidden');
        islandBgVideo.classList.add('hidden');
        islandBgVideo.src = '';
        if (adaptivePaletteRow) adaptivePaletteRow.classList.add('hidden');

        if (appSettings.themePreset === 'oled-black') {
            islandBgOverlay.style.opacity = '1';
        } else if (appSettings.themePreset === 'jojo') {
            islandBgOverlay.style.opacity = '0';
        } else if (appSettings.themePreset === 'hinokami') {
            islandBgOverlay.style.opacity = '0.35';
        } else {
            islandBgOverlay.style.opacity = '0';
        }
        if (appSettings.themePreset === 'jojo') {
            bgFileName.textContent = '⚡ Dio vs Jotaro Theme Active';
        } else if (appSettings.themePreset === 'hinokami') {
            bgFileName.textContent = '🔥 Hinokami Theme Active';
        } else {
            bgFileName.textContent = 'Default theme active';
        }
    }

    islandBgLayer.className = `island-bg-layer ${themeClass}`;
    island.className = `island ${isExpanded ? 'expanded' : 'compact'} ${themeClass}`;

    // Update UI controls to match settings
    bgOpacitySlider.value = Math.round((appSettings.bgOpacity ?? 0.85) * 100);
    bgOpacityLabel.textContent = `${bgOpacitySlider.value}%`;
    bgBlurSlider.value = appSettings.bgBlur || 0;
    bgBlurLabel.textContent = `${appSettings.bgBlur || 0}px`;

    themePresetBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === appSettings.themePreset && appSettings.customBgType === 'none');
    });

    if (animPresetBtns && animPresetBtns.length > 0) {
        animPresetBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.anim === appSettings.animationPreset);
        });
    }

    if (customAnimControls) {
        customAnimControls.classList.toggle('hidden', appSettings.animationPreset !== 'custom');
    }

    if (animFileName) {
        if (appSettings.customOpenAnimUrl || appSettings.customCloseAnimUrl) {
            animFileName.textContent = `Open: ${appSettings.customOpenAnimUrl ? appSettings.customOpenAnimUrl.split('/').pop() : 'None'} | Close: ${appSettings.customCloseAnimUrl ? appSettings.customCloseAnimUrl.split('/').pop() : 'None'}`;
        } else {
            animFileName.textContent = 'No custom file selected';
        }
    }

    updateCompactMascot();
}

// Update UI from media state (with DOM diffing to prevent frame drops & re-render flicker)
function updateMediaUI(data) {
    const prevMedia = { ...currentMedia };
    currentMedia = { ...currentMedia, ...data };

    // Auto-hide when idle with smooth debouncing (never hide on initial startup)
    if (appSettings.autoHideWhenIdle && !isInitialStartup) {
        if (!currentMedia.hasMedia && !isExpanded) {
            if (!idleDebounceTimeout) {
                idleDebounceTimeout = setTimeout(() => {
                    if (!currentMedia.hasMedia && !isExpanded) {
                        island.classList.add('idle-hidden');
                    }
                    idleDebounceTimeout = null;
                }, 1200);
            }
        } else {
            if (idleDebounceTimeout) {
                clearTimeout(idleDebounceTimeout);
                idleDebounceTimeout = null;
            }
            island.classList.remove('idle-hidden');
        }
    } else {
        if (idleDebounceTimeout) {
            clearTimeout(idleDebounceTimeout);
            idleDebounceTimeout = null;
        }
        island.classList.remove('idle-hidden');
    }

    // Title & Artist
    let defaultTitle = 'Ready';
    let defaultArtist = 'Waiting for media';
    if (appSettings.customBgType === 'image') {
        const currentThemeObj = (appSettings.customThemes || []).find(t => t.id === appSettings.activeCustomThemeId);
        defaultTitle = currentThemeObj ? currentThemeObj.name : 'Dynamic Island';
        defaultArtist = '✨ Custom Theme Active';
    } else if (appSettings.themePreset === 'jojo') {
        defaultTitle = 'Dio vs Jotaro';
        defaultArtist = '★ Stand Battle (Za Warudo)';
    } else if (appSettings.themePreset === 'hinokami') {
        defaultTitle = 'Hinokami Kagura';
        defaultArtist = 'Sun Breathing';
    }
    const titleText = currentMedia.title || (currentMedia.hasMedia ? 'Unknown Track' : defaultTitle);
    const artistText = currentMedia.artist || (currentMedia.hasMedia ? 'Playing' : defaultArtist);

    if (compactTitle.textContent !== titleText) compactTitle.textContent = titleText;
    if (compactArtist.textContent !== artistText) compactArtist.textContent = artistText;
    if (expandedTitle.textContent !== titleText) expandedTitle.textContent = titleText;
    if (expandedArtist.textContent !== artistText) expandedArtist.textContent = artistText;

    if (currentMedia.album) {
        const albumText = `• ${currentMedia.album}`;
        if (expandedAlbum.textContent !== albumText) expandedAlbum.textContent = albumText;
        expandedAlbum.classList.remove('hidden');
    } else {
        expandedAlbum.classList.add('hidden');
    }

    // Source App badge
    if (prevMedia.sourceApp !== currentMedia.sourceApp) {
        const appInfo = getAppTheme(currentMedia.sourceApp);
        sourceAppName.textContent = appInfo.name;
        sourceAppIcon.style.backgroundColor = appInfo.color;
        sourceAppIcon.style.boxShadow = `0 0 6px ${appInfo.color}`;
    }

    // Cover Artwork (preload both compact & expanded views immediately for zero-lag expansion)
    if (currentMedia.thumbnail) {
        if (compactAlbumArt.getAttribute('data-src') !== currentMedia.thumbnail) {
            compactAlbumArt.setAttribute('data-src', currentMedia.thumbnail);
            compactAlbumArt.src = currentMedia.thumbnail;
        }
        compactAlbumArt.classList.remove('hidden');
        compactIconFallback.classList.add('hidden');

        if (expandedAlbumArt.getAttribute('data-src') !== currentMedia.thumbnail) {
            expandedAlbumArt.setAttribute('data-src', currentMedia.thumbnail);
            expandedAlbumArt.src = currentMedia.thumbnail;
            if (artworkGlow) {
                artworkGlow.style.backgroundImage = `url("${currentMedia.thumbnail}")`;
            }
        }
        expandedAlbumArt.classList.remove('hidden');
        expandedArtFallback.classList.add('hidden');
        if (artworkGlow) {
            artworkGlow.classList.remove('hidden');
        }
    } else {
        compactAlbumArt.removeAttribute('data-src');
        compactAlbumArt.classList.add('hidden');
        compactIconFallback.classList.remove('hidden');

        expandedAlbumArt.removeAttribute('data-src');
        expandedAlbumArt.classList.add('hidden');
        expandedArtFallback.classList.remove('hidden');
        if (artworkGlow) {
            if (appSettings.themePreset === 'jojo') {
                artworkGlow.style.backgroundImage = 'radial-gradient(circle, rgba(0, 240, 255, 0.85) 0%, rgba(138, 43, 226, 0.5) 60%, transparent 100%)';
                artworkGlow.classList.remove('hidden');
            } else if (appSettings.themePreset === 'hinokami') {
                artworkGlow.style.backgroundImage = 'radial-gradient(circle, rgba(255, 69, 0, 0.75) 0%, rgba(255, 140, 0, 0.35) 60%, transparent 100%)';
                artworkGlow.classList.remove('hidden');
            } else {
                artworkGlow.classList.add('hidden');
            }
        }
    }

    // Playback state icons & equalizer
    if (currentMedia.isPlaying) {
        iconPlay.classList.add('hidden');
        iconPause.classList.remove('hidden');
        waveform.classList.remove('hidden');
        waveform.classList.add('playing');
        compactPausedIcon.classList.add('hidden');
    } else {
        iconPlay.classList.remove('hidden');
        iconPause.classList.add('hidden');
        waveform.classList.remove('playing');
        if (currentMedia.hasMedia) {
            waveform.classList.add('hidden');
            compactPausedIcon.classList.remove('hidden');
        } else {
            waveform.classList.remove('hidden');
            compactPausedIcon.classList.add('hidden');
        }
    }

    // Volume & Mute (only update slider when user is not dragging it)
    if (!isVolumeDragging) {
        const volPercent = Math.round(currentMedia.volume * 100);
        volumeSlider.value = volPercent;
        volumePercent.textContent = `${volPercent}%`;
    }

    if (currentMedia.isMuted || Math.round(currentMedia.volume * 100) === 0) {
        iconVolHigh.classList.add('hidden');
        iconVolMuted.classList.remove('hidden');
    } else {
        iconVolHigh.classList.remove('hidden');
        iconVolMuted.classList.add('hidden');
    }

    // Trigger Volume HUD if volume changed
    if (!isInitialStartup && prevMedia.volume !== undefined && Math.round(prevMedia.volume * 100) !== Math.round(currentMedia.volume * 100)) {
        triggerVolumeHUD(currentMedia.volume);
    }

    // Update compact mascot status if song playing/paused changed
    if (prevMedia.isPlaying !== currentMedia.isPlaying) {
        updateCompactMascot();
    }

    // Timeline (only update when visible in expanded view)
    if (isExpanded && activeWidgetMode === 'media') {
        updateTimelineUI();
    }

    // Smooth Marquee for long titles / artists: ONLY recompute when title, artist, or status changes
    if (prevMedia.title !== currentMedia.title || prevMedia.artist !== currentMedia.artist || prevMedia.hasMedia !== currentMedia.hasMedia) {
        updateMarquee();
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, (m) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[m]);
}

function setupCompactIslandMarquee(container, track, titleText, artistText) {
    if (!container || !track) return;

    const safeTitle = escapeHtml(titleText);
    const safeArtist = escapeHtml(artistText);
    const trackKey = `${safeTitle}:::${safeArtist}`;

    // If already running with the exact same content, keep the smooth infinite animation uninterrupted
    if (track._activeKey === trackKey && track.classList.contains('scrolling')) {
        return;
    }

    // Reset previous marquee state
    track.classList.remove('scrolling');
    container.classList.remove('has-overflow');
    track.style.removeProperty('--marquee-shift');
    track.style.removeProperty('--marquee-duration');
    track.style.transform = '';
    track._activeKey = null;

    // Fixed slot capacity for the compact island pill (~135px available in 250px pill)
    // Never allow expanded width (300px+) to falsely report that text fits without scrolling
    const COMPACT_SLOT_MAX_WIDTH = 135;
    const containerWidth = Math.min(container.clientWidth > 0 ? container.clientWidth : COMPACT_SLOT_MAX_WIDTH, COMPACT_SLOT_MAX_WIDTH);

    // Initial check: test if both title and artist fit statically inside the container
    track.innerHTML = `<span class="marquee-item"><span class="title-text">${safeTitle}</span><span class="dot-separator">•</span><span class="artist-text">${safeArtist}</span></span>`;

    requestAnimationFrame(() => {
        const testItem = track.querySelector('.marquee-item');
        if (!testItem) return;
        const totalStaticWidth = testItem.offsetWidth;

        // If it fits comfortably within the compact slot, keep static and centered
        if (totalStaticWidth <= containerWidth - 4) {
            container.classList.remove('has-overflow');
            track.classList.remove('scrolling');
            track._activeKey = null;
            return;
        }

        // Overflow: Activate continuous horizontal ribbon
        container.classList.add('has-overflow');

        // Generous loop spacer with separator dot
        const spacerHtml = '<span class="marquee-spacer" aria-hidden="true">•</span>';

        // Ribbon Layout:
        // [Song Title] -> [Spacer] -> [Artist Name] -> [Spacer]
        // Duplicated for 0px-jump infinite seamless loop:
        // [Song Title (dup)] -> [Spacer] -> [Artist Name (dup)] -> [Spacer]
        track.innerHTML = `<span class="marquee-item item-title"><span class="title-text">${safeTitle}</span></span>${spacerHtml}<span class="marquee-item item-artist"><span class="artist-text">${safeArtist}</span></span>${spacerHtml}<span class="marquee-item item-title" aria-hidden="true"><span class="title-text">${safeTitle}</span></span>${spacerHtml}<span class="marquee-item item-artist" aria-hidden="true"><span class="artist-text">${safeArtist}</span></span>${spacerHtml}`;

        const items = track.querySelectorAll('.marquee-item');
        const spacers = track.querySelectorAll('.marquee-spacer');

        const titleWidth = (items[0] && items[0].offsetWidth > 0) ? items[0].offsetWidth : Math.max(40, safeTitle.length * 7.5);
        const spacer1Width = (spacers[0] && spacers[0].offsetWidth > 0) ? spacers[0].offsetWidth : 52;
        const artistWidth = (items[1] && items[1].offsetWidth > 0) ? items[1].offsetWidth : Math.max(40, safeArtist.length * 7.5);
        const spacer2Width = (spacers[1] && spacers[1].offsetWidth > 0) ? spacers[1].offsetWidth : 52;

        // Shift distance = exactly one full cycle (Title + Spacer + Artist + Spacer)
        const shiftDistance = titleWidth + spacer1Width + artistWidth + spacer2Width;

        // Smooth reading velocity: 24 pixels per second
        const speed = 24;
        const totalDuration = Math.max(6, shiftDistance / speed);

        track.style.setProperty('--marquee-shift', `${shiftDistance}px`);
        track.style.setProperty('--marquee-duration', `${totalDuration.toFixed(2)}s`);
        track.classList.add('scrolling');
        track._activeKey = trackKey;
    });
}

function setupSpotifyMarquee(container, track, htmlContent) {
    if (!container || !track) return;

    if (track._activeKey === htmlContent && track.classList.contains('scrolling')) {
        return;
    }

    // Reset previous marquee state
    track.classList.remove('scrolling');
    container.classList.remove('has-overflow');
    track.style.removeProperty('--marquee-shift');
    track.style.removeProperty('--marquee-duration');
    track.style.transform = '';
    track._activeKey = null;

    // Render single item to measure natural unclipped width
    track.innerHTML = `<span class="marquee-item">${htmlContent}</span>`;

    requestAnimationFrame(() => {
        const containerWidth = container.clientWidth;
        const itemEl = track.querySelector('.marquee-item');
        if (!itemEl) return;
        const textWidth = itemEl.offsetWidth;

        // If text overflows the visible area, enable continuous marquee
        if (textWidth > containerWidth + 4) {
            container.classList.add('has-overflow');

            // Spacer between loops: small separator dot
            const spacerHtml = '<span class="marquee-spacer" aria-hidden="true">•</span>';
            // Duplicate content for continuous seamless right-to-left scroll
            track.innerHTML = `<span class="marquee-item">${htmlContent}</span>${spacerHtml}<span class="marquee-item" aria-hidden="true">${htmlContent}</span>${spacerHtml}`;

            const items = track.querySelectorAll('.marquee-item');
            const spacers = track.querySelectorAll('.marquee-spacer');
            const shiftDistance = items[0].offsetWidth + (spacers[0] ? spacers[0].offsetWidth : 52);

            // Smooth reading velocity: 24px per second
            const speed = 24;
            const scrollTime = shiftDistance / speed;
            const totalDuration = Math.max(6, scrollTime);

            track.style.setProperty('--marquee-shift', `${shiftDistance}px`);
            track.style.setProperty('--marquee-duration', `${totalDuration.toFixed(2)}s`);
            track.classList.add('scrolling');
            track._activeKey = htmlContent;
        }
    });
}

function updateMarquee() {
    let defaultTitle = 'Ready';
    let defaultArtist = 'Waiting for media';
    if (appSettings.themePreset === 'jojo') {
        defaultTitle = 'Dio vs Jotaro';
        defaultArtist = '★ Stand Battle (Za Warudo)';
    } else if (appSettings.themePreset === 'hinokami') {
        defaultTitle = 'Hinokami Kagura';
        defaultArtist = 'Sun Breathing';
    }

    const titleText = currentMedia.title || (currentMedia.hasMedia ? 'Unknown Track' : defaultTitle);
    const artistText = currentMedia.artist || (currentMedia.hasMedia ? 'Playing' : defaultArtist);
    const albumText = currentMedia.album ? ` <span class="track-album">• ${escapeHtml(currentMedia.album)}</span>` : '';

    // Compact Island Marquee (Horizontal continuous loop: Song scrolls left -> Artist scrolls completely left -> Song scrolls back in from right)
    if (compactCenter && textMarquee) {
        setupCompactIslandMarquee(compactCenter, textMarquee, titleText, artistText);
    }

    // Expanded View Title Marquee (for extra long song names)
    if (expandedTitleRow && expandedTitleTrack) {
        const titleHtml = `<span class="track-title">${escapeHtml(titleText)}</span>`;
        setupSpotifyMarquee(expandedTitleRow, expandedTitleTrack, titleHtml);
    }

    // Expanded View Artist Marquee (for multiple collaborating artists)
    if (expandedArtistRow && expandedArtistTrack) {
        const artistHtml = `<span class="track-artist">${escapeHtml(artistText)}</span>${albumText}`;
        setupSpotifyMarquee(expandedArtistRow, expandedArtistTrack, artistHtml);
    }
}

function updateTimelineUI() {
    currentTimeEl.textContent = formatTime(currentMedia.position);
    totalTimeEl.textContent = formatTime(currentMedia.duration);

    if (currentMedia.duration > 0) {
        const pct = Math.min(100, Math.max(0, (currentMedia.position / currentMedia.duration) * 100));
        progressBarFill.style.width = `${pct}%`;
    } else {
        progressBarFill.style.width = '0%';
    }
}

// Local interpolation interval for smooth timeline
function startLocalInterpolation() {
    if (localPositionInterval) clearInterval(localPositionInterval);
    localPositionInterval = setInterval(() => {
        if (currentMedia.isPlaying && currentMedia.duration > 0) {
            currentMedia.position = Math.min(currentMedia.duration, currentMedia.position + 1);
            if (isExpanded && activeWidgetMode === 'media') {
                updateTimelineUI();
            }
        }
    }, 1000);
}

// Mouse click-through management for transparent areas outside the compact island
let isIgnoringMouse = false;
function setMouseIgnoreState(ignore) {
    if (isIgnoringMouse === ignore) return;
    isIgnoringMouse = ignore;
    if (window.api && window.api.setIgnoreMouseEvents) {
        window.api.setIgnoreMouseEvents(ignore, { forward: true });
    }
}

let mouseMoveScheduled = false;
function updateMousePassThrough(e) {
    if (mouseMoveScheduled) return;
    mouseMoveScheduled = true;
    requestAnimationFrame(() => {
        mouseMoveScheduled = false;
        const rect = island.getBoundingClientRect();
        const isOverIsland = (
            e.clientX >= rect.left &&
            e.clientX <= rect.right &&
            e.clientY >= rect.top &&
            e.clientY <= rect.bottom
        );

        if (isOverIsland) {
            setMouseIgnoreState(false);
            clearAllCollapseTimers();
            if (appSettings.hoverExpand && !isExpanded && !isDragging) {
                expandIsland();
            }
        } else {
            if (isExpanded && !isPinned && !isDragging && !isVolumeDragging) {
                scheduleCollapse(appSettings.collapseDelay || 60);
            } else if (!isExpanded && !isPinned && !isSettingsOpen && !isDragging) {
                setMouseIgnoreState(true);
            }
        }
    });
}

window.addEventListener('mousemove', updateMousePassThrough);

document.addEventListener('mouseleave', () => {
    if (isPinned || isDragging || isVolumeDragging || !isExpanded) return;
    scheduleCollapse(appSettings.collapseDelay || 60);
});

// OS-Level Cursor Polling Listener (Guarantees collapse even if Windows skips mouseleave on transparent window)
if (window.api && window.api.onCursorOutside) {
    window.api.onCursorOutside(() => {
        if (isPinned || isDragging || isVolumeDragging || !isExpanded) return;
        scheduleCollapse(40);
    });
}

// Island Expand & Collapse
function expandIsland() {
    clearAllCollapseTimers();

    if (isExpanded) return;

    isExpanded = true;
    setMouseIgnoreState(false);
    if (window.api && window.api.setIslandExpandedState) {
        window.api.setIslandExpandedState(true);
    }

    const themeClass = getCurrentThemeClass();
    island.className = `island expanded ${themeClass}`;

    // Sync expanded artwork & timeline immediately upon expanding
    if (currentMedia.thumbnail) {
        if (expandedAlbumArt.getAttribute('data-src') !== currentMedia.thumbnail) {
            expandedAlbumArt.setAttribute('data-src', currentMedia.thumbnail);
            expandedAlbumArt.src = currentMedia.thumbnail;
            if (artworkGlow) {
                artworkGlow.style.backgroundImage = `url("${currentMedia.thumbnail}")`;
            }
        }
        expandedAlbumArt.classList.remove('hidden');
        expandedArtFallback.classList.add('hidden');
        if (artworkGlow) artworkGlow.classList.remove('hidden');
    }
    updateTimelineUI();

    // Update marquee only once after transition is completely done (prevents layout reflow during animation)
    setTimeout(() => {
        if (isExpanded) updateMarquee();
    }, 220);
}

function collapseIsland(force = false) {
    if (!isExpanded || (isPinned && !force) || isDragging) return;

    if (isSettingsOpen) {
        isSettingsOpen = false;
        settingsPanel.classList.add('hidden');
    }

    clearAllCollapseTimers();

    isExpanded = false;
    if (window.api && window.api.setIslandExpandedState) {
        window.api.setIslandExpandedState(false);
    }

    const themeClass = getCurrentThemeClass();
    island.className = `island compact ${themeClass}`;

    // Update marquee once after pill collapse completes
    setTimeout(() => {
        if (!isExpanded) updateMarquee();
    }, 220);

    // After collapsing back to compact pill, ignore mouse on the outer transparent space
    setMouseIgnoreState(true);
}

// Event Listeners for Hover & Click
island.addEventListener('mouseenter', () => {
    clearAllCollapseTimers();
    setMouseIgnoreState(false);
    if (appSettings.hoverExpand && !isExpanded && !isDragging) {
        expandIsland();
    }
});

island.addEventListener('mouseleave', () => {
    if (isPinned || isDragging || isVolumeDragging || !isExpanded) return;
    scheduleCollapse(appSettings.collapseDelay || 60);
});

// Clicking on compact view expands
let compactClickPrevent = false;
compactView.addEventListener('click', (e) => {
    if (!compactClickPrevent && !isExpanded) {
        expandIsland();
    }
});

// Drag handle click to collapse when expanded
dragHandle.addEventListener('click', (e) => {
    if (!isDragging && isExpanded) {
        e.stopPropagation();
        if (isSettingsOpen) {
            isSettingsOpen = false;
            settingsPanel.classList.add('hidden');
        }
        collapseIsland(true);
    }
});

// Clicking empty area of expanded view collapses
expandedView.addEventListener('click', (e) => {
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.timeline-container') || e.target.closest('.settings-panel')) {
        return;
    }
    if (!isPinned && !isDragging) {
        if (isSettingsOpen) {
            isSettingsOpen = false;
            settingsPanel.classList.add('hidden');
        }
        collapseIsland(true);
    }
});

// ESC key to instantly collapse
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (isSettingsOpen) {
            isSettingsOpen = false;
            settingsPanel.classList.add('hidden');
        }
        collapseIsland(true);
    }
});

// Header collapse button
if (btnCollapse) {
    btnCollapse.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isSettingsOpen) {
            isSettingsOpen = false;
            settingsPanel.classList.add('hidden');
        }
        isPinned = false;
        btnPin.classList.remove('active');
        collapseIsland(true);
    });
}

// Pin toggle
btnPin.addEventListener('click', (e) => {
    e.stopPropagation();
    isPinned = !isPinned;
    btnPin.classList.toggle('active', isPinned);
});

// Settings open/close
btnSettings.addEventListener('click', (e) => {
    e.stopPropagation();
    isSettingsOpen = true;
    settingsPanel.classList.remove('hidden');
});

btnCloseSettings.addEventListener('click', (e) => {
    e.stopPropagation();
    isSettingsOpen = false;
    settingsPanel.classList.add('hidden');
    if (!isPinned) {
        collapseIsland(true);
    }
});

// Settings Tab Navigation
settingsTabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetTab = btn.dataset.tab;
        settingsTabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        tabPanes.forEach(pane => {
            pane.classList.toggle('active', pane.id === `tab-pane-${targetTab}`);
        });
    });
});

// Media Control Buttons
btnPlayPause.addEventListener('click', (e) => {
    e.stopPropagation();
    window.api.sendMediaAction('toggle');
    currentMedia.isPlaying = !currentMedia.isPlaying;
    updateMediaUI(currentMedia);
});

btnNext.addEventListener('click', (e) => {
    e.stopPropagation();
    window.api.sendMediaAction('next');
});

btnPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    window.api.sendMediaAction('prev');
});

// Volume Controls
btnMute.addEventListener('click', (e) => {
    e.stopPropagation();
    window.api.sendMediaAction('toggle_mute');
    currentMedia.isMuted = !currentMedia.isMuted;
    updateMediaUI(currentMedia);
});

volumeSlider.addEventListener('mousedown', () => { isVolumeDragging = true; });
volumeSlider.addEventListener('mouseup', () => { isVolumeDragging = false; });
volumeSlider.addEventListener('touchstart', () => { isVolumeDragging = true; });
volumeSlider.addEventListener('touchend', () => { isVolumeDragging = false; });

volumeSlider.addEventListener('input', (e) => {
    e.stopPropagation();
    const val = parseFloat(volumeSlider.value) / 100.0;
    currentMedia.volume = val;
    volumePercent.textContent = `${Math.round(val * 100)}%`;
    window.api.sendMediaAction('set_volume', { value: val });
});

// Progress Bar Seek
progressBarTrack.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!currentMedia.duration || currentMedia.duration <= 0) return;

    const rect = progressBarTrack.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const targetPos = ratio * currentMedia.duration;

    currentMedia.position = targetPos;
    updateTimelineUI();
    window.api.sendMediaAction('seek', { position: targetPos });
});

// Settings - Position Presets
presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        presetButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const preset = btn.dataset.preset;
        appSettings.positionPreset = preset;
        appSettings.customX = null;
        appSettings.customY = null;
        window.api.saveSettings(appSettings);
        window.api.resetPosition();
    });
});

btnResetPos.addEventListener('click', () => {
    presetButtons.forEach(b => b.classList.remove('active'));
    const topCenterBtn = document.querySelector('[data-preset="top-center"]');
    if (topCenterBtn) topCenterBtn.classList.add('active');
    appSettings.positionPreset = 'top-center';
    appSettings.customX = null;
    appSettings.customY = null;
    window.api.saveSettings(appSettings);
    window.api.resetPosition();
});

// Settings - Scale
scaleSlider.addEventListener('input', () => {
    const val = parseInt(scaleSlider.value);
    scaleLabel.textContent = `${val}%`;
    appSettings.scale = val / 100.0;
    window.api.saveSettings(appSettings);

    const w = Math.round(EXPANDED_WIDTH * appSettings.scale);
    const h = Math.round(EXPANDED_HEIGHT * appSettings.scale);
    window.api.resizeWindow({ width: w, height: h, isExpanded });
});

// Settings - Toggles
chkHover.addEventListener('change', () => {
    appSettings.hoverExpand = chkHover.checked;
    window.api.saveSettings(appSettings);
});

chkAutohide.addEventListener('change', () => {
    appSettings.autoHideWhenIdle = chkAutohide.checked;
    window.api.saveSettings(appSettings);
    updateMediaUI(currentMedia);
});

// Custom Themes Management UI
function renderCustomThemesUI() {
    if (!customThemesContainer) return;
    customThemesContainer.innerHTML = '';

    const themes = appSettings.customThemes || [];
    if (customThemesCount) {
        customThemesCount.textContent = `${themes.length} ${themes.length === 1 ? 'theme' : 'themes'}`;
    }

    if (themes.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'custom-themes-empty';
        empty.textContent = 'No custom themes yet. Click "Choose Image & Save" below to add a new theme.';
        customThemesContainer.appendChild(empty);
        return;
    }

    themes.forEach(theme => {
        const item = document.createElement('div');
        const isActive = (appSettings.customBgType === 'image' && (appSettings.activeCustomThemeId === theme.id || appSettings.customBgUrl === theme.url));
        item.className = `custom-theme-item ${isActive ? 'active' : ''}`;
        item.title = `${theme.name} (Click to select)`;

        // Image thumbnail (lazy + async decoding for instant rendering)
        const img = document.createElement('img');
        img.className = 'custom-theme-thumb';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.src = theme.url;
        img.alt = theme.name;
        img.onerror = () => {
            img.style.display = 'none';
        };

        // Theme name label
        const title = document.createElement('span');
        title.className = 'custom-theme-title';
        title.textContent = theme.name;

        // Delete Button
        const btnDel = document.createElement('button');
        btnDel.className = 'btn-delete-custom-theme';
        btnDel.title = `Delete "${theme.name}" theme`;
        btnDel.innerHTML = '🗑️';
        btnDel.addEventListener('click', (e) => {
            deleteCustomTheme(theme.id, e);
        });

        item.appendChild(img);
        item.appendChild(title);
        item.appendChild(btnDel);

        item.addEventListener('click', () => {
            selectCustomTheme(theme.id);
        });

        customThemesContainer.appendChild(item);
    });
}

function selectCustomTheme(themeId) {
    const theme = (appSettings.customThemes || []).find(t => t.id === themeId);
    if (!theme) return;

    appSettings.activeCustomThemeId = theme.id;
    appSettings.customBgType = 'image';
    appSettings.customBgUrl = theme.url;
    appSettings.adaptivePalette = theme.palette || null;

    window.api.saveSettings(appSettings);
    applyThemeAndBackground();
    renderCustomThemesUI();

    // Auto-collapse after selection so user sees it in compact pill
    setTimeout(() => {
        if (!isPinned) {
            isSettingsOpen = false;
            settingsPanel.classList.add('hidden');
            collapseIsland(true);
        }
    }, 350);
}

function deleteCustomTheme(themeId, event) {
    if (event) event.stopPropagation();
    if (!appSettings.customThemes) return;

    const idx = appSettings.customThemes.findIndex(t => t.id === themeId);
    if (idx === -1) return;

    const wasActive = (appSettings.activeCustomThemeId === themeId || appSettings.customBgUrl === appSettings.customThemes[idx].url);
    appSettings.customThemes.splice(idx, 1);

    if (wasActive) {
        // Fallback to built-in default theme
        appSettings.activeCustomThemeId = null;
        appSettings.customBgType = 'none';
        appSettings.customBgUrl = '';
        appSettings.adaptivePalette = null;
        appSettings.themePreset = 'oled-black';
    }

    window.api.saveSettings(appSettings);
    applyThemeAndBackground();
    renderCustomThemesUI();
}

// Settings - Built-in Theme Presets (Ana Temalar - Silinemez)
themePresetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const theme = btn.dataset.theme;
        appSettings.themePreset = theme;
        appSettings.customBgType = 'none';
        appSettings.customBgUrl = '';
        appSettings.adaptivePalette = null;
        appSettings.activeCustomThemeId = null;
        window.api.saveSettings(appSettings);
        applyThemeAndBackground();
        renderCustomThemesUI();

        // Auto-collapse after selection so user sees it in compact pill
        setTimeout(() => {
            if (!isPinned) {
                isSettingsOpen = false;
                settingsPanel.classList.add('hidden');
                collapseIsland(true);
            }
        }, 350);
    });
});

// Settings - Custom Background Image / Video Pickers
btnChooseBgImage.addEventListener('click', async () => {
    const filePath = await window.api.selectFile({ type: 'image' });
    if (filePath) {
        appSettings.customBgType = 'image';
        appSettings.customBgUrl = filePath;
        
        // Fast instant visual feedback
        const rawName = filePath.split(/[\\/]/).pop().replace(/\.[^/.]+$/, "");
        bgFileName.textContent = `✨ Applying: ${rawName}`;
        applyThemeAndBackground();

        // Extract palette asynchronously without freezing UI
        extractPaletteFromImage(filePath).then((palette) => {
            appSettings.adaptivePalette = palette;
            if (!appSettings.customThemes) appSettings.customThemes = [];
            let existingTheme = appSettings.customThemes.find(t => t.url === filePath);
            if (existingTheme) {
                existingTheme.palette = palette;
                existingTheme.name = existingTheme.name || rawName;
                appSettings.activeCustomThemeId = existingTheme.id;
            } else {
                const newTheme = {
                    id: 'custom_' + Date.now(),
                    name: rawName || `Custom Theme ${appSettings.customThemes.length + 1}`,
                    url: filePath,
                    palette: palette,
                    createdAt: Date.now()
                };
                appSettings.customThemes.push(newTheme);
                appSettings.activeCustomThemeId = newTheme.id;
            }

            window.api.saveSettings(appSettings);
            applyThemeAndBackground();
            renderCustomThemesUI();
        });

        // Fast auto-close & collapse after choosing image so it doesn't stay open
        setTimeout(() => {
            if (!isPinned) {
                isSettingsOpen = false;
                settingsPanel.classList.add('hidden');
                collapseIsland(true);
            }
        }, 400);
    }
});

btnChooseBgVideo.addEventListener('click', async () => {
    const filePath = await window.api.selectFile({ type: 'video' });
    if (filePath) {
        appSettings.customBgType = 'video';
        appSettings.customBgUrl = filePath;
        appSettings.adaptivePalette = null;
        appSettings.activeCustomThemeId = null;
        window.api.saveSettings(appSettings);
        applyThemeAndBackground();
        renderCustomThemesUI();
    }
});

btnClearBg.addEventListener('click', () => {
    appSettings.customBgType = 'none';
    appSettings.customBgUrl = '';
    appSettings.adaptivePalette = null;
    appSettings.activeCustomThemeId = null;
    window.api.saveSettings(appSettings);
    applyThemeAndBackground();
    renderCustomThemesUI();
});

bgOpacitySlider.addEventListener('input', () => {
    const val = parseInt(bgOpacitySlider.value);
    bgOpacityLabel.textContent = `${val}%`;
    appSettings.bgOpacity = val / 100.0;
    islandBgOverlay.style.opacity = appSettings.bgOpacity;
    window.api.saveSettings(appSettings);
});

bgBlurSlider.addEventListener('input', () => {
    const val = parseInt(bgBlurSlider.value);
    bgBlurLabel.textContent = `${val}px`;
    appSettings.bgBlur = val;
    islandBgImage.style.filter = `blur(${val}px)`;
    islandBgVideo.style.filter = `blur(${val}px)`;
    window.api.saveSettings(appSettings);
});

// Settings - Animations & Mascots (Safely Guarded)
if (chkAnimEnable) {
    chkAnimEnable.addEventListener('change', () => {
        appSettings.animationEnabled = chkAnimEnable.checked;
        window.api.saveSettings(appSettings);
    });
}

if (chkCompactMascot) {
    chkCompactMascot.addEventListener('change', () => {
        appSettings.showMascotInCompact = chkCompactMascot.checked;
        window.api.saveSettings(appSettings);
        updateCompactMascot();
    });
}

if (animPresetBtns && animPresetBtns.length > 0) {
    animPresetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const anim = btn.dataset.anim;
            appSettings.animationPreset = anim;
            window.api.saveSettings(appSettings);
            applyThemeAndBackground();
            triggerTransitionAnimation('open');
        });
    });
}

if (btnChooseOpenAnim) {
    btnChooseOpenAnim.addEventListener('click', async () => {
        const filePath = await window.api.selectFile({ type: 'animation' });
        if (filePath) {
            appSettings.customOpenAnimUrl = filePath;
            appSettings.animationPreset = 'custom';
            window.api.saveSettings(appSettings);
            applyThemeAndBackground();
            triggerTransitionAnimation('open');
        }
    });
}

if (btnChooseCloseAnim) {
    btnChooseCloseAnim.addEventListener('click', async () => {
        const filePath = await window.api.selectFile({ type: 'animation' });
        if (filePath) {
            appSettings.customCloseAnimUrl = filePath;
            appSettings.animationPreset = 'custom';
            window.api.saveSettings(appSettings);
            applyThemeAndBackground();
            triggerTransitionAnimation('close');
        }
    });
}

if (btnClearAnim) {
    btnClearAnim.addEventListener('click', () => {
        appSettings.customOpenAnimUrl = '';
        appSettings.customCloseAnimUrl = '';
        appSettings.animationPreset = 'bongo-cat';
        window.api.saveSettings(appSettings);
        applyThemeAndBackground();
    });
}

if (btnTestAnim) {
    btnTestAnim.addEventListener('click', () => {
        triggerTransitionAnimation('open');
    });
}

// Safe Draggable Implementation with Pointer Events & Capture
function setupDraggable(element, isCompact = false) {
    if (!element) return;

    element.addEventListener('pointerdown', async (e) => {
        if (e.button !== 0) return;

        try {
            element.setPointerCapture(e.pointerId);
        } catch (_) {}

        const startScreenX = e.screenX;
        const startScreenY = e.screenY;
        let hasMoved = false;

        let pos;
        try {
            pos = await window.api.getWindowPosition();
        } catch (_) {
            return;
        }

        let curWinX = pos.x;
        let curWinY = pos.y;

        const onPointerMove = (ev) => {
            const dx = ev.screenX - startScreenX;
            const dy = ev.screenY - startScreenY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                hasMoved = true;
                isDragging = true;
                if (isCompact) {
                    compactClickPrevent = true;
                }
                curWinX = pos.x + dx;
                curWinY = pos.y + dy;
                window.api.setWindowPosition(curWinX, curWinY);
            }
        };

        const onPointerUp = (ev) => {
            try {
                element.releasePointerCapture(ev.pointerId);
            } catch (_) {}

            element.removeEventListener('pointermove', onPointerMove);
            element.removeEventListener('pointerup', onPointerUp);
            element.removeEventListener('pointercancel', onPointerUp);

            setTimeout(() => {
                isDragging = false;
                if (hasMoved && isCompact) {
                    compactClickPrevent = false;
                }
            }, 60);
        };

        element.addEventListener('pointermove', onPointerMove);
        element.addEventListener('pointerup', onPointerUp);
        element.addEventListener('pointercancel', onPointerUp);
    });
}

// Global safety resets so isDragging can never remain stuck
window.addEventListener('blur', () => {
    isDragging = false;
    isVolumeDragging = false;
    if (!isPinned) {
        if (isSettingsOpen) {
            isSettingsOpen = false;
            settingsPanel.classList.add('hidden');
        }
        collapseIsland();
    }
});

window.addEventListener('pointerup', () => {
    isVolumeDragging = false;
});

setupDraggable(dragHandle, false);
setupDraggable(compactView, true);

// =========================================================
// VOLUME HUD PILL CONTROLLER (DynamicWin / iOS Style)
// =========================================================
let volumeHudTimeout = null;
let lastKnownVolume = -1;

function triggerVolumeHUD(newVol) {
    const volPercent = Math.round(newVol * 100);
    lastKnownVolume = volPercent;

    if (volHudFill) volHudFill.style.width = `${volPercent}%`;
    if (volHudPct) volHudPct.textContent = `${volPercent}%`;
    if (volHudIcon) volHudIcon.textContent = volPercent === 0 || currentMedia.isMuted ? '🔇' : (volPercent > 50 ? '🔊' : '🔉');

    // Only show volume HUD if island is compact
    if (!isExpanded && compactVolumeHud && textMarquee) {
        textMarquee.classList.add('hidden');
        compactVolumeHud.classList.remove('hidden');

        if (volumeHudTimeout) clearTimeout(volumeHudTimeout);
        volumeHudTimeout = setTimeout(() => {
            compactVolumeHud.classList.add('hidden');
            textMarquee.classList.remove('hidden');
            volumeHudTimeout = null;
        }, 1500);
    }
}

// Mouse wheel on island to adjust Windows master volume & show HUD
island.addEventListener('wheel', (e) => {
    // If user is inside settings panel or scrolling lists, do NOT hijack wheel!
    if (isSettingsOpen || e.target.closest('#settings-panel') || e.target.closest('.tray-files-list') || e.target.closest('.shortcuts-grid')) {
        return;
    }
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.04 : -0.04;
    const newVol = Math.max(0, Math.min(1, (currentMedia.volume || 0.5) + delta));
    currentMedia.volume = newVol;
    window.api.sendMediaAction('volume', { volume: newVol });
    triggerVolumeHUD(newVol);
}, { passive: false });

// Direct wheel scrolling support for Settings Panel
if (settingsPanel) {
    settingsPanel.addEventListener('wheel', (e) => {
        e.stopPropagation();
        const settingsBody = settingsPanel.querySelector('.settings-body');
        if (settingsBody) {
            settingsBody.scrollTop += e.deltaY;
        }
    }, { passive: true });
}

// =========================================================
// MULTI-WIDGET SWITCHER & NAVIGATION (DynamicWin Modes)
// =========================================================
function switchWidgetMode(mode) {
    activeWidgetMode = mode;
    widgetPillBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.widget === mode);
    });
    widgetPanes.forEach(pane => {
        pane.classList.toggle('active', pane.id === `pane-${mode}`);
    });

    // Dynamically update the header source badge to reflect active tool
    if (sourceAppName && sourceAppIcon) {
        if (mode === 'media') {
            const appInfo = getAppTheme(currentMedia.sourceApp);
            sourceAppName.textContent = appInfo.name;
            sourceAppIcon.style.backgroundColor = appInfo.color;
            sourceAppIcon.style.boxShadow = `0 0 6px ${appInfo.color}`;
        } else if (mode === 'tray') {
            sourceAppName.textContent = 'File Shelf';
            sourceAppIcon.style.backgroundColor = '#0A84FF';
            sourceAppIcon.style.boxShadow = '0 0 6px #0A84FF';
        } else if (mode === 'timer') {
            sourceAppName.textContent = 'Timer';
            sourceAppIcon.style.backgroundColor = '#FF9500';
            sourceAppIcon.style.boxShadow = '0 0 6px #FF9500';
        } else if (mode === 'weather') {
            sourceAppName.textContent = 'Weather';
            sourceAppIcon.style.backgroundColor = '#30D158';
            sourceAppIcon.style.boxShadow = '0 0 6px #30D158';
        } else if (mode === 'shortcuts') {
            sourceAppName.textContent = 'Launcher';
            sourceAppIcon.style.backgroundColor = '#BF5AF2';
            sourceAppIcon.style.boxShadow = '0 0 6px #BF5AF2';
        } else if (mode === 'calendar') {
            sourceAppName.textContent = 'Calendar';
            sourceAppIcon.style.backgroundColor = '#FF375F';
            sourceAppIcon.style.boxShadow = '0 0 6px #FF375F';
        }
    }
}

function initWidgetNavigation() {
    widgetPillBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            switchWidgetMode(btn.dataset.widget);
        });
    });
}

// =========================================================
// FILE TRAY (NotchNook & DynamicWin File Shelf)
// =========================================================
function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getFileIcon(ext) {
    const extLower = (ext || '').toLowerCase();
    const images = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp'];
    const audio = ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac'];
    const video = ['mp4', 'mkv', 'mov', 'webm', 'avi'];
    const archive = ['zip', 'rar', '7z', 'tar', 'gz'];
    const code = ['js', 'ts', 'html', 'css', 'json', 'py', 'cs', 'cpp', 'java'];
    const doc = ['pdf', 'doc', 'docx', 'txt', 'md', 'xls', 'xlsx'];
    if (images.includes(extLower)) return '🖼️';
    if (audio.includes(extLower)) return '🎵';
    if (video.includes(extLower)) return '🎥';
    if (archive.includes(extLower)) return '📦';
    if (code.includes(extLower)) return '💻';
    if (doc.includes(extLower)) return '📄';
    if (extLower === 'exe') return '⚙️';
    return '📁';
}

function renderTrayFiles() {
    if (!trayFilesList) return;
    const files = appSettings.trayFiles || [];
    if (trayCountBadge) {
        trayCountBadge.textContent = files.length;
        trayCountBadge.classList.toggle('hidden', files.length === 0);
    }
    if (files.length === 0) {
        if (trayEmptyHint) trayEmptyHint.classList.remove('hidden');
        trayFilesList.classList.add('hidden');
        trayFilesList.innerHTML = '';
        return;
    }
    if (trayEmptyHint) trayEmptyHint.classList.add('hidden');
    trayFilesList.classList.remove('hidden');

    trayFilesList.innerHTML = files.map((file, idx) => `
        <div class="tray-file-item" data-index="${idx}" draggable="true" title="Drag to export or double-click to open">
            <div class="tray-file-left">
                <span class="tray-file-icon">${getFileIcon(file.ext)}</span>
                <div class="tray-file-meta">
                    <span class="tray-file-name">${escapeHtml(file.name)}</span>
                    <span class="tray-file-size">${escapeHtml(file.size)}</span>
                </div>
            </div>
            <div class="tray-file-actions">
                <button class="tray-item-btn btn-open-file" data-path="${escapeHtml(file.path)}" title="Open File">↗️</button>
                <button class="tray-item-btn btn-show-folder" data-path="${escapeHtml(file.path)}" title="Show in Folder">📂</button>
                <button class="tray-item-btn btn-copy-path" data-path="${escapeHtml(file.path)}" title="Copy Path">📋</button>
                <button class="tray-item-btn btn-del-file" data-index="${idx}" title="Remove from Shelf">✕</button>
            </div>
        </div>
    `).join('');

    trayFilesList.querySelectorAll('.tray-file-item').forEach(el => {
        const idx = parseInt(el.dataset.index, 10);
        const file = files[idx];
        if (!file) return;

        el.addEventListener('dragstart', (e) => {
            e.preventDefault();
            if (window.api && window.api.startDrag) {
                window.api.startDrag(file.path);
            }
        });
        el.addEventListener('dblclick', () => {
            if (window.api && window.api.openPath) window.api.openPath(file.path);
        });
    });

    trayFilesList.querySelectorAll('.btn-open-file').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.api && window.api.openPath) window.api.openPath(btn.dataset.path);
        });
    });
    trayFilesList.querySelectorAll('.btn-show-folder').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.api && window.api.showInFolder) window.api.showInFolder(btn.dataset.path);
        });
    });
    trayFilesList.querySelectorAll('.btn-copy-path').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.api && window.api.copyToClipboard) window.api.copyToClipboard(btn.dataset.path);
            btn.textContent = '✓';
            setTimeout(() => { btn.textContent = '📋'; }, 1000);
        });
    });
    trayFilesList.querySelectorAll('.btn-del-file').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.index, 10);
            appSettings.trayFiles.splice(idx, 1);
            window.api.saveSettings(appSettings);
            renderTrayFiles();
        });
    });
}

function initFileTray() {
    renderTrayFiles();

    if (btnTrayAdd) {
        btnTrayAdd.addEventListener('click', async (e) => {
            e.stopPropagation();
            const path = await window.api.selectFile({ type: 'all' });
            if (path) {
                const cleanPath = path.replace('file:///', '');
                const fileName = cleanPath.split(/[\\/]/).pop();
                appSettings.trayFiles = appSettings.trayFiles || [];
                appSettings.trayFiles.push({
                    path: cleanPath,
                    name: fileName,
                    size: 'Dosya',
                    ext: fileName.split('.').pop() || ''
                });
                window.api.saveSettings(appSettings);
                renderTrayFiles();
            }
        });
    }

    if (btnTrayClear) {
        btnTrayClear.addEventListener('click', (e) => {
            e.stopPropagation();
            appSettings.trayFiles = [];
            window.api.saveSettings(appSettings);
            renderTrayFiles();
        });
    }

    // Window Drag & Drop Listeners
    let dragCounter = 0;
    window.addEventListener('dragenter', (e) => {
        e.preventDefault();
        dragCounter++;
        if (dropZoneOverlay) dropZoneOverlay.classList.remove('hidden');
    });
    window.addEventListener('dragover', (e) => {
        e.preventDefault();
    });
    window.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dragCounter--;
        if (dragCounter <= 0) {
            dragCounter = 0;
            if (dropZoneOverlay) dropZoneOverlay.classList.add('hidden');
        }
    });
    window.addEventListener('drop', (e) => {
        e.preventDefault();
        dragCounter = 0;
        if (dropZoneOverlay) dropZoneOverlay.classList.add('hidden');

        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            appSettings.trayFiles = appSettings.trayFiles || [];
            for (const f of e.dataTransfer.files) {
                if (f.path) {
                    const existing = appSettings.trayFiles.find(x => x.path === f.path);
                    if (!existing) {
                        appSettings.trayFiles.push({
                            path: f.path,
                            name: f.name,
                            size: formatBytes(f.size),
                            ext: (f.name.split('.').pop() || '').toLowerCase()
                        });
                    }
                }
            }
            window.api.saveSettings(appSettings);
            renderTrayFiles();
            switchWidgetMode('tray');
            expandIsland();
        }
    });
}

// =========================================================
// TIMER & STOPWATCH WIDGET
// =========================================================
let timerSeconds = 300;
let timerRemaining = 300;
let timerRunning = false;
let timerInterval = null;

let swElapsedMs = 0;
let swRunning = false;
let swInterval = null;

function playTimerChime() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const now = audioCtx.currentTime;
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0, now + i * 0.12);
            gain.gain.linearRampToValueAtTime(0.2, now + i * 0.12 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.4);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + i * 0.12);
            osc.stop(now + i * 0.12 + 0.4);
        });
    } catch (_) {}
}

function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function updateTimerUI() {
    if (countdownDisplay) countdownDisplay.textContent = formatTimer(timerRemaining);
    if (compactTimerBadge) {
        if (timerRunning) {
            compactTimerBadge.textContent = `⏱️ ${formatTimer(timerRemaining)}`;
            compactTimerBadge.classList.remove('hidden');
        } else {
            compactTimerBadge.classList.add('hidden');
        }
    }
}

function initTimerAndStopwatch() {
    updateTimerUI();

    // Mode Toggle (Countdown vs Stopwatch)
    if (btnModeCountdown && btnModeStopwatch) {
        btnModeCountdown.addEventListener('click', (e) => {
            e.stopPropagation();
            btnModeCountdown.classList.add('active');
            btnModeStopwatch.classList.remove('active');
            timerCountdownView.classList.add('active');
            timerStopwatchView.classList.remove('active');
        });
        btnModeStopwatch.addEventListener('click', (e) => {
            e.stopPropagation();
            btnModeStopwatch.classList.add('active');
            btnModeCountdown.classList.remove('active');
            timerStopwatchView.classList.add('active');
            timerCountdownView.classList.remove('active');
        });
    }

    // Presets
    timerPresetBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (timerRunning) return;
            timerPresetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const mins = parseInt(btn.dataset.min, 10) || 5;
            timerSeconds = mins * 60;
            timerRemaining = timerSeconds;
            updateTimerUI();
        });
    });

    // Start / Pause Countdown
    if (btnTimerToggle) {
        btnTimerToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (timerRunning) {
                // Pause
                clearInterval(timerInterval);
                timerRunning = false;
                btnTimerToggle.textContent = '▶ Start';
                updateTimerUI();
            } else {
                // Start
                timerRunning = true;
                btnTimerToggle.textContent = '⏸ Pause';
                updateTimerUI();
                timerInterval = setInterval(() => {
                    timerRemaining--;
                    if (timerRemaining <= 0) {
                        clearInterval(timerInterval);
                        timerRunning = false;
                        timerRemaining = 0;
                        btnTimerToggle.textContent = '▶ Start';
                        updateTimerUI();
                        playTimerChime();
                        if (countdownDisplay) countdownDisplay.textContent = '00:00 ✨';
                    } else {
                        updateTimerUI();
                    }
                }, 1000);
            }
        });
    }

    if (btnTimerReset) {
        btnTimerReset.addEventListener('click', (e) => {
            e.stopPropagation();
            clearInterval(timerInterval);
            timerRunning = false;
            timerRemaining = timerSeconds;
            if (btnTimerToggle) btnTimerToggle.textContent = '▶ Start';
            updateTimerUI();
        });
    }

    // Stopwatch Controls
    function formatStopwatch(ms) {
        const totalSec = Math.floor(ms / 1000);
        const m = Math.floor(totalSec / 60);
        const s = totalSec % 60;
        const cs = Math.floor((ms % 1000) / 10);
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
    }

    if (btnSwToggle) {
        let swStartTime = 0;
        btnSwToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (swRunning) {
                // Pause
                clearInterval(swInterval);
                swRunning = false;
                btnSwToggle.textContent = '▶ Start';
            } else {
                // Start
                swRunning = true;
                btnSwToggle.textContent = '⏸ Pause';
                swStartTime = performance.now() - swElapsedMs;
                swInterval = setInterval(() => {
                    swElapsedMs = performance.now() - swStartTime;
                    if (stopwatchDisplay) stopwatchDisplay.textContent = formatStopwatch(swElapsedMs);
                }, 40);
            }
        });
    }

    if (btnSwReset) {
        btnSwReset.addEventListener('click', (e) => {
            e.stopPropagation();
            clearInterval(swInterval);
            swRunning = false;
            swElapsedMs = 0;
            if (btnSwToggle) btnSwToggle.textContent = '▶ Start';
            if (stopwatchDisplay) stopwatchDisplay.textContent = '00:00.00';
        });
    }
}

// =========================================================
// WEATHER WIDGET (Open-Meteo Integration)
// =========================================================
const WEATHER_CITIES = {
    'London': { lat: 51.5074, lon: -0.1278 },
    'New York': { lat: 40.7128, lon: -74.0060 },
    'Tokyo': { lat: 35.6762, lon: 139.6503 },
    'Berlin': { lat: 52.5200, lon: 13.4050 },
    'Paris': { lat: 48.8566, lon: 2.3522 },
    'Istanbul': { lat: 41.0082, lon: 28.9784 }
};

function parseWeatherCode(code) {
    if (code === 0) return { desc: 'Clear Sunny', icon: '☀️' };
    if ([1, 2, 3].includes(code)) return { desc: 'Partly Cloudy', icon: '⛅' };
    if ([45, 48].includes(code)) return { desc: 'Foggy', icon: '🌫️' };
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { desc: 'Rainy', icon: '🌧️' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { desc: 'Snowy', icon: '❄️' };
    if ([95, 96, 99].includes(code)) return { desc: 'Thunderstorm', icon: '⛈️' };
    return { desc: 'Cloudy', icon: '☁️' };
}

async function fetchWeather(city = appSettings.weatherCity || 'London') {
    const coords = WEATHER_CITIES[city] || WEATHER_CITIES['London'];
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        const curr = data.current;
        const info = parseWeatherCode(curr.weather_code);

        if (weatherCityName) weatherCityName.textContent = `📍 ${city}`;
        if (weatherTempVal) weatherTempVal.textContent = `${Math.round(curr.temperature_2m)}°C`;
        if (weatherTempIcon) weatherTempIcon.textContent = info.icon;
        if (weatherDesc) weatherDesc.textContent = info.desc;
        if (weatherWind) weatherWind.textContent = `💨 ${Math.round(curr.wind_speed_10m)} km/h`;
        if (weatherHumidity) weatherHumidity.textContent = `💧 ${Math.round(curr.relative_humidity_2m)}%`;
        if (weatherUpdateTime) {
            weatherUpdateTime.textContent = `Live • ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
        }
    } catch (e) {
        console.warn('Weather fetch error:', e);
    }
}

function initWeatherWidget() {
    fetchWeather(appSettings.weatherCity || 'London');

    if (btnWeatherRefresh) {
        btnWeatherRefresh.addEventListener('click', (e) => {
            e.stopPropagation();
            fetchWeather(appSettings.weatherCity || 'London');
        });
    }

    if (btnWeatherChangeCity) {
        btnWeatherChangeCity.addEventListener('click', (e) => {
            e.stopPropagation();
            const cityNames = Object.keys(WEATHER_CITIES);
            const currentIdx = cityNames.indexOf(appSettings.weatherCity || 'London');
            const nextIdx = (currentIdx + 1) % cityNames.length;
            const nextCity = cityNames[nextIdx];
            appSettings.weatherCity = nextCity;
            window.api.saveSettings(appSettings);
            fetchWeather(nextCity);
        });
    }

    // Refresh weather every 30 minutes
    setInterval(() => {
        fetchWeather(appSettings.weatherCity || 'London');
    }, 1800000);
}

// =========================================================
// SHORTCUTS WIDGET (App Launcher)
// =========================================================
function renderShortcuts() {
    if (!shortcutsGrid) return;
    const customList = appSettings.customShortcuts || [];
    const builtInsHtml = `
        <button class="shortcut-item" data-app="notepad">
            <span class="sh-icon">📝</span><span class="sh-label">Notepad</span>
        </button>
        <button class="shortcut-item" data-app="calc">
            <span class="sh-icon">🧮</span><span class="sh-label">Calculator</span>
        </button>
        <button class="shortcut-item" data-app="cmd">
            <span class="sh-icon">💻</span><span class="sh-label">Terminal</span>
        </button>
        <button class="shortcut-item" data-app="taskmgr">
            <span class="sh-icon">⚙️</span><span class="sh-label">Task Manager</span>
        </button>
        <button class="shortcut-item" data-app="explorer">
            <span class="sh-icon">📁</span><span class="sh-label">File Explorer</span>
        </button>
        <button class="shortcut-item" data-app="browser">
            <span class="sh-icon">🌐</span><span class="sh-label">Browser</span>
        </button>
    `;

    const customsHtml = customList.map((c, i) => `
        <button class="shortcut-item custom-shortcut" data-path="${escapeHtml(c.path)}" data-index="${i}" title="${escapeHtml(c.path)} (Right-click: Remove)">
            <span class="sh-icon">🚀</span><span class="sh-label">${escapeHtml(c.name)}</span>
        </button>
    `).join('');

    shortcutsGrid.innerHTML = builtInsHtml + customsHtml;

    shortcutsGrid.querySelectorAll('.shortcut-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const app = btn.dataset.app;
            const path = btn.dataset.path;
            if (window.api && window.api.launchApp) {
                window.api.launchApp(app || path);
            }
        });
        if (btn.classList.contains('custom-shortcut')) {
            btn.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const idx = parseInt(btn.dataset.index, 10);
                appSettings.customShortcuts.splice(idx, 1);
                window.api.saveSettings(appSettings);
                renderShortcuts();
            });
        }
    });
}

function initShortcutsWidget() {
    renderShortcuts();

    if (btnAddCustomShortcut) {
        btnAddCustomShortcut.addEventListener('click', async (e) => {
            e.stopPropagation();
            const path = await window.api.selectFile({ type: 'all' });
            if (path) {
                const cleanPath = path.replace('file:///', '');
                const fileName = cleanPath.split(/[\\/]/).pop().replace(/\.[^/.]+$/, "");
                appSettings.customShortcuts = appSettings.customShortcuts || [];
                appSettings.customShortcuts.push({
                    path: cleanPath,
                    name: fileName || 'Shortcut'
                });
                window.api.saveSettings(appSettings);
                renderShortcuts();
            }
        });
    }
}

// =========================================================
// CALENDAR WIDGET
// =========================================================
let calCurrentDate = new Date();

function renderCalendar(date = calCurrentDate) {
    if (!calendarDaysGrid || !calMonthYear) return;
    const year = date.getFullYear();
    const month = date.getMonth();

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    calMonthYear.textContent = `${monthNames[month]} ${year}`;

    const today = new Date();
    if (calTodayStr) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        calTodayStr.textContent = today.toLocaleDateString('en-US', options);
    }

    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const prevLastDay = new Date(year, month, 0).getDate();

    let daysHtml = '';
    for (let x = firstDayIndex; x > 0; x--) {
        daysHtml += `<span class="cal-day-cell other-month">${prevLastDay - x + 1}</span>`;
    }
    for (let i = 1; i <= lastDay; i++) {
        const isToday = i === today.getDate() && month === today.getMonth() && year === today.getFullYear();
        daysHtml += `<span class="cal-day-cell ${isToday ? 'today' : ''}">${i}</span>`;
    }
    const nextDays = (7 - ((firstDayIndex + lastDay) % 7)) % 7;
    for (let j = 1; j <= nextDays; j++) {
        daysHtml += `<span class="cal-day-cell other-month">${j}</span>`;
    }
    calendarDaysGrid.innerHTML = daysHtml;
}

function initCalendarWidget() {
    renderCalendar();

    if (btnCalPrev) {
        btnCalPrev.addEventListener('click', (e) => {
            e.stopPropagation();
            calCurrentDate.setMonth(calCurrentDate.getMonth() - 1);
            renderCalendar(calCurrentDate);
        });
    }
    if (btnCalNext) {
        btnCalNext.addEventListener('click', (e) => {
            e.stopPropagation();
            calCurrentDate.setMonth(calCurrentDate.getMonth() + 1);
            renderCalendar(calCurrentDate);
        });
    }
}

// =========================================================
// SYSTEM MONITORING (Battery & Privacy Dots)
// =========================================================
function initSystemMonitoring() {
    if (navigator.getBattery) {
        navigator.getBattery().then(battery => {
            function updateBattery() {
                const level = Math.round(battery.level * 100);
                const isCharging = battery.charging;
                if (batteryPct) batteryPct.textContent = `${level}%`;
                if (batteryIcon) batteryIcon.textContent = isCharging ? '⚡' : (level > 20 ? '🔋' : '🪫');
            }
            updateBattery();
            battery.addEventListener('levelchange', updateBattery);
            battery.addEventListener('chargingchange', updateBattery);
        }).catch(() => {});
    }

    setInterval(async () => {
        if (!window.api || !window.api.getSystemStats) return;
        try {
            const stats = await window.api.getSystemStats();
            if (dotCam) dotCam.classList.toggle('hidden', !stats.camActive);
            if (dotMic) dotMic.classList.toggle('hidden', !stats.micActive);
        } catch (_) {}
    }, 12000);
}

// Initialize Settings and Media Stream
async function init() {
    try {
        const loaded = await window.api.getSettings();
        if (loaded) {
            appSettings = { ...appSettings, ...loaded };
            appSettings.customThemes = appSettings.customThemes || [];
            appSettings.trayFiles = appSettings.trayFiles || [];
            appSettings.customShortcuts = appSettings.customShortcuts || [];

            // Auto-migrate previous customBgUrl into customThemes if list is empty
            if (appSettings.customBgUrl && appSettings.customBgType === 'image' && appSettings.customThemes.length === 0) {
                const name = appSettings.customBgUrl.split(/[\\/]/).pop().replace(/\.[^/.]+$/, "");
                const migrated = {
                    id: 'custom_' + Date.now(),
                    name: name || 'Saved Image',
                    url: appSettings.customBgUrl,
                    palette: appSettings.adaptivePalette || null,
                    createdAt: Date.now()
                };
                appSettings.customThemes.push(migrated);
                appSettings.activeCustomThemeId = migrated.id;
            }

            if (chkHover) chkHover.checked = appSettings.hoverExpand;
            if (chkAutohide) chkAutohide.checked = appSettings.autoHideWhenIdle;
            if (chkAnimEnable) chkAnimEnable.checked = appSettings.animationEnabled ?? true;
            if (chkCompactMascot) chkCompactMascot.checked = appSettings.showMascotInCompact ?? false;
            if (scaleSlider) scaleSlider.value = Math.round((appSettings.scale || 1.0) * 100);
            if (scaleLabel) scaleLabel.textContent = `${scaleSlider ? scaleSlider.value : 100}%`;

            presetButtons.forEach(b => {
                b.classList.toggle('active', b.dataset.preset === appSettings.positionPreset);
            });
        }
    } catch (e) {
        console.error('Settings init error:', e);
    }

    applyThemeAndBackground();
    renderCustomThemesUI();
    updateMarquee();

    // Initialize all DynamicWin widgets
    initWidgetNavigation();
    initFileTray();
    initTimerAndStopwatch();
    initWeatherWidget();
    initShortcutsWidget();
    initCalendarWidget();
    initSystemMonitoring();

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            updateMarquee();
        });
    }

    // Subscribe to backend media updates
    window.api.onMediaUpdate((data) => {
        updateMediaUI(data);
    });

    // Listen for force_reveal when user opens the app or clicks exe again
    if (window.api && window.api.onForceReveal) {
        window.api.onForceReveal(() => {
            island.classList.remove('idle-hidden');
            expandIsland();
            setTimeout(() => {
                if (!isPinned && !isSettingsOpen) {
                    collapseIsland();
                }
            }, 3000);
        });
    }

    // Keep visible for the first 8 seconds on startup so user sees it
    setTimeout(() => {
        isInitialStartup = false;
        updateMediaUI(currentMedia);
    }, 8000);

    // Garbage collection listener for aggressive RAM reclaiming
    if (window.api && window.api.onTriggerGc) {
        window.api.onTriggerGc(() => {
            try {
                if (window.gc) window.gc();
            } catch (_) {}
        });
    }

    startLocalInterpolation();
    setMouseIgnoreState(true);
}

init();
