import sys
import os
import json
import asyncio
import base64
import hashlib
import queue
import threading
import tempfile
import time
import re
import unicodedata
import urllib.request
import urllib.parse
import traceback
from concurrent.futures import ThreadPoolExecutor, as_completed

# Ensure stdout/stderr unbuffered UTF-8
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
sys.stderr.reconfigure(encoding='utf-8')

import gc

# Audio utilities for volume control
try:
    import pycaw.pycaw as pycaw_module
    AUDIO_AVAILABLE = True
except Exception as e:
    sys.stderr.write(f"Pycaw import error: {e}\n")
    AUDIO_AVAILABLE = False

# WinRT Media Control
try:
    from winsdk.windows.media.control import (
        GlobalSystemMediaTransportControlsSessionManager as SMTCManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus as PlaybackStatus
    )
    from winsdk.windows.storage.streams import DataReader
    WINRT_AVAILABLE = True
except Exception as e:
    sys.stderr.write(f"Winsdk WinRT import error: {e}\n")
    WINRT_AVAILABLE = False

class AudioController:
    def __init__(self):
        self.endpoint = None
        self._init_endpoint()

    def _init_endpoint(self):
        if not AUDIO_AVAILABLE:
            return
        try:
            device = pycaw_module.AudioUtilities.GetSpeakers()
            if device and hasattr(device, 'EndpointVolume'):
                self.endpoint = device.EndpointVolume
        except Exception as e:
            sys.stderr.write(f"Init audio endpoint error: {e}\n")
            self.endpoint = None

    def get_volume(self):
        if not self.endpoint:
            self._init_endpoint()
        if not self.endpoint:
            return 0.5, False
        try:
            vol = self.endpoint.GetMasterVolumeLevelScalar()
            muted = bool(self.endpoint.GetMute())
            return float(vol), muted
        except Exception:
            self._init_endpoint()
            return 0.5, False

    def set_volume(self, scalar):
        if not self.endpoint:
            self._init_endpoint()
        if not self.endpoint:
            return
        try:
            scalar = max(0.0, min(1.0, float(scalar)))
            self.endpoint.SetMasterVolumeLevelScalar(scalar, None)
        except Exception as e:
            sys.stderr.write(f"Set volume error: {e}\n")

    def toggle_mute(self):
        if not self.endpoint:
            self._init_endpoint()
        if not self.endpoint:
            return
        try:
            cur = self.endpoint.GetMute()
            self.endpoint.SetMute(0 if cur else 1, None)
        except Exception as e:
            sys.stderr.write(f"Toggle mute error: {e}\n")

audio_ctrl = AudioController()

def prettify_source_app(raw_id, title=""):
    raw_lower = (raw_id or "").lower()
    title_lower = (title or "").lower()

    if "spotify" in raw_lower:
        return "Spotify"
    if "applemusic" in raw_lower or "itunes" in raw_lower:
        return "Apple Music"
    if "tidal" in raw_lower:
        return "Tidal"
    if "deezer" in raw_lower:
        return "Deezer"
    if "vlc" in raw_lower:
        return "VLC Player"
    
    # Browser media
    if "music.youtube" in title_lower or "youtube music" in title_lower:
        return "YouTube Music"
    if "youtube" in title_lower or "youtu.be" in title_lower:
        return "YouTube"
    if "operagx" in raw_lower:
        return "Opera GX"
    if "opera" in raw_lower:
        return "Opera"
    if "chrome" in raw_lower:
        return "Google Chrome"
    if "msedge" in raw_lower or "edge" in raw_lower:
        return "Microsoft Edge"
    if "firefox" in raw_lower:
        return "Firefox"
    if "brave" in raw_lower:
        return "Brave"

    name = raw_id.split(".")[-1] if "." in raw_id else raw_id
    name = name.replace(".exe", "").capitalize()
    return name or "Media Player"

