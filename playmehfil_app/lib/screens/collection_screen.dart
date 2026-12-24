import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/models.dart';
import '../state/player_provider.dart';
import '../widgets/common.dart';

class CollectionScreen extends StatefulWidget {
  final String type; // album | playlist | artist
  final String id;
  const CollectionScreen({super.key, required this.type, required this.id});

  @override
  State<CollectionScreen> createState() => _CollectionScreenState();
}

class _CollectionScreenState extends State<CollectionScreen> {
  late Future<Map<String, dynamic>> _future;

  @override
  void initState() {
    super.initState();
    _future = _load();
  }

  Future<Map<String, dynamic>> _load() async {
    final api = context.read<PlayerProvider>().api;
    if (widget.type == 'album') {
      final res = await api.albumDetails(widget.id);
      final m = res is Map ? Map<String, dynamic>.from(res) : <String, dynamic>{};
      return {
        'title': clean((m['name'] ?? m['title'] ?? 'Album').toString()),
        'subtitle': clean((m['subtitle'] ?? m['primaryArtists'] ?? m['year'] ?? 'Album').toString()),
        'image': pickImage(m['image']),
        'songs': songsOf(m['songs'] ?? m['list']),
      };
    } else if (widget.type == 'artist') {
      final res = await api.artistDetails(widget.id);
      final m = res is Map ? Map<String, dynamic>.from(res) : <String, dynamic>{};
      var songs = songsOf(m['topSongs']);
      if (songs.isEmpty) {
        try {
          final sr = await api.artistSongs(widget.id, page: 0);
          if (sr is Map) songs = songsOf(sr['songs'] ?? sr['results']);
        } catch (_) {}
      }
      return {
        'title': clean((m['name'] ?? m['title'] ?? 'Artist').toString()),
        'subtitle': 'Artist',
        'image': pickImage(m['image']),
        'songs': songs,
      };
    } else {
      final res = await api.playlistDetails(widget.id);
      final m = res is Map ? Map<String, dynamic>.from(res) : <String, dynamic>{};
      return {
        'title': clean((m['name'] ?? m['title'] ?? 'Playlist').toString()),
        'subtitle': clean((m['subtitle'] ?? m['description'] ?? 'Playlist').toString()),
        'image': pickImage(m['image']),
        'songs': songsOf(m['songs'] ?? m['list']),
      };
    }
  }

