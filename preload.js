const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    onMediaUpdate: (callback) => {
        ipcRenderer.on('media_update', (_event, data) => callback(data));
    },
    onForceReveal: (callback) => {
        ipcRenderer.on('force_reveal', () => callback());
    },
    sendMediaAction: (action, payload = {}) => {
        ipcRenderer.send('media_action', { action, ...payload });
    },
    resizeWindow: (dimensions) => {
        ipcRenderer.send('resize_window', dimensions);
    },
    setWindowPosition: (x, y) => {
        ipcRenderer.send('set_window_pos', { x, y });
    },
    getWindowPosition: () => {
        return ipcRenderer.invoke('get_window_pos');
    },
    getScreenBounds: () => {
        return ipcRenderer.invoke('get_screen_bounds');
    },
    resetPosition: () => {
        ipcRenderer.send('reset_position');
    },
    saveSettings: (settings) => {
        ipcRenderer.send('save_settings', settings);
    },
    getSettings: () => {
        return ipcRenderer.invoke('get_settings');
    },
    setIgnoreMouseEvents: (ignore, options) => {
        ipcRenderer.send('set_ignore_mouse_events', { ignore, options });
    },
    openExternal: (url) => {
        ipcRenderer.send('open_external', url);
    },
    selectFile: (options) => {
        return ipcRenderer.invoke('select_file', options);
    },
    quitApp: () => {
        ipcRenderer.send('quit_app');
    },
    setIslandExpandedState: (isExpanded) => {
        ipcRenderer.send('set_island_expanded_state', isExpanded);
    },
    onCursorOutside: (callback) => {
        ipcRenderer.on('cursor_outside', () => callback());
    },
    startDrag: (filePath) => {
        ipcRenderer.send('start_drag', filePath);
    },
    openPath: (filePath) => {
        return ipcRenderer.invoke('open_path', filePath);
    },
    showInFolder: (filePath) => {
        return ipcRenderer.invoke('show_in_folder', filePath);
    },
    copyToClipboard: (text) => {
        return ipcRenderer.invoke('copy_to_clipboard', text);
    },
    launchApp: (target) => {
        return ipcRenderer.invoke('launch_app', target);
    },
    getSystemStats: () => {
        return ipcRenderer.invoke('get_system_stats');
    },
    toggleVisibility: () => {
        ipcRenderer.send('toggle_visibility');
    },
    onTriggerGc: (callback) => {
        ipcRenderer.on('trigger_gc', () => callback());
    }
});
