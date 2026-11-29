const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, shell, dialog, globalShortcut, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, exec } = require('child_process');

// =========================================================
// ULTRA-LOW RAM & LOW-END SYSTEM CHROMIUM OPTIMIZATIONS
// =========================================================
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=96 --optimize_for_size --expose-gc');
app.commandLine.appendSwitch('disable-http-cache');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch('disable-site-isolation-trials');
app.commandLine.appendSwitch('enable-low-end-device-mode');
app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,CalculateNativeWinOcclusion,InterestFeedContentSuggestions');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-breakpad');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('no-zygote');

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (mainWindow) {
            mainWindow.show();
            mainWindow.setAlwaysOnTop(true, 'screen-saver');
            mainWindow.focus();
            if (mainWindow.webContents) {
                mainWindow.webContents.send('force_reveal');
            }
        }
    });
}

let mainWindow = null;
let tray = null;
let pyProcess = null;
let settings = {
    positionPreset: 'top-center',
    customX: null,
    customY: null,
    hoverExpand: true,
    collapseDelay: 60,
    autoHideWhenIdle: false,
    scale: 1.0,
    themeGlow: true,
    themePreset: 'jojo',
    customBgType: 'none',
    customBgUrl: '',
    bgOpacity: 0.85,
    bgBlur: 0,
    customThemes: [],
    activeCustomThemeId: null,
    animationEnabled: true,
    animationPreset: 'bongo-cat',
    customOpenAnimUrl: '',
    customCloseAnimUrl: '',
    showMascotInCompact: false
};

const settingsFilePath = path.join(app.getPath('userData'), 'island_settings.json');

function loadSettings() {
    try {
        if (fs.existsSync(settingsFilePath)) {
            const data = fs.readFileSync(settingsFilePath, 'utf8');
            settings = { ...settings, ...JSON.parse(data) };
        }
    } catch (e) {
        console.error('Failed to load settings:', e);
    }
}

function saveSettings(newSettings) {
    try {
        settings = { ...settings, ...newSettings };
        fs.writeFileSync(settingsFilePath, JSON.stringify(settings, null, 2), 'utf8');
    } catch (e) {
        console.error('Failed to save settings:', e);
    }
}

// Current anchor position (top center of the island)
let anchorX = 0;
let anchorY = 12;

// Window & Island layout constants (extra transparent padding prevents outer shadows/glows from clipping sharply)
const ISLAND_EXPANDED_W = 440;
const ISLAND_EXPANDED_H = 220;
const WINDOW_PAD_X = 36;
const WINDOW_PAD_TOP = 14;
const WINDOW_PAD_BOTTOM = 46;
const WINDOW_BASE_W = ISLAND_EXPANDED_W + WINDOW_PAD_X * 2; // 512
const WINDOW_BASE_H = ISLAND_EXPANDED_H + WINDOW_PAD_TOP + WINDOW_PAD_BOTTOM; // 280

function calculateDefaultPosition(w, h, preset = settings.positionPreset) {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight } = primaryDisplay.workArea;

    let x = 0;
    let y = 2;

    if (preset === 'top-center') {
        x = Math.round((screenWidth - w) / 2);
        y = 2;
    } else if (preset === 'top-left') {
        x = Math.max(0, 30 - WINDOW_PAD_X);
        y = 2;
    } else if (preset === 'top-right') {
        x = screenWidth - w - Math.max(0, 30 - WINDOW_PAD_X);
        y = 2;
    } else if (preset === 'bottom-center') {
        x = Math.round((screenWidth - w) / 2);
        y = screenHeight - h + WINDOW_PAD_BOTTOM - 26;
    } else if (preset === 'custom' && settings.customX !== null && settings.customY !== null) {
        x = Math.round(settings.customX - w / 2);
        y = settings.customY;
    } else {
        x = Math.round((screenWidth - w) / 2);
        y = 2;
    }

    return { x, y };
}