  @override
  Widget build(BuildContext context) {
    final player = context.read<PlayerProvider>();
    return Scaffold(
      appBar: AppBar(title: Text(widget.type[0].toUpperCase() + widget.type.substring(1))),
      body: FutureBuilder<Map<String, dynamic>>(
        future: _future,
        builder: (context, snap) {
          if (snap.connectionState == ConnectionState.waiting) return const LoadingView();
          if (snap.hasError || snap.data == null) {
            return ErrorView(message: 'Failed to load this collection.', onRetry: () => setState(() => _future = _load()));
          }
          final data = snap.data!;
          final songs = (data['songs'] as List<Song>);
          final title = data['title'] as String;
          final subtitle = data['subtitle'] as String;
          final image = data['image'] as String;
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(widget.type == 'artist' ? 100 : 16),
                    child: Artwork(url: image, size: 150, radius: BorderRadius.circular(widget.type == 'artist' ? 75 : 16)),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(title, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                        const SizedBox(height: 6),
                        Text(subtitle, style: TextStyle(color: Colors.white.withOpacity(0.6))),
                        Text('${songs.length} songs', style: const TextStyle(color: Colors.white38, fontSize: 12)),
                        const SizedBox(height: 14),
                        Wrap(
                          spacing: 8,
                          children: [
                            FilledButton.icon(
                              onPressed: songs.isEmpty ? null : () => player.playQueue(songs),
                              icon: const Icon(Icons.play_arrow),
                              label: const Text('Play All'),
                            ),
                            OutlinedButton.icon(
                              onPressed: songs.isEmpty
                                  ? null
                                  : () {
                                      final shuffled = List.of(songs)..shuffle();
                                      player.playQueue(shuffled);
                                    },
                              icon: const Icon(Icons.shuffle),
                              label: const Text('Shuffle'),
                            ),
                            IconButton(
                              tooltip: 'Minimize to floating player',
                              icon: const Icon(Icons.picture_in_picture_alt),
                              onPressed: () {
                                player.setMode(PlayerMode.floating);
                                Navigator.of(context).pop();
                              },
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              if (songs.isEmpty)
                const Text('No playable songs found here yet.')
              else
                ...songs.asMap().entries.map(
                      (e) => SongTile(song: e.value, index: e.key, queue: songs, onTap: () => player.playQueue(songs, index: e.key)),
                    ),
            ],
          );
        },
      ),
    );
  }
}

class SectionScreen extends StatefulWidget {
  final String section; // trending | newReleases | playlists
  const SectionScreen({super.key, required this.section});
  @override
  State<SectionScreen> createState() => _SectionScreenState();
}

class _SectionScreenState extends State<SectionScreen> {
  late Future<List<dynamic>> _future;

  @override
  void initState() {
    super.initState();
    _future = _load();
  }

  Future<List<dynamic>> _load() async {
    final api = context.read<PlayerProvider>().api;
    if (widget.section == 'trending') {
      final modules = await api.modules(language: 'hindi,punjabi');
      final trending = modules is Map && modules['trending'] is Map ? Map<String, dynamic>.from(modules['trending'] as Map) : {};
      final songs = songsOf(trending['songs']);
      if (songs.length >= 12) return songs;
      final res = await api.searchSongs('bollywood trending', limit: 30);
      return songsOf(res is Map ? res['results'] : null);
    } else if (widget.section == 'newReleases') {
      final modules = await api.modules(language: 'hindi,punjabi');
      final nr = modules is Map && modules['newReleases'] is Map ? Map<String, dynamic>.from(modules['newReleases'] as Map) : {};
      final tr = modules is Map && modules['trending'] is Map ? Map<String, dynamic>.from(modules['trending'] as Map) : {};
      final items = [...itemsOf(nr['albums'], kind: 'album'), ...itemsOf(tr['albums'], kind: 'album')];
      if (items.isNotEmpty) return items;
      final res = await api.searchAlbums('bollywood new', limit: 24);
      return itemsOf(res is Map ? res['results'] : null, kind: 'album');
    } else {
      final modules = await api.modules(language: 'hindi,punjabi');
      final items = itemsOf(modules is Map ? modules['playlists'] : null, kind: 'playlist');
      if (items.isNotEmpty) return items;
      final res = await api.searchPlaylists('bollywood hits', limit: 24);
      return itemsOf(res is Map ? res['results'] : null, kind: 'playlist');
    }
  }

  String get _title => widget.section == 'trending'
      ? 'Trending Now'
      : widget.section == 'newReleases'
          ? 'New Albums'
          : 'Featured Playlists';

  @override
  Widget build(BuildContext context) {
    final player = context.read<PlayerProvider>();
    return Scaffold(
      appBar: AppBar(title: Text(_title)),
      body: FutureBuilder<List<dynamic>>(
        future: _future,
        builder: (context, snap) {
          if (snap.connectionState == ConnectionState.waiting) return const LoadingView();
          if (snap.hasError) return ErrorView(message: 'Could not load this section.', onRetry: () => setState(() => _future = _load()));
          final items = snap.data ?? [];
          if (items.isEmpty) return const Center(child: Text('Nothing here yet.'));
          if (items.first is Song) {
            final songs = items.cast<Song>();
            return ListView(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
              children: songs.asMap().entries.map((e) => SongTile(song: e.value, index: e.key, onTap: () => player.playQueue(songs, index: e.key))).toList(),
            );
          }
          final media = items.cast<MediaItem>();
          final kind = widget.section == 'newReleases' ? 'album' : 'playlist';
          return GridView.builder(
            padding: const EdgeInsets.all(16),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, mainAxisSpacing: 16, crossAxisSpacing: 16, childAspectRatio: 0.85),
            itemCount: media.length,
            itemBuilder: (_, i) => MediaCard(item: media[i], onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => CollectionScreen(type: kind, id: media[i].id)))),
          );
        },
      ),
    );
  }
}
