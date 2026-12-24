import 'dart:convert';
import 'package:http/http.dart' as http;

class ApiClient {
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://musicbackend-blush.vercel.app',
  );

  final http.Client _client = http.Client();
  final Map<String, dynamic> _cache = {};
  String? authToken;

  Uri _uri(String path, Map<String, Object?> params) {
    final q = <String, String>{};
    params.forEach((k, v) {
      if (v != null && '$v'.isNotEmpty) q[k] = '$v';
    });
    return Uri.parse('$baseUrl$path').replace(queryParameters: q);
  }

  Future<dynamic> get(String path, {Map<String, Object?> params = const {}, bool cache = true}) async {
    final uri = _uri(path, params);
    final key = uri.toString();
    if (cache && _cache.containsKey(key)) return _cache[key];
    final headers = <String, String>{'Accept': 'application/json'};
    if (authToken != null && authToken!.isNotEmpty) headers['Authorization'] = 'Bearer $authToken';
    final res = await _client.get(uri, headers: headers).timeout(const Duration(seconds: 30));
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw ApiException(res.statusCode, res.body);
    }
    final decoded = jsonDecode(res.body);
    dynamic result = decoded;
    if (decoded is Map && decoded.containsKey('data')) result = decoded['data'];
    if (cache) _cache[key] = result;
    return result;
  }

  Future<dynamic> post(String path, Map<String, dynamic> body) async {
    final headers = {'Content-Type': 'application/json', 'Accept': 'application/json'};
    if (authToken != null && authToken!.isNotEmpty) headers['Authorization'] = 'Bearer $authToken';
    final res = await _client
        .post(Uri.parse('$baseUrl$path'), headers: headers, body: jsonEncode(body))
        .timeout(const Duration(seconds: 30));
    final decoded = res.body.isEmpty ? <String, dynamic>{} : jsonDecode(res.body);
    if (res.statusCode < 200 || res.statusCode >= 300) {
      String msg = 'Request failed (${res.statusCode})';
      if (decoded is Map && decoded['message'] != null) msg = '${decoded['message']}';
      throw ApiException(res.statusCode, msg);
    }
    return decoded;
  }

  // ---- Domain helpers ----
  Future<dynamic> modules({String language = 'hindi,punjabi'}) => get('/api/modules', params: {'language': language});

  Future<dynamic> searchSongs(String q, {String language = 'hindi,english', int limit = 20}) =>
      get('/api/search/songs', params: {'query': q, 'language': language, 'limit': limit});

  Future<dynamic> searchAlbums(String q, {String language = 'hindi,english', int limit = 20}) =>
      get('/api/search/albums', params: {'query': q, 'language': language, 'limit': limit});

  Future<dynamic> searchArtists(String q, {int limit = 20}) =>
      get('/api/search/artists', params: {'query': q, 'limit': limit});

  Future<dynamic> searchPlaylists(String q, {String language = 'hindi,english', int limit = 20}) =>
      get('/api/search/playlists', params: {'query': q, 'language': language, 'limit': limit});

  Future<dynamic> songDetails(String id) => get('/api/songs', params: {'id': id});
  Future<dynamic> albumDetails(String id) => get('/api/albums', params: {'id': id});
  Future<dynamic> playlistDetails(String id, {int limit = 50}) =>
      get('/api/playlists', params: {'id': id, 'limit': limit});
  Future<dynamic> artistDetails(String id) => get('/api/artists', params: {'id': id});
  Future<dynamic> artistSongs(String id, {int page = 0}) =>
      get('/api/artists/$id/songs', params: {'page': page});

  Future<dynamic> lyrics({required String title, String? artist, String? album, int? duration}) =>
      get('/api/lyrics', params: {'title': title, 'artist': artist, 'album': album, 'duration': duration}, cache: false);

  Future<dynamic> youtubeSearch(String q, {String type = 'songs', int limit = 20}) =>
      get('/api/youtube/search', params: {'query': q, 'type': type, 'limit': limit});

  Future<String?> youtubeStreamUrl(String videoId) async {
    try {
      final data = await get('/api/youtube/stream', params: {'v': videoId}, cache: false);
      if (data is Map) return data['streamUrl']?.toString();
    } catch (_) {}
    return null;
  }
}

class ApiException implements Exception {
  final int status;
  final String message;
  ApiException(this.status, this.message);
  @override
  String toString() => message;
}
