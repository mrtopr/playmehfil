import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api_client.dart';
import '../core/models.dart';

class AuthProvider extends ChangeNotifier {
  final ApiClient api;
  AuthProvider(this.api);

  Map<String, dynamic>? user;
  String? token;
  bool get isAuthenticated => token != null && token!.isNotEmpty;

  static const _tokenKey = 'mehfil_auth_token';
  static const _userKey = 'mehfil_auth_user';

  Future<void> restore() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      token = prefs.getString(_tokenKey);
      final raw = prefs.getString(_userKey);
      if (raw != null) user = jsonDecode(raw) as Map<String, dynamic>;
      api.authToken = token;
      notifyListeners();
      if (isAuthenticated) {
        try {
          final res = await api.get('/api/auth/me');
          if (res is Map && res['user'] != null) {
            user = Map<String, dynamic>.from(res['user'] as Map);
            await _persist();
            notifyListeners();
          }
        } catch (_) {
          // Keep offline session (matches web behavior).
        }
      }
    } catch (_) {}
  }

  Future<void> _persist() async {
    final prefs = await SharedPreferences.getInstance();
    if (token != null) {
      await prefs.setString(_tokenKey, token!);
    } else {
      await prefs.remove(_tokenKey);
    }
    if (user != null) {
      await prefs.setString(_userKey, jsonEncode(user));
    } else {
      await prefs.remove(_userKey);
    }
    api.authToken = token;
  }

  Future<void> login(String email, String password) async {
    final res = await api.post('/api/auth/login', {'email': email.trim(), 'password': password});
    if (res is Map && res['token'] != null) {
      token = res['token'].toString();
      if (res['user'] is Map) user = Map<String, dynamic>.from(res['user'] as Map);
      await _persist();
      notifyListeners();
      return;
    }
    throw Exception(res is Map ? '${res['message'] ?? 'Login failed'}' : 'Login failed');
  }

  Future<void> register(String name, String email, String password) async {
    final res = await api.post('/api/auth/register', {'name': name.trim(), 'email': email.trim(), 'password': password});
    if (res is Map && res['token'] != null) {
      token = res['token'].toString();
      if (res['user'] is Map) user = Map<String, dynamic>.from(res['user'] as Map);
      await _persist();
      notifyListeners();
      return;
    }
    throw Exception(res is Map ? '${res['message'] ?? 'Registration failed'}' : 'Registration failed');
  }

  Future<void> logout() async {
    token = null;
    user = null;
    await _persist();
    notifyListeners();
  }
}

class LocalPlaylist {
  final String id;
  final String name;
  List<Song> songs;
  LocalPlaylist({required this.id, required this.name, List<Song>? songs}) : songs = songs ?? [];
  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'songs': songs.map((s) => s.toJson()).toList()};
  factory LocalPlaylist.fromJson(Map<String, dynamic> j) => LocalPlaylist(
        id: j['id']?.toString() ?? DateTime.now().millisecondsSinceEpoch.toString(),
        name: j['name']?.toString() ?? 'Playlist',
        songs: songsOf(j['songs']),
      );
}

class LibraryProvider extends ChangeNotifier {
  final List<Song> _liked = [];
  final List<LocalPlaylist> _playlists = [];
  List<Song> get liked => List.unmodifiable(_liked);
  List<LocalPlaylist> get playlists => List.unmodifiable(_playlists);

  static const _likedKey = 'mehfil_liked_v1';
  static const _playlistsKey = 'mehfil_playlists_v1';

  LibraryProvider() {
    _restore();
  }

  Future<void> _restore() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      for (final s in prefs.getStringList(_likedKey) ?? []) {
        try {
          _liked.add(Song.decode(s));
        } catch (_) {}
      }
      final raw = prefs.getString(_playlistsKey);
      if (raw != null) {
        final list = jsonDecode(raw) as List;
        for (final e in list) {
          if (e is Map) _playlists.add(LocalPlaylist.fromJson(Map<String, dynamic>.from(e)));
        }
      }
      notifyListeners();
    } catch (_) {}
  }

  Future<void> _persist() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(_likedKey, _liked.map((s) => s.encode()).toList());
      await prefs.setString(_playlistsKey, jsonEncode(_playlists.map((p) => p.toJson()).toList()));
    } catch (_) {}
  }

  bool isLiked(String id) => _liked.any((s) => s.id == id);

  void toggleLike(Song song) {
    if (isLiked(song.id)) {
      _liked.removeWhere((s) => s.id == song.id);
    } else {
      _liked.insert(0, song);
    }
    _persist();
    notifyListeners();
  }

  LocalPlaylist createPlaylist(String name) {
    final p = LocalPlaylist(id: DateTime.now().millisecondsSinceEpoch.toString(), name: name);
    _playlists.insert(0, p);
    _persist();
    notifyListeners();
    return p;
  }

  void addToPlaylist(String playlistId, Song song) {
    final p = _playlists.firstWhere((e) => e.id == playlistId, orElse: () => _playlists.first);
    if (!p.songs.any((s) => s.id == song.id)) p.songs.add(song);
    _persist();
    notifyListeners();
  }

  void deletePlaylist(String id) {
    _playlists.removeWhere((p) => p.id == id);
    _persist();
    notifyListeners();
  }
}
