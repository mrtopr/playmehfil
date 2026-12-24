import 'dart:convert';

String clean(String? s) =>
    (s ?? '').replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&#039;', "'");

String pickImage(dynamic image, {String quality = '500x500'}) {
  if (image == null) return '';
  if (image is String) {
    return image
        .replaceAllMapped(RegExp(r'-\d+x\d+\.'), (m) => '-$quality.')
        .replaceAll('http://c.saavncdn.com', 'https://c.saavncdn.com')
        .replaceAll('http://c.sop.saavncdn.com', 'https://c.sop.saavncdn.com');
  }
  if (image is List && image.isNotEmpty) {
    final order = quality == '50x50'
        ? ['50x50', '150x150', '500x500']
        : quality == '150x150'
            ? ['150x150', '500x500', '50x50']
            : ['500x500', '150x150', '50x50'];
    for (final q in order) {
      for (final item in image) {
        if (item is Map && item['quality'] == q) {
          final u = (item['link'] ?? item['url'] ?? '').toString();
          if (u.isNotEmpty) return pickImage(u, quality: quality);
        }
      }
    }
    final first = image.first;
    if (first is Map) return clean((first['link'] ?? first['url'] ?? '').toString());
    return first.toString();
  }
  return '';
}

String pickAudioUrl(dynamic downloadUrl) {
  if (downloadUrl == null) return '';
  if (downloadUrl is String) return downloadUrl;
  if (downloadUrl is List && downloadUrl.isNotEmpty) {
    // Prefer highest available quality (320kbps first).
    for (final q in ['320kbps', '160kbps', '96kbps', '48kbps', '96', '160', '320']) {
      for (final item in downloadUrl) {
        if (item is Map && item['quality'] == q) {
          final u = (item['link'] ?? item['url'] ?? '').toString();
          if (u.isNotEmpty) return u;
        }
      }
    }
    final first = downloadUrl.first;
    if (first is Map) return (first['link'] ?? first['url'] ?? '').toString();
    return first.toString();
  }
  return '';
}

class Song {
  final String id;
  final String title;
  final String artist;
  final String image;
  final String audioUrl;
  final String? albumId;
  final String? albumName;
  final int? durationSec;
  final String? lyricsId;
  final bool hasLyrics;
  final String? youtubeId;

  const Song({
    required this.id,
    required this.title,
    required this.artist,
    this.image = '',
    this.audioUrl = '',
    this.albumId,
    this.albumName,
    this.durationSec,
    this.lyricsId,
    this.hasLyrics = false,
    this.youtubeId,
  });

  String get displayArtist => artist.isEmpty ? 'Various Artists' : clean(artist);
  String get cleanTitle => clean(title);

  factory Song.fromJson(Map<String, dynamic> j) {
    final album = j['album'];
    String? albumId;
    String? albumName;
    if (album is Map) {
      albumId = album['id']?.toString();
      albumName = album['name']?.toString();
    }
    final ytId = (j['youtubeId'] ?? j['videoId'] ?? j['ytId'])?.toString();
    return Song(
      id: (j['id'] ?? j['_id'] ?? ytId ?? '').toString(),
      title: (j['name'] ?? j['title'] ?? 'Unknown Song').toString(),
      artist: (j['primaryArtists'] ?? j['subtitle'] ?? j['artist'] ?? j['artists'] ?? '').toString(),
      image: pickImage(j['image']),
      audioUrl: pickAudioUrl(j['downloadUrl'] ?? j['audioUrl'] ?? j['streamUrl']),
      albumId: albumId,
      albumName: albumName,
      durationSec: (j['duration'] is num) ? (j['duration'] as num).toInt() : int.tryParse('${j['duration'] ?? ''}'),
      lyricsId: j['lyricsId']?.toString(),
      hasLyrics: j['hasLyrics'] == true,
      youtubeId: ytId,
    );
  }

  Song copyWith({String? audioUrl}) => Song(
        id: id,
        title: title,
        artist: artist,
        image: image,
        audioUrl: audioUrl ?? this.audioUrl,
        albumId: albumId,
        albumName: albumName,
        durationSec: durationSec,
        lyricsId: lyricsId,
        hasLyrics: hasLyrics,
        youtubeId: youtubeId,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': title,
        'primaryArtists': artist,
        'image': image,
        'downloadUrl': audioUrl,
        'albumId': albumId,
        'albumName': albumName,
        'duration': durationSec,
        'lyricsId': lyricsId,
        'youtubeId': youtubeId,
      };

  String encode() => jsonEncode(toJson());
  static Song decode(String s) => Song.fromJson(jsonDecode(s) as Map<String, dynamic>);
}

class MediaItem {
  final String id;
  final String title;
  final String subtitle;
  final String image;
  final String kind; // song | album | playlist | artist
  const MediaItem({required this.id, required this.title, this.subtitle = '', this.image = '', this.kind = 'song'});

  factory MediaItem.fromJson(Map<String, dynamic> j, {String kind = 'song'}) {
    return MediaItem(
      id: (j['id'] ?? '').toString(),
      title: clean((j['name'] ?? j['title'] ?? '').toString()),
      subtitle: clean((j['subtitle'] ?? j['description'] ?? j['year'] ?? '').toString()),
      image: pickImage(j['image'], quality: '150x150'),
      kind: kind,
    );
  }
}

List<Song> songsOf(dynamic v) {
  if (v is! List) return [];
  return v.whereType<Map>().map((e) => Song.fromJson(Map<String, dynamic>.from(e))).where((s) => s.id.isNotEmpty).toList();
}

List<MediaItem> itemsOf(dynamic v, {String kind = 'song'}) {
  if (v is! List) return [];
  return v
      .whereType<Map>()
      .map((e) => MediaItem.fromJson(Map<String, dynamic>.from(e), kind: kind))
      .where((m) => m.id.isNotEmpty)
      .toList();
}

List<Map<String, dynamic>> mapsOf(dynamic v) {
  if (v is! List) return [];
  return v.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
}
