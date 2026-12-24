import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../core/models.dart';
import '../state/player_provider.dart';
import '../widgets/common.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late Future<dynamic> _future;
  int _cat = 0;
  List<Song> _catSongs = [];
  bool _catLoading = false;

  static const categories = [
    ('All Music', ''),
    ('Romantic', 'romantic hindi songs'),
    ('Dance', 'dance hindi songs'),
    ('Pop', 'pop hindi songs'),
    ('90s Evergreen', '90s bollywood hits'),
    ('Party', 'party hindi songs'),
    ('Sad', 'sad hindi songs'),
    ('Workout', 'workout hindi songs'),
  ];

  @override
  void initState() {
    super.initState();
    _future = context.read<PlayerProvider>().api.modules(language: 'hindi,punjabi');
  }

  Future<void> _onCategory(int i) async {
    setState(() => _cat = i);
    if (i == 0) {
      setState(() => _catSongs = []);
      return;
    }
    setState(() => _catLoading = true);
    try {
      final res = await context.read<PlayerProvider>().api.searchSongs(categories[i].$2, limit: 15);
      final results = res is Map ? res['results'] : null;
      setState(() => _catSongs = songsOf(results));
    } catch (_) {
      setState(() => _catSongs = []);
    } finally {
      if (mounted) setState(() => _catLoading = false);
    }
  }

  String _shortError(Object? e) {
    if (e is Exception) return 'Server error';
    return 'Check connection and retry.';
  }

  @override
  Widget build(BuildContext context) {
    final player = context.read<PlayerProvider>();
    return FutureBuilder<dynamic>(
      future: _future,
      builder: (context, snap) {
        if (snap.connectionState == ConnectionState.waiting) return const LoadingView();
        if (snap.hasError) {
          return ErrorView(
            message: 'Could not load home.\n${_shortError(snap.error)}',
            onRetry: () => setState(() => _future = player.api.modules(language: 'hindi,punjabi')),
          );
        }
        final data = (snap.data is Map) ? Map<String, dynamic>.from(snap.data as Map) : <String, dynamic>{};
        final trending = data['trending'] is Map ? Map<String, dynamic>.from(data['trending'] as Map) : <String, dynamic>{};
        final newReleases = data['newReleases'] is Map ? Map<String, dynamic>.from(data['newReleases'] as Map) : <String, dynamic>{};
        final trendingSongs = songsOf(trending['songs']);
        final trendingAlbums = itemsOf(trending['albums'], kind: 'album');
        final newAlbums = itemsOf(newReleases['albums'], kind: 'album');
        final playlists = itemsOf(data['playlists'], kind: 'playlist');

        void playAll(List<Song> songs, [int i = 0]) => player.playQueue(songs, index: i);

        return RefreshIndicator(
          onRefresh: () async => setState(() => _future = player.api.modules(language: 'hindi,punjabi')),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
            children: [
              // Mobile Hero Banner (matches web mobile view)
              Container(
                margin: const EdgeInsets.fromLTRB(16, 0, 16, 0),
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: Colors.white24),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(24),
                    child: Container(
                      width: double.infinity,
                      height: 200,
                      color: const Color(0xFF141422),
                      child: Stack(
                        children: [
                          // Universe badge pill
                          Positioned(
                            left: 16,
                            top: 16,
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.black87,
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Row(
                                children: [
                                  const Icon(Icons.music_note, size: 13, color: Colors.white),
                                  const SizedBox(width: 4),
                                  const Text('Bollywood Universe', style: TextStyle(fontSize: 12, color: Colors.white)),
                                ],
                              ),
                            ),
                          ),
                          // Title and subtitle
                          Positioned(
                            left: 16,
                            bottom: 16,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Good vibes, great music',
                                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white),
                                ),
                                const SizedBox(height: 2),
                                const Text('Trending Bollywood & Indian hits — Suno Dil Se.', style: TextStyle(color: Colors.white70)),
                              ],
                            ),
                          ),
                          // Listen Now button
                          Positioned(
                            left: 16,
                            bottom: 60,
                            child: FilledButton(
                              onPressed: trendingSongs.isEmpty ? null : () => playAll(trendingSongs),
                              child: const Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [Icon(Icons.play_arrow), SizedBox(width: 4), Text('Listen Now')],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16),

              // Categories (matches web mobile horizontal scroll with flexible chips)
              Padding(
                padding: const EdgeInsets.only(left: 16, right: 16),
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      for (var i = 0; i < categories.length; i++)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: GestureDetector(
                            onTap: () => _onCategory(i),
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                              decoration: BoxDecoration(
                                color: _cat == i ? const Color(0xFF10B981) : const Color(0xFF171724),
                                borderRadius: BorderRadius.circular(50),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    categories[i].$1,
                                    style: TextStyle(
                                      fontWeight: _cat == i ? FontWeight.w600 : FontWeight.w500,
                                      color: _cat == i ? Colors.white : Colors.white70,
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                  const Icon(Icons.close, size: 12, color: Colors.transparent),
                                ],
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 24),

              // Section: Trending
              if (trendingSongs.isNotEmpty) ...[
                _SectionHeader(title: 'Trending in Bollywood', onMore: () {}),
                _SongGrid(trendingSongs.take(9).toList(), playAll),
                const SizedBox(height: 16),
              ],

              // Section: Hot Right Now
              if (trendingSongs.isNotEmpty) ...[
                _SectionHeader(title: 'Hot Right Now', onMore: () => context.push('/section/trending')),
                _HorizontalScroll(
                  items: trendingSongs.take(12).toList(),
                  onPlay: playAll,
                  title: 'Hot Right Now',
                ),
                const SizedBox(height: 16),
              ],

              // Section: New Albums
              if (newAlbums.isNotEmpty || trendingAlbums.isNotEmpty) ...[
                _SectionHeader(title: 'New Albums', onMore: () => context.push('/section/newReleases')),
                _HorizontalMedia(
                  items: [...newAlbums, ...trendingAlbums],
                  kind: 'album',
                ),
                const SizedBox(height: 16),
              ],

              // Section: Featured Playlists
              if (playlists.isNotEmpty) ...[
                _SectionHeader(title: 'Featured Playlists', onMore: () => context.push('/section/playlists')),
                _HorizontalMedia(
                  items: playlists.take(12).toList(),
                  kind: 'playlist',
                ),
                const SizedBox(height: 16),
              ],

              // Section: Popular Artists
              _ArtistsPreview(),
            ],
          ),
        );
      },
    );
  }
}

