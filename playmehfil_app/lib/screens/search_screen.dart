import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../core/models.dart';
import '../state/player_provider.dart';
import '../widgets/common.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _ctrl = TextEditingController();
  bool _youtube = false;
  bool _loading = false;
  String _query = '';
  List<Song> _songs = [];
  List<MediaItem> _albums = [];
  List<MediaItem> _artists = [];
  List<MediaItem> _playlists = [];
  String? _error;

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _run(String q) async {
    final query = q.trim();
    if (query.isEmpty) return;
    setState(() {
      _loading = true;
      _error = null;
      _query = query;
    });
    final api = context.read<PlayerProvider>().api;
    try {
      if (_youtube) {
        final res = await api.youtubeSearch(query, limit: 20);
        final results = res is Map ? res['results'] : null;
        final list = mapsOf(results);
        _songs = list.map((j) {
          final vp = (j['videoId'] ?? j['id'] ?? '').toString();
          return Song(
            id: vp,
            title: (j['title'] ?? j['name'] ?? 'Unknown').toString(),
            artist: (j['artist'] ?? j['subtitle'] ?? 'YouTube').toString(),
            image: pickImage(j['image'] ?? j['thumbnail'] ?? j['thumbnails'], quality: '150x150'),
            youtubeId: vp,
          );
        }).where((s) => s.id.isNotEmpty).toList();
        _albums = _artists = _playlists = [];
      } else {
        final results = await Future.wait([
          api.searchSongs(query, limit: 20),
          api.searchAlbums(query, limit: 12),
          api.searchArtists(query, limit: 12),
          api.searchPlaylists(query, limit: 12),
        ]);
        dynamic unwrap(dynamic r, String key) => r is Map ? r[key] : null;
        _songs = songsOf(unwrap(results[0], 'results'));
        _albums = itemsOf(unwrap(results[1], 'results'), kind: 'album');
        _artists = itemsOf(unwrap(results[2], 'results'), kind: 'artist');
        _playlists = itemsOf(unwrap(results[3], 'results'), kind: 'playlist');
      }
      setState(() => _loading = false);
    } catch (e) {
      setState(() {
        _loading = false;
        _error = 'Search failed. Check connection and retry.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final player = context.read<PlayerProvider>();
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              TextField(
                controller: _ctrl,
                textInputAction: TextInputAction.search,
                onSubmitted: _run,
                decoration: InputDecoration(
                  hintText: 'Search songs, artists, albums...',
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: _ctrl.text.isEmpty
                      ? null
                      : IconButton(icon: const Icon(Icons.clear), onPressed: () => _ctrl.clear()),
                  filled: true,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  const Text('Source:'),
                  const SizedBox(width: 8),
                  SegmentedButton<bool>(
                    segments: const [
                      ButtonSegment(value: false, label: Text('Mehfil')),
                      ButtonSegment(value: true, label: Text('YouTube')),
                    ],
                    selected: {_youtube},
                    onSelectionChanged: (s) {
                      setState(() => _youtube = s.first);
                      if (_query.isNotEmpty) _run(_query);
                    },
                  ),
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const LoadingView()
              : _error != null
                  ? ErrorView(message: _error!, onRetry: () => _run(_query))
                  : _query.isEmpty
                      ? const Center(child: Text('Search for songs, artists, albums and playlists'))
                      : ListView(
                          padding: const EdgeInsets.fromLTRB(16, 0, 16, 120),
                          children: [
                            if (_songs.isNotEmpty) ...[
                              const SectionHeader(title: 'Songs'),
                              ..._songs.asMap().entries.map(
                                    (e) => SongTile(
                                      song: e.value,
                                      index: e.key,
                                      queue: _songs,
                                      onTap: () => player.playQueue(_songs, index: e.key),
                                    ),
                                  ),
                            ],
                            if (_albums.isNotEmpty) ...[
                              const SectionHeader(title: 'Albums'),
                              ..._albums.map((a) => ListTile(
                                    leading: Artwork(url: a.image, size: 48),
                                    title: Text(a.title),
                                    subtitle: Text(a.subtitle),
                                    onTap: () => context.push('/collection/album/${a.id}'),
                                  )),
                            ],
                            if (_artists.isNotEmpty) ...[
                              const SectionHeader(title: 'Artists'),
                              ..._artists.map((a) => ListTile(
                                    leading: ClipOval(child: Artwork(url: a.image, size: 48)),
                                    title: Text(a.title),
                                    subtitle: const Text('Artist'),
                                    onTap: () => context.push('/collection/artist/${a.id}'),
                                  )),
                            ],
                            if (_playlists.isNotEmpty) ...[
                              const SectionHeader(title: 'Playlists'),
                              ..._playlists.map((p) => ListTile(
                                    leading: Artwork(url: p.image, size: 48),
                                    title: Text(p.title),
                                    subtitle: Text(p.subtitle),
                                    onTap: () => context.push('/collection/playlist/${p.id}'),
                                  )),
                            ],
                            if (_songs.isEmpty && _albums.isEmpty && _artists.isEmpty && _playlists.isEmpty)
                              const Padding(padding: EdgeInsets.all(24), child: Center(child: Text('No results found'))),
                          ],
                        ),
        ),
      ],
    );
  }
}