def normalize_text(text):
    """Normalize text for accurate cross-language (including Turkish) comparison."""
    if not text:
        return ""
    # Handle Turkish dotted/dotless I before lowercasing
    s = text.replace("İ", "i").replace("I", "i").replace("ı", "i").lower()
    # Decompose unicode accents/diacritics and strip combining marks
    s = unicodedata.normalize("NFKD", s)
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    return s.strip()

def extract_words(text):
    """Extract normalized alphanumeric words."""
    norm = normalize_text(text)
    return set(re.findall(r'[a-z0-9]+', norm))

def clean_artist_title_pair(artist, title):
    """Clean and normalize browser/YouTube artist and title strings."""
    a = (artist or "").strip()
    t = (title or "").strip()

    # Remove YouTube auto-generated channel suffix ("Artist - Topic")
    a = re.sub(r'\s*-\s*topic$', '', a, flags=re.I).strip()

    # If artist contains title separated by bullet/dash (e.g. Opera GX/YouTube "UZI • NEON" with title "NEON")
    if a and t:
        t_norm = normalize_text(t)
        for sep in [" • ", " · ", " - ", " – ", " — ", " | "]:
            if sep in a:
                parts = a.split(sep, 1)
                if normalize_text(parts[1]) == t_norm:
                    a = parts[0].strip()
                    break

    # Smart title / artist separation for web players when artist is missing
    if not a and t:
        for sep in [" - ", " – ", " — ", " • ", " · ", " | "]:
            if sep in t:
                parts = t.split(sep, 1)
                if parts[0].strip() and parts[1].strip():
                    a = parts[0].strip()
                    t = parts[1].strip()
                    break

    return a, t

def clean_track_query(artist, title):
    """Clean track artist and title from YouTube tags, symbols, and duplicates for API search."""
    a, t = clean_artist_title_pair(artist, title)

    # Strip YouTube / music video tags in brackets/parentheses
    t = re.sub(
        r'[\(\[\{][^\)\]\}]*?(official|video|music video|lyric|lyrics|audio|remaster|hd|4k|8k|mv|visualizer|clip|prod\.?|ft\.?|feat\.?|live|slowed|reverb|sped up)[^\)\]\}]*?[\)\]\}]',
        '',
        t,
        flags=re.I
    )
    # Strip trailing "feat. ..." or "ft. ..." outside brackets
    t = re.sub(r'\s+(feat\.?|ft\.?)\s+.*$', '', t, flags=re.I)

    # If title redundantly starts with artist name (e.g. artist="UZI", title="UZI - NEON")
    if a and t:
        a_norm = normalize_text(a)
        t_norm = normalize_text(t)
        if a_norm and t_norm.startswith(a_norm) and len(t) > len(a):
            stripped = re.sub(r'^' + re.escape(a) + r'\s*[-–—•·|:]\s*', '', t, flags=re.I).strip()
            if stripped:
                t = stripped

    # Remove punctuation/symbols that confuse iTunes/Deezer search parsers
    a = re.sub(r'[•·|★☆✓✔~]+', ' ', a)
    t = re.sub(r'[•·|★☆✓✔~]+', ' ', t)
    a = re.sub(r'\s+', ' ', a).strip()
    t = re.sub(r'\s+', ' ', t).strip()

    return a, t

