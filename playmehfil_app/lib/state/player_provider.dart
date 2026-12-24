import 'dart:async';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:just_audio/just_audio.dart';
import 'package:just_audio_background/just_audio_background.dart' as jab;
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api_client.dart';
import '../core/models.dart';

enum PlayerMode { docked, floating }

class PlayerProvider extends ChangeNotifier {
  final ApiClient api;
  PlayerProvider(this.api) {
    _init();
  }

  final AudioPlayer player = AudioPlayer();
  List<Song> queue = [];
  int currentIndex = -1;
  bool shuffle = false;
  bool repeatOne = false;
  bool repeatAll = false;
  PlayerMode mode = PlayerMode.docked;
  bool isFullScreen = false;
  bool bufferedReady = false;

  Song? get currentSong => (currentIndex >= 0 && currentIndex < queue.length) ? queue[currentIndex] : null;
  bool get isPlaying => player.playing;
  Duration get position => player.position;
  Duration get duration => player.duration ?? Duration(seconds: currentSong?.durationSec ?? 0);

  Timer? _sleepTimer;
  Duration? sleepRemaining;
  Timer? _sleepTick;

  final List<Song> _history = [];
  List<Song> get history => List.unmodifiable(_history.take(20));

  static const _historyKey = 'mehfil_history_v1';

  void poke() => notifyListeners();

