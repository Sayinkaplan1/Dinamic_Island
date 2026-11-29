<p align="right">
  🇹🇷 <a href="README.md">Türkçe</a> | 🇬🇧 <strong>English</strong>
</p>

# 🏝️ Dynamic Island for Windows

A sleek, fluid, themeable **Dynamic Island** desktop companion for Windows 10 / 11 inspired by the iPhone 14/15/16 Pro Dynamic Island, macOS NotchNook, and [DynamicWin](https://github.com/FlorianButz/DynamicWin).

---

## ⚡ One-Click Setup

> **Requirements:** [Node.js](https://nodejs.org) and [Python 3](https://www.python.org/downloads/) installed on your system.

1. Click the green **Code → Download ZIP** button at the top right and extract the archive.
2. Double-click **`Kurulum.bat`** inside the extracted folder.
   - Automatically installs Electron and the Python media dependencies into an isolated `.venv` and launches Dynamic Island immediately.
3. For future launches, simply double-click **`start.bat`**.

---

## ✨ Features

### 🎵 1. Automatic Media Integration & Verified Cover Art
- **Universal Media Detection**: Automatically syncs with Spotify, YouTube, YouTube Music, Apple Music, Deezer, Opera GX, Google Chrome, Microsoft Edge, and all Windows SMTC media sessions.
- **Smart Cover Verification**: Prioritizes the player's native SMTC artwork; when unavailable, queries iTunes and Deezer in parallel with strict artist/title validation so wrong covers are rejected, then caches results locally for instant loads.
- **Smooth Marquee & Live Visualizer**: Seamless scrolling text for long track/artist names and real-time animated equalizer bars.
- **Full Playback Control**: Previous, Play/Pause, Next, interactive timeline scrubber, system volume slider, and mute toggle.

### 📁 2. File Tray / Shelf
- **Drag & Drop Shelf**: Drag files from your desktop or folders onto the island to keep them handy in a temporary tray.
- **Drag-Out Support**: Drag stored files directly out into Discord, WhatsApp, browsers, or folders.
- **Quick Actions**: Open with one click, reveal in Explorer, copy file path, or clear the tray.

### ⏱️ 3. Timer & Stopwatch Widget
- Quick countdown presets (1m, 5m, 15m, 25m Pomodoro), live countdown pill indicator in compact mode, melodic completion alert, and millisecond stopwatch.

### 🌤️ 4. Live Weather Widget
- API-key-free Open-Meteo integration showing live temperature (°C), wind speed, humidity, weather icons, and one-click city switching.

### 🚀 5. Quick App Launcher & Mini Calendar
- Built-in Windows tool shortcuts plus custom `.exe`/file shortcuts alongside a clean monthly mini calendar.

### 📊 6. Compact Status Indicators & Hotkeys
- **Battery & Power**: Real-time battery percentage and charging indicator.
- **Privacy Dots**: Live microphone (🟠) and camera (🟢) usage indicators.
- **Global Hotkey**: Press `Ctrl + Alt + Space` or `Ctrl + Shift + Space` from any app to instantly show or hide the island.

### 🎨 7. Rich Themes & Custom Backgrounds
- **Built-in Themes**: Dio vs Jotaro, Hinokami Kagura, OLED Black, Frosted Glass, Cyberpunk Neon, Sakura Glow, and Aurora.
- **Custom Media Backgrounds**: Set your own image or `.mp4`/`.webm` video as the island background with automatic adaptive neon frame coloring.

---

## 🛠️ Manual Setup for Developers

```bash
git clone https://github.com/Sayinkaplan1/Dinamic_Island.git
cd Dinamic_Island
npm install
pip install -r backend/requirements.txt
npm start
```