def score_artwork_candidate(target_art, target_tit, cand_art, cand_tit, cand_alb=""):
    """Score an API search result against target artist/title. Returns 0 if unrelated."""
    t_art_norm = normalize_text(target_art)
    t_tit_norm = normalize_text(target_tit)
    c_art_norm = normalize_text(cand_art)
    c_tit_norm = normalize_text(cand_tit)
    c_alb_norm = normalize_text(cand_alb)

    # Strip parenthetical suffixes from candidate title/album for cleaner exact matching
    c_tit_clean = normalize_text(re.sub(r'[\(\[\{].*?[\)\]\}]', '', cand_tit or ''))
    c_alb_clean = normalize_text(re.sub(r'[\(\[\{].*?[\)\]\}]', '', cand_alb or ''))
    c_alb_clean = re.sub(r'\s*-\s*(ep|single|deluxe)$', '', c_alb_clean).strip()

    t_art_words = extract_words(target_art)
    t_tit_words = extract_words(target_tit)
    c_art_words = extract_words(cand_art)
    c_tit_words = extract_words(cand_tit)
    c_alb_words = extract_words(cand_alb)

    art_overlap = t_art_words & c_art_words
    tit_overlap = t_tit_words & c_tit_words
    alb_overlap = t_tit_words & c_alb_words
    tit_or_alb_overlap = tit_overlap | alb_overlap

    # STRICT REJECTION 1: If artist was given, candidate artist MUST match
    if t_art_words:
        art_substring_match = (len(t_art_norm) >= 3 and (t_art_norm in c_art_norm or c_art_norm in t_art_norm))
        if not art_overlap and not art_substring_match:
            return 0

    # STRICT REJECTION 2: If title was given, candidate title or album MUST match
    if t_tit_words:
        tit_substring_match = (len(t_tit_norm) >= 3 and (t_tit_norm in c_tit_norm or t_tit_norm in c_alb_norm))
        if not tit_or_alb_overlap and not tit_substring_match:
            return 0

    score = 0

    # Artist scoring (max 60)
    if t_art_words:
        if t_art_norm == c_art_norm:
            score += 60
        elif art_overlap:
            recall = len(art_overlap) / len(t_art_words)
            precision = len(art_overlap) / max(1, len(c_art_words))
            # Penalize extra artist words (e.g. "UZI" vs "Lil Uzi Vert")
            score += int(45 * (0.6 * recall + 0.4 * precision))
        elif t_art_norm in c_art_norm or c_art_norm in t_art_norm:
            score += 25

    # Title / Album scoring (max 60)
    if t_tit_words:
        if t_tit_norm == c_tit_norm or (c_tit_clean and t_tit_norm == c_tit_clean):
            score += 60
        elif t_tit_norm == c_alb_norm or (c_alb_clean and t_tit_norm == c_alb_clean):
            score += 48
        elif tit_overlap:
            recall = len(tit_overlap) / len(t_tit_words)
            precision = len(tit_overlap) / max(1, len(c_tit_words))
            score += int(45 * (0.65 * recall + 0.35 * precision))
        elif alb_overlap:
            recall = len(alb_overlap) / len(t_tit_words)
            score += int(35 * recall)
        elif t_tit_norm in c_tit_norm:
            score += 30

    # When artist is missing, require a strong title match so random YouTube video titles don't pull random covers
    if not t_art_words:
        if len(t_tit_words) == 0:
            return 0
        tit_recall = len(tit_overlap) / len(t_tit_words)
        if tit_recall < 0.75 and t_tit_norm != c_tit_clean:
            return 0

    return score

# Persistent + In-Memory Artwork Cache (up to 150 entries, instant load for repeat tracks)
ART_CACHE_FILE = os.path.join(tempfile.gettempdir(), "dynamic_island_art_cache.json")
art_cache = {}
art_cache_lock = threading.Lock()
pending_art_queries = set()
_art_executor = ThreadPoolExecutor(max_workers=4)