  Future<void> _init() async {
    player.playerStateStream.listen((_) => notifyListeners());
    player.positionStream.listen((_) => notifyListeners());
    player.durationStream.listen((_) => notifyListeners());
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getStringList(_historyKey) ?? [];
      for (final s in raw) {
        try {
          _history.add(Song.decode(s));
        } catch (_) {}
      }
    } catch (_) {}
  }

  Future<void> _persistHistory() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(_historyKey, _history.take(50).map((s) => s.encode()).toList());
    } catch (_) {}
  }

  void _pushHistory(Song song) {
    _history.removeWhere((s) => s.id == song.id);
    _history.insert(0, song);
    _persistHistory();
  }

  Future<String> _resolveAudioUrl(Song song) async {
    // Local downloaded file wins (offline parity).
    try {
      final dir = await getApplicationDocumentsDirectory();
      final f = File('${dir.path}/downloads/${song.id}.m4a');
      if (await f.exists()) return f.uri.toString();
    } catch (_) {}
    if (song.audioUrl.isNotEmpty) return song.audioUrl;
    if (song.youtubeId != null && song.youtubeId!.isNotEmpty) {
      final u = await api.youtubeStreamUrl(song.youtubeId!);
      if (u != null && u.isNotEmpty) return u;
    }
    // Fetch fresh details (resolved/downloadable URL).
    try {
      final d = await api.songDetails(song.id);
      if (d is Map) {
        final fresh = Song.fromJson(Map<String, dynamic>.from(d));
        if (fresh.audioUrl.isNotEmpty) return fresh.audioUrl;
      }
    } catch (_) {}
    return song.audioUrl;
  }

  Future<void> playQueue(List<Song> songs, {int index = 0}) async {
    if (songs.isEmpty) return;
    queue = List.of(songs);
    currentIndex = index.clamp(0, queue.length - 1);
    await _loadCurrent();
    final cs = currentSong;
    if (cs != null) _pushHistory(cs);
    notifyListeners();
  }

  Future<void> playSong(Song song) => playQueue([song]);

  Future<void> _loadCurrent() async {
    final song = currentSong;
    if (song == null) return;
    final url = await _resolveAudioUrl(song);
    if (url.isEmpty) return;
    final isFile = url.startsWith('file:');
    final source = isFile
        ? AudioSource.uri(Uri.parse(url),
            tag: _mediaItem(song))
        : AudioSource.uri(Uri.parse(url), tag: _mediaItem(song));
    try {
      await player.setAudioSource(source);
    } catch (e) {
      if (kDebugMode) debugPrint('Player setAudioSource failed: $e');
      return;
    }
    unawaited(player.play());
  }

  jab.MediaItem _mediaItem(Song s) => jab.MediaItem(
        id: s.id,
        title: s.cleanTitle,
        artist: s.displayArtist,
        album: s.albumName ?? '',
        duration: s.durationSec != null ? Duration(seconds: s.durationSec!) : null,
        artUri: s.image.isEmpty ? null : Uri.tryParse(s.image),
      );

  Future<void> togglePlay() async {
    if (player.playing) {
      await player.pause();
    } else {
      if (currentSong == null) return;
      await player.play();
    }
    notifyListeners();
  }

  Future<void> next() async {
    if (queue.isEmpty) return;
    if (repeatOne && currentIndex >= 0) {
      await player.seek(Duration.zero);
      await player.play();
      return;
    }
    if (shuffle && queue.length > 1) {
      int n;
      do {
        n = DateTime.now().microsecondsSinceEpoch % queue.length;
      } while (n == currentIndex);
      currentIndex = n;
    } else if (currentIndex < queue.length - 1) {
      currentIndex++;
    } else if (repeatAll) {
      currentIndex = 0;
    } else {
      return;
    }
    await _loadCurrent();
    final cs = currentSong;
    if (cs != null) _pushHistory(cs);
    notifyListeners();
  }

  Future<void> prev() async {
    if (player.position > const Duration(seconds: 3)) {
      await player.seek(Duration.zero);
      return;
    }
    if (currentIndex > 0) {
      currentIndex--;
      await _loadCurrent();
      notifyListeners();
    }
  }

  Future<void> seek(Duration d) async => player.seek(d);

  void toggleShuffle() {
    shuffle = !shuffle;
    notifyListeners();
  }

  void cycleRepeat() {
    if (!repeatAll && !repeatOne) {
      repeatAll = true;
    } else if (repeatAll) {
      repeatAll = false;
      repeatOne = true;
    } else {
      repeatOne = false;
    }
    notifyListeners();
  }

  void setMode(PlayerMode m) {
    mode = m;
    notifyListeners();
  }

  void setFullScreen(bool v) {
    isFullScreen = v;
    if (v) mode = PlayerMode.docked;
    notifyListeners();
  }

  void setSleepTimer(Duration? d) {
    _sleepTimer?.cancel();
    _sleepTick?.cancel();
    sleepRemaining = d;
    if (d != null) {
      _sleepTimer = Timer(d, () async {
        await player.pause();
        sleepRemaining = null;
        notifyListeners();
      });
      _sleepTick = Timer.periodic(const Duration(seconds: 1), (_) {
        if (sleepRemaining != null) {
          sleepRemaining = sleepRemaining! - const Duration(seconds: 1);
          if (sleepRemaining!.isNegative) sleepRemaining = Duration.zero;
          notifyListeners();
        }
      });
    }
    notifyListeners();
  }

  Future<void> setVolume(double v) async {
    await player.setVolume(v.clamp(0, 1));
    notifyListeners();
  }

  Future<void> skipToIndex(int i) async {
    if (i < 0 || i >= queue.length) return;
    currentIndex = i;
    await _loadCurrent();
    notifyListeners();
  }

  void removeFromQueue(int i) {
    if (i < 0 || i >= queue.length) return;
    queue.removeAt(i);
    if (i < currentIndex) currentIndex--;
    notifyListeners();
  }

  /// Download current/any song for offline playback (parity with Library downloads).
  Future<bool> downloadSong(Song song) async {
    try {
      final url = await _resolveAudioUrl(song);
      if (url.isEmpty || url.startsWith('file:')) return false;
      final dir = await getApplicationDocumentsDirectory();
      final dlDir = Directory('${dir.path}/downloads');
      await dlDir.create(recursive: true);
      final out = File('${dlDir.path}/${song.id}.m4a');
      final req = await HttpClient().getUrl(Uri.parse(url));
      final res = await req.close();
      if (res.statusCode != 200) return false;
      await res.pipe(out.openWrite());
      return out.existsSync();
    } catch (_) {
      return false;
    }
  }

  Future<bool> isDownloaded(Song song) async {
    try {
      final dir = await getApplicationDocumentsDirectory();
      return File('${dir.path}/downloads/${song.id}.m4a').existsSync();
    } catch (_) {
      return false;
    }
  }
}