function createMainWindow() {
    loadSettings();

    const initialWidth = Math.round(WINDOW_BASE_W * settings.scale);
    const initialHeight = Math.round(WINDOW_BASE_H * settings.scale);

    const pos = calculateDefaultPosition(initialWidth, initialHeight);
    anchorX = pos.x + initialWidth / 2;
    anchorY = pos.y;

    mainWindow = new BrowserWindow({
        width: initialWidth,
        height: initialHeight,
        x: pos.x,
        y: pos.y,
        transparent: true,
        frame: false,
        icon: path.join(__dirname, 'assets', 'island.ico'),
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        hasShadow: false,
        backgroundColor: '#00000000',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            backgroundThrottling: false,
            webSecurity: false,
            spellcheck: false,
            devTools: false
        }
    });

    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    mainWindow.loadFile('index.html');

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        mainWindow.setAlwaysOnTop(true, 'screen-saver');
        mainWindow.focus();
        registerGlobalHotkeys();
        if (mainWindow.webContents) {
            mainWindow.webContents.send('force_reveal');
        }
    });

    // Handle ignore mouse events
    mainWindow.on('focus', () => {
        mainWindow.setAlwaysOnTop(true, 'screen-saver');
    });

    // Start background media service
    startMediaService();

    createTray();
}

function findPythonPath() {
    const defaultPaths = [
        path.join(__dirname, '.venv', 'Scripts', 'python.exe'),
        path.join(__dirname, 'venv', 'Scripts', 'python.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python313', 'python.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python312', 'python.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python311', 'python.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python310', 'python.exe'),
        'C:\\Program Files\\Python313\\python.exe',
        'C:\\Program Files\\Python312\\python.exe',
        'C:\\Program Files\\Python311\\python.exe',
        'python'
    ];

    for (const p of defaultPaths) {
        if (p === 'python') return 'python';
        if (fs.existsSync(p)) return p;
    }
    return process.platform === 'win32' ? 'python' : 'python3';
}

function startMediaService() {
    const pythonScript = path.join(__dirname, 'backend', 'media_service.py');
    const pyCmd = findPythonPath();
    
    try {
        pyProcess = spawn(pyCmd, ['-u', '-B', pythonScript], {
            cwd: __dirname,
            shell: false,
            windowsHide: true,
            stdio: ['pipe', 'pipe', 'pipe']
        });

        let lineBuffer = '';

        pyProcess.stdout.on('data', (data) => {
            lineBuffer += data.toString('utf8');
            const lines = lineBuffer.split('\n');
            lineBuffer = lines.pop(); // keep last incomplete chunk

            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed && mainWindow && !mainWindow.isDestroyed()) {
                    try {
                        const parsed = JSON.parse(trimmed);
                        mainWindow.webContents.send('media_update', parsed);
                    } catch (err) {
                        // ignore malformed line
                    }
                }
            }
        });

        pyProcess.stderr.on('data', (data) => {
            console.error('Python stderr:', data.toString());
        });

        pyProcess.on('error', (err) => {
            console.error('Python process error:', err);
        });

        pyProcess.on('exit', (code) => {
            console.log('Python process exited with code:', code);
        });
    } catch (e) {
        console.error('Failed to spawn Python media service:', e);
    }
}