def _load_art_cache():
    try:
        if os.path.exists(ART_CACHE_FILE):
            with open(ART_CACHE_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    for k, v in list(data.items())[-150:]:
                        if isinstance(k, str) and isinstance(v, str) and v.startswith("http"):
                            art_cache[k] = v
    except Exception:
        pass

def _save_art_cache_async():
    def _save():
        try:
            with art_cache_lock:
                http_only = {k: v for k, v in art_cache.items() if isinstance(v, str) and v.startswith("http")}
            with open(ART_CACHE_FILE, "w", encoding="utf-8") as f:
                json.dump(http_only, f, ensure_ascii=False)
        except Exception:
            pass
    _art_executor.submit(_save)

_load_art_cache()

def cache_art_url(track_key, url):
    if not track_key or not url:
        return
    with art_cache_lock:
        if len(art_cache) > 150:
            try:
                oldest = next(iter(art_cache))
                del art_cache[oldest]
            except Exception:
                art_cache.clear()
        art_cache[track_key] = url
    if url.startswith("http"):
        _save_art_cache_async()

def _query_itunes(encoded, clean_art, clean_tit):
    best_score = 0
    best_url = ""
    try:
        itunes_url = f"https://itunes.apple.com/search?term={encoded}&entity=song&limit=6"
        req = urllib.request.Request(itunes_url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
        with urllib.request.urlopen(req, timeout=2.2) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            for item in data.get("results", []):
                art_100 = item.get("artworkUrl100", "")
                if not art_100:
                    continue
                sc = score_artwork_candidate(
                    clean_art,
                    clean_tit,
                    item.get("artistName", ""),
                    item.get("trackName", ""),
                    item.get("collectionName", "")
                )
                if sc > best_score:
                    best_score = sc
                    best_url = art_100.replace("100x100bb", "500x500bb")
    except Exception:
        pass
    return best_score, best_url

def _query_deezer(encoded, clean_art, clean_tit):
    best_score = 0
    best_url = ""
    try:
        deezer_url = f"https://api.deezer.com/search?q={encoded}&limit=6"
        req = urllib.request.Request(deezer_url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
        with urllib.request.urlopen(req, timeout=2.2) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            for item in data.get("data", []):
                album = item.get("album", {}) or {}
                art_url = album.get("cover_big") or album.get("cover_medium") or ""
                if not art_url:
                    continue
                sc = score_artwork_candidate(
                    clean_art,
                    clean_tit,
                    (item.get("artist") or {}).get("name", ""),
                    item.get("title", ""),
                    album.get("title", "")
                )
                if sc > best_score:
                    best_score = sc
                    best_url = art_url
    except Exception:
        pass
    return best_score, best_url

def fetch_online_cover_art(artist, title, track_key, on_art_found):
    """Parallel background fetch of album cover art from iTunes & Deezer with instant exact-match delivery."""
    if track_key in pending_art_queries or not title or title == "Unknown Track":
        return
    pending_art_queries.add(track_key)

    def _worker():
        try:
            clean_art, clean_tit = clean_track_query(artist, title)
            if clean_art and clean_tit and normalize_text(clean_art) != normalize_text(clean_tit):
                query = f"{clean_art} {clean_tit}".strip()
            else:
                query = (clean_tit or clean_art).strip()

            if not query:
                return

            encoded = urllib.parse.quote_plus(query)
            min_threshold = 65 if (clean_art and clean_tit) else 55
            best_score = 0
            best_url = ""
            delivered = False

            # Query iTunes and Deezer IN PARALLEL so whichever finishes fastest delivers immediately
            f_deezer = _art_executor.submit(_query_deezer, encoded, clean_art, clean_tit)
            f_itunes = _art_executor.submit(_query_itunes, encoded, clean_art, clean_tit)

            for fut in as_completed([f_deezer, f_itunes]):
                try:
                    sc, url = fut.result()
                    if url and sc > best_score:
                        best_score = sc
                        best_url = url
                        # If the first responder is an exact artist+title match, push immediately!
                        if best_score >= 110:
                            cache_art_url(track_key, best_url)
                            on_art_found(track_key, best_url)
                            delivered = True
                            break
                except Exception:
                    pass

            if not delivered and best_url and best_score >= min_threshold:
                cache_art_url(track_key, best_url)
                on_art_found(track_key, best_url)

        except Exception as e:
            sys.stderr.write(f"Online art fetch error: {e}\n")
        finally:
            pending_art_queries.discard(track_key)

    t = threading.Thread(target=_worker, daemon=True)
    t.start()

async def read_smtc_thumbnail(thumb_ref):
    """Safely read SMTC thumbnail stream with snappy 0.8s timeout so slow browsers never stall updates."""
    if not thumb_ref:
        return ""
    stream = None
    reader = None
    try:
        async def _read():
            nonlocal stream, reader
            stream = await thumb_ref.open_read_async()
            if not stream or stream.size == 0:
                return ""
            size = stream.size
            if size > 6 * 1024 * 1024:
                return ""
            
            reader = DataReader(stream)
            await reader.load_async(size)
            buf = bytearray(size)
            reader.read_bytes(buf)

            # Use short MD5 hash for filename stability (prevents Chromium image cache proliferation)
            thumb_hash = hashlib.md5(buf).hexdigest()[:10]
            thumb_file = os.path.join(tempfile.gettempdir(), f"dynamic_island_cover_{thumb_hash}.jpg")

            if not os.path.exists(thumb_file):
                with open(thumb_file, "wb") as f:
                    f.write(buf)

            return "file:///" + thumb_file.replace("\\", "/")

        return await asyncio.wait_for(_read(), timeout=0.55)
    except Exception as e:
        sys.stderr.write(f"Read SMTC thumbnail error: {type(e).__name__}: {e}\n")
        return ""
    finally:
        if reader:
            try:
                reader.detach_stream()
            except Exception:
                pass
        if stream:
            try:
                stream.close()
            except Exception:
                pass

class MediaController:
    def __init__(self, wake_callback=None):
        self.manager = None
        self.current_session = None
        self.last_track_key = ""
        self.smtc_thumb_loaded_key = ""
        self.smtc_thumb_attempts = 0
        self.current_thumbnail = ""
        self.force_send = False
        self.cached_props = None
        self.last_props_fetch = 0
        self.last_vol_fetch = 0
        self.cached_vol = (0.5, False)
        self.last_session_raw = ""
        self.wake_callback = wake_callback

    def _wake(self):
        if self.wake_callback:
            try:
                self.wake_callback()
            except Exception:
                pass

    async def init(self):
        if not WINRT_AVAILABLE:
            return
        try:
            self.manager = await SMTCManager.request_async()
        except Exception as e:
            sys.stderr.write(f"SMTCManager request failed: {e}\n")

    def resolve_session(self):
        if not self.manager:
            return None
        try:
            cur = self.manager.get_current_session()
            if cur:
                return cur
            sessions = self.manager.get_sessions()
            for s in sessions:
                try:
                    info = s.get_playback_info()
                    if info and info.playback_status == PlaybackStatus.PLAYING:
                        return s
                except Exception:
                    pass
            if sessions and len(sessions) > 0:
                return sessions[0]
        except Exception as e:
            sys.stderr.write(f"Resolve session error: {e}\n")
        return None

    def on_art_found(self, track_key, art_url):
        # Never overwrite an already-loaded native SMTC thumbnail with an online guess
        if track_key == self.last_track_key and self.smtc_thumb_loaded_key != track_key:
            self.current_thumbnail = art_url
            self.force_send = True
            self._wake()

    async def get_state(self):
        now = time.time()
        # Cache volume: only query PyCaw every 2.0s unless forced
        if now - self.last_vol_fetch > 2.0 or self.force_send:
            self.cached_vol = audio_ctrl.get_volume()
            self.last_vol_fetch = now
        vol, muted = self.cached_vol

        session = self.resolve_session()
        self.current_session = session

        if not session:
            self.current_thumbnail = ""
            self.last_track_key = ""
            self.smtc_thumb_loaded_key = ""
            self.cached_props = None
            self.last_session_raw = ""
            return {
                "type": "media_update",
                "hasMedia": False,
                "title": "",
                "artist": "",
                "album": "",
                "sourceApp": "",
                "isPlaying": False,
                "position": 0,
                "duration": 0,
                "thumbnail": "",
                "volume": vol,
                "isMuted": muted,
                "canPlay": False,
                "canPause": False,
                "canNext": False,
                "canPrev": False
            }

        try:
            source_raw = session.source_app_user_model_id or ""
            playback_info = session.get_playback_info()
            timeline = session.get_timeline_properties()

            # Cache media props: query WinRT COM every 0.65s (or immediately on session change / skip)
            props_refreshed = False
            if self.cached_props is None or source_raw != self.last_session_raw or (now - self.last_props_fetch > 0.65):
                try:
                    self.cached_props = await session.try_get_media_properties_async()
                    self.last_props_fetch = now
                    self.last_session_raw = source_raw
                    props_refreshed = True
                except Exception:
                    pass

            media_props = self.cached_props

            title = media_props.title or "" if media_props else ""
            artist = media_props.artist or "" if media_props else ""
            album = media_props.album_title or "" if media_props else ""

            is_playing = False
            can_play = True
            can_pause = True
            can_next = True
            can_prev = True

            if playback_info:
                is_playing = (playback_info.playback_status == PlaybackStatus.PLAYING)
                controls = playback_info.controls
                if controls:
                    can_play = bool(controls.is_play_enabled)
                    can_pause = bool(controls.is_pause_enabled)
                    can_next = bool(controls.is_next_enabled)
                    can_prev = bool(controls.is_previous_enabled)

            position = 0.0
            duration = 0.0
            if timeline:
                try:
                    if hasattr(timeline.position, 'total_seconds'):
                        position = timeline.position.total_seconds()
                    elif hasattr(timeline.position, 'duration'):
                        position = timeline.position.duration / 10000000.0
                    
                    if hasattr(timeline.end_time, 'total_seconds'):
                        duration = timeline.end_time.total_seconds()
                    elif hasattr(timeline.end_time, 'duration'):
                        duration = timeline.end_time.duration / 10000000.0
                except Exception:
                    pass

            # Smart title / artist separation and cleanup for web players (YouTube, Opera GX, etc.)
            artist, title = clean_artist_title_pair(artist, title)

            source_app = prettify_source_app(source_raw, title)
            has_media = bool(title or artist or is_playing)

            # Unique key for current track
            track_key = f"{source_app.lower()}:::{artist.lower()}:::{title.lower()}"

            # Re-evaluate artwork when track changes, or retry native SMTC thumbnail if browser delivered it late
            track_changed = (track_key != self.last_track_key)
            if track_changed:
                self.last_track_key = track_key
                self.smtc_thumb_loaded_key = ""
                self.smtc_thumb_attempts = 0
                if track_key in art_cache:
                    self.current_thumbnail = art_cache[track_key]
                    if self.current_thumbnail.startswith("file:///"):
                        self.smtc_thumb_loaded_key = track_key
                else:
                    self.current_thumbnail = ""

            # 1. Always prefer native WinRT SMTC thumbnail (retry once on next refresh if browser loaded it late)
            if (
                self.smtc_thumb_loaded_key != track_key
                and self.smtc_thumb_attempts < 2
                and (track_changed or props_refreshed)
                and media_props
                and media_props.thumbnail
            ):
                self.smtc_thumb_attempts += 1
                thumb_uri = await read_smtc_thumbnail(media_props.thumbnail)
                if thumb_uri:
                    cache_art_url(track_key, thumb_uri)
                    self.current_thumbnail = thumb_uri
                    self.smtc_thumb_loaded_key = track_key

            # 2. If still no thumbnail on track change, fetch validated online cover art
            if track_changed and not self.current_thumbnail and has_media and (title or artist):
                fetch_online_cover_art(artist, title, track_key, self.on_art_found)

            return {
                "type": "media_update",
                "hasMedia": has_media,
                "title": title or "Unknown Track",
                "artist": artist or "Playing",
                "album": album,
                "sourceApp": source_app,
                "isPlaying": is_playing,
                "position": round(position, 1),
                "duration": round(duration, 1),
                "thumbnail": self.current_thumbnail,
                "volume": vol,
                "isMuted": muted,
                "canPlay": can_play,
                "canPause": can_pause,
                "canNext": can_next,
                "canPrev": can_prev
            }
        except Exception as e:
            sys.stderr.write(f"Session state error: {e}\n")
            return {
                "type": "media_update",
                "hasMedia": False,
                "title": "",
                "artist": "",
                "album": "",
                "sourceApp": "",
                "isPlaying": False,
                "position": 0,
                "duration": 0,
                "thumbnail": "",
                "volume": vol,
                "isMuted": muted,
                "canPlay": False,
                "canPause": False,
                "canNext": False,
                "canPrev": False
            }

    async def handle_action(self, action_data):
        action = action_data.get("action")
        session = self.resolve_session()
        
        if action == "toggle":
            if session:
                await session.try_toggle_play_pause_async()
        elif action == "play":
            if session:
                await session.try_play_async()
        elif action == "pause":
            if session:
                await session.try_pause_async()
        elif action == "next":
            if session:
                await session.try_skip_next_async()
                self.last_props_fetch = 0
                self.force_send = True
        elif action == "prev":
            if session:
                await session.try_skip_previous_async()
                self.last_props_fetch = 0
                self.force_send = True
        elif action == "seek":
            pos_seconds = float(action_data.get("position", 0))
            if session:
                try:
                    ticks = int(pos_seconds * 10000000)
                    await session.try_change_playback_position_async(ticks)
                except Exception as e:
                    sys.stderr.write(f"Seek error: {e}\n")
        elif action == "set_volume":
            val = float(action_data.get("value", 0.5))
            audio_ctrl.set_volume(val)
            self.last_vol_fetch = 0
            self.force_send = True
        elif action == "toggle_mute":
            audio_ctrl.toggle_mute()
            self.last_vol_fetch = 0
            self.force_send = True

def stdin_worker(action_queue, wake_callback):
    while True:
        try:
            line = sys.stdin.readline()
            if not line:
                break
            text = line.strip()
            if text:
                try:
                    data = json.loads(text)
                    action_queue.put(data)
                    if wake_callback:
                        wake_callback()
                except Exception as e:
                    sys.stderr.write(f"JSON stdin error: {e}\n")
        except Exception:
            break

async def main():
    loop = asyncio.get_running_loop()
    wake_event = asyncio.Event()

    def wake_loop():
        try:
            loop.call_soon_threadsafe(wake_event.set)
        except Exception:
            pass

    controller = MediaController(wake_callback=wake_loop)
    await controller.init()

    action_queue = queue.Queue()
    t = threading.Thread(target=stdin_worker, args=(action_queue, wake_loop), daemon=True)
    t.start()

    last_sent = ""
    loop_count = 0

    while True:
        wake_event.clear()

        while not action_queue.empty():
            try:
                action_data = action_queue.get_nowait()
                await controller.handle_action(action_data)
                await asyncio.sleep(0.05)
            except queue.Empty:
                break

        state = await controller.get_state()
        state_json = json.dumps(state, ensure_ascii=False)

        if state_json != last_sent or controller.force_send:
            controller.force_send = False
            sys.stdout.write(state_json + "\n")
            sys.stdout.flush()
            last_sent = state_json

        # Periodic garbage collection every 60 loops to keep Python working set minimal
        loop_count += 1
        if loop_count % 60 == 0:
            gc.collect()

        # Event-driven adaptive sleep: wakes up IMMEDIATELY (<5ms) when cover art arrives or user clicks a button
        sleep_duration = 0.65 if state.get("isPlaying") else 1.5
        try:
            await asyncio.wait_for(wake_event.wait(), timeout=sleep_duration)
        except asyncio.TimeoutError:
            pass

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