// ---- Widgets ----

class _SectionHeader extends StatelessWidget {
  final String title;
  final VoidCallback? onMore;
  const _SectionHeader({required this.title, this.onMore});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 24, bottom: 12),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(title, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
          if (onMore != null)
            TextButton(onPressed: onMore, child: const Text('See all')),
        ],
      ),
    );
  }
}

class _SongGrid extends StatelessWidget {
  final List<Song> songs;
  final void Function(List<Song>, [int]) onPlay;
  const _SongGrid(this.songs, this.onPlay);

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 210,
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 3,
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          childAspectRatio: 0.72,
        ),
        itemCount: songs.length,
        itemBuilder: (_, idx) => SongCard(song: songs[idx], onTap: () => onPlay(songs, idx)),
      ),
    );
  }
}

class _HorizontalScroll extends StatelessWidget {
  final List<Song> items;
  final void Function(List<Song>, [int]) onPlay;
  final String title;
  const _HorizontalScroll({required this.items, required this.onPlay, required this.title});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 210,
      child: Stack(
        children: [
          // Scrollable song cards
          ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: items.take(15).length,
            separatorBuilder: (_, __) => const SizedBox(width: 12),
            itemBuilder: (_, i) => SongCard(song: items[i], onTap: () => onPlay(items, i)),
          ),
          // Left scroll arrow
          Positioned(
            left: 0,
            top: 40,
            child: Container(
              margin: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.black87,
                borderRadius: BorderRadius.circular(50),
              ),
              child: IconButton(
                icon: const Icon(Icons.chevron_left, color: Colors.white, size: 24),
                onPressed: () {
                  // Scroll left
                },
              ),
            ),
          ),
          // Right scroll arrow
          Positioned(
            right: 0,
            top: 40,
            child: Container(
              margin: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.black87,
                borderRadius: BorderRadius.circular(50),
              ),
              child: IconButton(
                icon: const Icon(Icons.chevron_right, color: Colors.white, size: 24),
                onPressed: () {
                  // Scroll right
                },
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HorizontalMedia extends StatelessWidget {
  final List<MediaItem> items;
  final String kind;
  const _HorizontalMedia({required this.items, required this.kind});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 190,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: items.take(15).length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (_, i) => MediaCard(
          item: items[i],
          onTap: () => context.push('/collection/$kind/${items[i].id}'),
        ),
      ),
    );
  }
}

class _ArtistsPreview extends StatefulWidget {
  const _ArtistsPreview();
  @override
  _ArtistsPreviewState createState() => _ArtistsPreviewState();
}

class _ArtistsPreviewState extends State<_ArtistsPreview> {
  List<MediaItem> artists = [];
  bool loaded = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final api = context.read<PlayerProvider>().api;
    const names = ['Arijit Singh', 'Shreya Ghoshal', 'Badshah', 'Divine', 'King', 'Arijit Singh'];
    final out = <MediaItem>[];
    for (final n in names.toSet()) {
      try {
        final res = await api.searchArtists(n, limit: 1);
        final results = res is Map ? res['results'] : null;
        final items = itemsOf(results, kind: 'artist');
        if (items.isNotEmpty) out.add(items.first);
      } catch (_) {}
    }
    if (mounted) {
      setState(() {
        artists = out;
        loaded = true;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!loaded) return const LoadingView();
    if (artists.isEmpty) return const Text('Artists unavailable right now.');
    return SizedBox(
      height: 190,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: artists.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (_, i) => MediaCard(
          item: artists[i],
          circle: true,
          onTap: () => context.push('/collection/artist/${artists[i].id}'),
        ),
      ),
    );
  }
}