function createTray() {
    try {
        // Create a simple 16x16 tray icon programmatically (black pill with white dot)
        const svgIcon = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
                <rect x="1" y="4" width="14" height="8" rx="4" fill="#000000" stroke="#FFFFFF" stroke-width="1.5" />
                <circle cx="8" cy="8" r="2" fill="#30D158" />
            </svg>
        `;
        const iconBuffer = Buffer.from(svgIcon);
        const trayIcon = nativeImage.createFromBuffer(iconBuffer);

        tray = new Tray(trayIcon);
        tray.setToolTip('Windows Dynamic Island');

        const contextMenu = Menu.buildFromTemplate([
            {
                label: 'Dynamic Island (iOS Style)',
                enabled: false
            },
            { type: 'separator' },
            {
                label: 'Reset to Top Center',
                click: () => {
                    settings.positionPreset = 'top-center';
                    settings.customX = null;
                    settings.customY = null;
                    saveSettings(settings);
                    if (mainWindow) {
                        const bounds = mainWindow.getBounds();
                        const pos = calculateDefaultPosition(bounds.width, bounds.height, 'top-center');
                        anchorX = pos.x + bounds.width / 2;
                        anchorY = pos.y;
                        mainWindow.setBounds({ x: pos.x, y: pos.y, width: bounds.width, height: bounds.height });
                    }
                }
            },
            {
                label: 'Toggle Island Visibility',
                click: () => {
                    if (mainWindow) {
                        if (mainWindow.isVisible()) {
                            mainWindow.hide();
                        } else {
                            mainWindow.show();
                        }
                    }
                }
            },
            { type: 'separator' },
            {
                label: 'Quit',
                click: () => {
                    app.quit();
                }
            }
        ]);

        tray.setContextMenu(contextMenu);
    } catch (e) {
        console.error('Tray creation error:', e);
    }
}

// IPC Handlers
ipcMain.on('media_action', (_event, actionData) => {
    if (pyProcess && pyProcess.stdin && !pyProcess.stdin.destroyed) {
        try {
            pyProcess.stdin.write(JSON.stringify(actionData) + '\n');
        } catch (e) {
            console.error('Error writing to Python stdin:', e);
        }
    }
});

ipcMain.on('resize_window', (_event, { width, height, isExpanded }) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    const targetWidth = Math.round(width);
    const targetHeight = Math.round(height);

    const bounds = mainWindow.getBounds();
    if (bounds.width === targetWidth && bounds.height === targetHeight) return;

    // Keep horizontally centered around anchorX
    const newX = Math.round(anchorX - targetWidth / 2);
    const newY = Math.round(anchorY);

    mainWindow.setBounds({
        x: newX,
        y: newY,
        width: targetWidth,
        height: targetHeight
    });
});

let debouncedSaveTimeout = null;
function debouncedSaveSettings(newSettings) {
    settings = { ...settings, ...newSettings };
    if (debouncedSaveTimeout) clearTimeout(debouncedSaveTimeout);
    debouncedSaveTimeout = setTimeout(() => {
        saveSettings(settings);
        debouncedSaveTimeout = null;
    }, 400);
}

ipcMain.on('set_window_pos', (_event, { x, y }) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    
    const bounds = mainWindow.getBounds();
    anchorX = x + bounds.width / 2;
    anchorY = y;

    debouncedSaveSettings({
        positionPreset: 'custom',
        customX: anchorX,
        customY: anchorY
    });

    mainWindow.setPosition(Math.round(x), Math.round(y));
});

ipcMain.handle('get_window_pos', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return { x: 0, y: 0 };
    return mainWindow.getBounds();
});

ipcMain.handle('get_screen_bounds', () => {
    const primary = screen.getPrimaryDisplay();
    return primary.workArea;
});

ipcMain.on('reset_position', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    settings.positionPreset = 'top-center';
    settings.customX = null;
    settings.customY = null;
    saveSettings(settings);

    const bounds = mainWindow.getBounds();
    const pos = calculateDefaultPosition(bounds.width, bounds.height, 'top-center');
    anchorX = pos.x + bounds.width / 2;
    anchorY = pos.y;
    mainWindow.setBounds({ x: pos.x, y: pos.y, width: bounds.width, height: bounds.height });
});

ipcMain.on('save_settings', (_event, newSettings) => {
    saveSettings(newSettings);
});

ipcMain.handle('get_settings', () => {
    return settings;
});

ipcMain.on('set_ignore_mouse_events', (_event, { ignore, options }) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setIgnoreMouseEvents(ignore, options || {});
    }
});

ipcMain.on('open_external', (_event, url) => {
    shell.openExternal(url);
});

ipcMain.handle('select_file', async (_event, options) => {
    if (!mainWindow || mainWindow.isDestroyed()) return null;
    const filters = [];
    const type = options?.type || 'all';
    if (type === 'image') {
        filters.push({ name: 'Images & GIFs', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] });
    } else if (type === 'video') {
        filters.push({ name: 'Video Files', extensions: ['mp4', 'webm', 'ogg'] });
    } else if (type === 'animation') {
        filters.push({ name: 'Animations & Images', extensions: ['gif', 'webp', 'mp4', 'webm', 'png', 'jpg', 'jpeg'] });
    } else {
        filters.push({ name: 'All Media Files', extensions: ['gif', 'webp', 'png', 'jpg', 'jpeg', 'mp4', 'webm'] });
    }

    try {
        const res = await dialog.showOpenDialog(mainWindow, {
            properties: ['openFile'],
            filters
        });

        if (!res.canceled && res.filePaths && res.filePaths.length > 0) {
            const filePath = res.filePaths[0];
            return 'file:///' + filePath.replace(/\\/g, '/');
        }
    } catch (e) {
        console.error('File dialog error:', e);
    }
    return null;
});

// Hardware / OS Cursor polling to guarantee 100% reliable collapse detection
let cursorTrackerInterval = null;
let isIslandExpanded = false;

function startCursorTracker() {
    if (cursorTrackerInterval) return;
    cursorTrackerInterval = setInterval(() => {
        if (!mainWindow || mainWindow.isDestroyed() || !isIslandExpanded) {
            stopCursorTracker();
            return;
        }

        const cursor = screen.getCursorScreenPoint();
        const bounds = mainWindow.getBounds();

        // Check against the actual expanded island rect inside the transparent shadow padding
        const padX = Math.round(WINDOW_PAD_X * settings.scale);
        const padTop = Math.round(WINDOW_PAD_TOP * settings.scale);
        const islandW = Math.round(ISLAND_EXPANDED_W * settings.scale);
        const islandH = Math.round(ISLAND_EXPANDED_H * settings.scale);
        const left = bounds.x + padX - 4;
        const right = bounds.x + padX + islandW + 4;
        const top = bounds.y + padTop - 4;
        const bottom = bounds.y + padTop + islandH + 4;

        const isOutside = (
            cursor.x < left ||
            cursor.x >= right ||
            cursor.y < top ||
            cursor.y >= bottom
        );

        if (isOutside && mainWindow.webContents) {
            mainWindow.webContents.send('cursor_outside');
        }
    }, 100);
}

function stopCursorTracker() {
    if (cursorTrackerInterval) {
        clearInterval(cursorTrackerInterval);
        cursorTrackerInterval = null;
    }
}

// Active RAM trimming to keep memory footprint minimal without wiping HTTP album-art cache
function trimMemory() {
    try {
        if (global.gc) {
            global.gc();
        }
        if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents) {
            mainWindow.webContents.send('trigger_gc');
        }
    } catch (_) {}
}

ipcMain.on('set_island_expanded_state', (_event, expanded) => {
    isIslandExpanded = !!expanded;
    if (isIslandExpanded) {
        startCursorTracker();
    } else {
        stopCursorTracker();
        // Give 1.2s for collapse transition to settle, then reclaim memory
        setTimeout(trimMemory, 1200);
    }
});

// Periodic memory reclamation every 90 seconds when island is resting in compact mode
setInterval(() => {
    if (!isIslandExpanded) {
        trimMemory();
    }
}, 90000);

let isCamActive = false;
let isMicActive = false;
let lastDeviceCheckTime = 0;

function checkDeviceUsage() {
    if (process.platform !== 'win32') return;
    const now = Date.now();
    if (now - lastDeviceCheckTime < 10000) return;
    lastDeviceCheckTime = now;

    try {
        exec('reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\webcam\\NonPackaged" /s /v LastUsedTimeStop', { timeout: 1500, windowsHide: true }, (err, stdout) => {
            if (!err && stdout) {
                isCamActive = stdout.includes('0x0');
            }
        });
        exec('reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone\\NonPackaged" /s /v LastUsedTimeStop', { timeout: 1500, windowsHide: true }, (err, stdout) => {
            if (!err && stdout) {
                isMicActive = stdout.includes('0x0');
            }
        });
    } catch (_) {}
}
setInterval(checkDeviceUsage, 15000);

function toggleIslandVisibility() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isVisible()) {
        mainWindow.hide();
    } else {
        mainWindow.show();
        mainWindow.setAlwaysOnTop(true, 'screen-saver');
        mainWindow.focus();
        if (mainWindow.webContents) {
            mainWindow.webContents.send('force_reveal');
        }
    }
}

function registerGlobalHotkeys() {
    try {
        // Register DynamicWin style hotkeys: Ctrl+Alt+Space and Ctrl+Shift+Space
        globalShortcut.register('CommandOrControl+Alt+Space', toggleIslandVisibility);
        globalShortcut.register('CommandOrControl+Shift+Space', toggleIslandVisibility);
    } catch (e) {
        console.warn('Failed to register global hotkey:', e);
    }
}

// IPC Handlers for System Stats, App Launcher, File Tray & Shortcuts
ipcMain.on('toggle_visibility', () => {
    toggleIslandVisibility();
});

ipcMain.handle('get_system_stats', () => {
    return {
        camActive: isCamActive,
        micActive: isMicActive
    };
});

ipcMain.on('start_drag', (event, filePath) => {
    if (!filePath || !fs.existsSync(filePath)) return;
    try {
        event.sender.startDrag({
            file: filePath,
            icon: path.join(__dirname, 'assets', 'island.ico')
        });
    } catch (e) {
        console.error('startDrag error:', e);
    }
});

ipcMain.handle('open_path', async (_event, filePath) => {
    if (!filePath) return false;
    try {
        await shell.openPath(filePath);
        return true;
    } catch (e) {
        return false;
    }
});

ipcMain.handle('show_in_folder', async (_event, filePath) => {
    if (!filePath) return false;
    try {
        shell.showItemInFolder(filePath);
        return true;
    } catch (e) {
        return false;
    }
});

ipcMain.handle('copy_to_clipboard', (_event, text) => {
    if (text) {
        clipboard.writeText(text);
        return true;
    }
    return false;
});

ipcMain.handle('launch_app', async (_event, target) => {
    try {
        if (target === 'notepad') spawn('notepad.exe', [], { detached: true });
        else if (target === 'calc') spawn('calc.exe', [], { detached: true });
        else if (target === 'cmd') spawn('cmd.exe', ['/c', 'start'], { detached: true, shell: true });
        else if (target === 'powershell') spawn('powershell.exe', ['-NoExit'], { detached: true, shell: true });
        else if (target === 'taskmgr') spawn('taskmgr.exe', [], { detached: true });
        else if (target === 'explorer') spawn('explorer.exe', [], { detached: true });
        else if (target === 'browser') shell.openExternal('https://www.google.com');
        else if (fs.existsSync(target)) {
            shell.openPath(target);
        } else {
            spawn(target, [], { detached: true, shell: true });
        }
        return true;
    } catch (e) {
        console.error('Launch app error:', e);
        return false;
    }
});

ipcMain.on('quit_app', () => {
    stopCursorTracker();
    globalShortcut.unregisterAll();
    app.quit();
});

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
    globalShortcut.unregisterAll();
    if (pyProcess) {
        try {
            pyProcess.kill();
        } catch (e) {}
    }
});
