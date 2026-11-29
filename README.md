<p align="right">
  🇹🇷 <strong>Türkçe</strong> | 🇬🇧 <a href="README.en.md">English</a>
</p>

# 🏝️ Windows İçin Dinamik Ada (Dynamic Island)

Windows 10 / 11 için iPhone 14/15/16 Pro serisindeki Dinamik Ada'dan, macOS NotchNook ve [DynamicWin](https://github.com/FlorianButz/DynamicWin) projelerinden ilham alan; akıcı animasyonlu, tema destekli **Dinamik Ada (Dynamic Island)** uygulaması.

---

## ⚡ Tek Tıkla Kurulum

> **Gereksinimler:** Bilgisayarınızda [Node.js](https://nodejs.org) ve [Python 3](https://www.python.org/downloads/) kurulu olmalıdır.

1. Sağ üstteki yeşil **Code → Download ZIP** butonuna tıklayıp projeyi indirin ve klasöre çıkarın.
2. Klasördeki **`Kurulum.bat`** dosyasına çift tıklayın.
   - Electron ve Python medya paketlerini (izole `.venv` içine) otomatik kurar ve uygulamayı anında başlatır.
3. Sonraki kullanımlarda doğrudan **`start.bat`** dosyasına çift tıklayarak açabilirsiniz.

---

## ✨ Özellikler

### 🎵 1. Otomatik Medya & Doğrulanmış Kapak Sistemi
- **Tüm Medya Oturumları**: Spotify, YouTube, YouTube Music, Apple Music, Deezer, Opera GX, Google Chrome, Microsoft Edge ve tüm Windows medya oynatıcılarını otomatik algılar.
- **Akıllı Kapak Doğrulama**: Öncelikle oynatıcının gerçek SMTC kapağını kullanır; kapak gelmezse iTunes ve Deezer API'lerini paralel tarayıp sanatçı/şarkı eşleşmesini doğrulayarak hızlıca doğru kapağı getirir ve kalıcı önbelleğe alır.
- **Akıllı Marquee & Canlı Visualizer**: Uzun parça/sanatçı isimlerinde kesintisiz kayan yazı ve müzikle senkronize equalizer çubukları.
- **Tam Kontrol**: Önceki, Oynat/Durdur, Sonraki, ilerleme çubuğu, sistem ses kaydırıcısı ve sessize alma.

### 📁 2. Dosya Tepsisi (File Tray / Shelf)
- **Sürükle & Bırak Rafı**: Masaüstünden veya klasörlerden dosyaları adanın üzerine sürükleyip bırakarak geçici rafa ekleyin.
- **Dışarı Sürükleme (Drag-Out)**: Tepsideki dosyaları doğrudan Discord, WhatsApp, tarayıcı veya klasörlere geri sürükleyin.
- **Hızlı İşlemler**: Tek tıkla aç, klasörde göster, dosya yolunu panoya kopyala veya temizle.

### ⏱️ 3. Zamanlayıcı & Kronometre (Timer Widget)
- 1 dk, 5 dk, 15 dk ve 25 dk (Pomodoro) hazır geri sayım seçenekleri, kompakt modda canlı geri sayım göstergesi ve milisaniyeli kronometre.

### 🌤️ 4. Canlı Hava Durumu (Weather Widget)
- Open-Meteo üzerinden API anahtarı gerektirmeden anlık sıcaklık (°C), rüzgar hızı, nem oranı ve tek tıkla şehir değiştirme.

### 🚀 5. Hızlı Uygulama Başlatıcı & Mini Takvim
- Sık kullanılan Windows araçları veya kendi seçeceğiniz `.exe`/dosya kısayolları ile ay/gün bazlı mini takvim.

### 📊 6. Kompakt Durum Göstergeleri & Kısayollar
- **Pil & Güç Durumu**: Gerçek zamanlı pil yüzdesi ve şarj göstergesi.
- **Gizlilik Noktaları**: Mikrofon (🟠) ve kamera (🟢) kullanım göstergeleri.
- **Global Kısayol**: `Ctrl + Alt + Space` veya `Ctrl + Shift + Space` ile adayı her uygulamadan anında gizleyip gösterin.

### 🎨 7. Temalar & Özel Arka Planlar
- **Hazır Temalar**: Dio vs Jotaro, Hinokami Kagura, OLED Siyah, Buzlu Cam, Cyberpunk Neon, Sakura Glow, Aurora.
- **Özel Medya Arka Planı**: Kendi görselinizi veya `.mp4`/`.webm` videonuzu ada arka planı yapabilme ve otomatik uyarlanabilir neon çerçeve rengi.

---

## 🛠️ Geliştiriciler İçin Manuel Kurulum

```bash
git clone https://github.com/Sayinkaplan1/Dinamic_Island.git
cd Dinamic_Island
npm install
pip install -r backend/requirements.txt
npm start
```
