import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../core/api_client.dart';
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

  @override
  Widget build(BuildContext context) {
    final api = context.read<PlayerProvider>().api;
    return FutureBuilder<dynamic>(
      future: _future,
      builder: (context, snap) {
        if (snap.connectionState == ConnectionState.waiting) return const LoadingView();
        if (snap.hasError) {
          return ErrorView(
            message: 'Could not load home.\n${_shortError(snap.error)}',
            onRetry: () => setState(() => _future = api.modules(language: 'hindi,punjabi')),
          );
        }
        final data = (snap.data is Map) ? Map<String, dynamic>.from(snap.data as Map) : <String, dynamic>{};
        final trending = data['trending'] is Map ? Map<String, dynamic>.from(data['trending'] as Map) : <String, dynamic>{};
        final newReleases = data['newReleases'] is Map ? Map<String, dynamic>.from(data['newReleases'] as Map) : <String, dynamic>{};
        final trendingSongs = songsOf(trending['songs']);
        final trendingAlbums = itemsOf(trending['albums'], kind: 'album');
        final newAlbums = itemsOf(newReleases['albums'], kind: 'album');
        final playlists = itemsOf(data['playlists'], kind: 'playlist');
        final player = context.read<PlayerProvider>();

        void playAll(List<Song> songs, [int i = 0]) => player.playQueue(songs, index: i);

        return RefreshIndicator(
          onRefresh: () async => setState(() => _future = api.modules(language: 'hindi,punjabi')),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
            children: [
              // Hero
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(24),
                  gradient: const LinearGradient(colors: [Color(0xFF4C1D95), Color(0xFF7C3AED), Color(0xFF111827)], begin: Alignment.topLeft, end: Alignment.bottomRight),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Chip(label: Text('Bollywood Universe'), avatar: Icon(Icons.auto_awesome, size: 14)),
                    const SizedBox(height: 12),
                    Text('Good vibes, great music', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800, color: Colors.white)),
                    const SizedBox(height: 6),
                    const Text('Trending Bollywood & Indian hits — Suno Dil Se.', style: TextStyle(color: Colors.white70)),
                    const SizedBox(height: 16),
                    FilledButton.icon(
                      onPressed: trendingSongs.isEmpty ? null : () => playAll(trendingSongs),
                      icon: const Icon(Icons.play_arrow),
                      label: const Text('Listen Now'),
                      style: FilledButton.styleFrom(backgroundColor: Colors.white, foregroundColor: Colors.black),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              // Categories
              SizedBox(
                height: 40,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    for (var i = 0; i < categories.length; i++)
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(categories[i].$1),
                          selected: _cat == i,
                          onSelected: (_) => _onCategory(i),
                        ),
                      ),
                  ],
                ),
              ),
              const SectionHeader(title: 'Trending in Bollywood'),
              if (_cat > 0)
                _catLoading
                    ? const LoadingView()
                    : _catSongs.isEmpty
                        ? const Text('No songs found for this category right now.')
                        : GridView.builder(
                            shrinkWrap: true,
                            physics: const NeverScrollableScrollPhysics(),
                            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                              crossAxisCount: 3,
                              mainAxisSpacing: 12,
                              crossAxisSpacing: 12,
                              childAspectRatio: 0.72,
                            ),
                            itemCount: _catSongs.take(9).length,
                            itemBuilder: (_, idx) {
                              final s = _catSongs[idx];
                              return SongCard(song: s, onTap: () => playAll(_catSongs, idx));
                            },
                          )
                    else if (trendingSongs.isEmpty)
                        const LoadingView()
                    else
                        GridView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 3,
                            mainAxisSpacing: 12,
                            crossAxisSpacing: 12,
                            childAspectRatio: 0.72,
                          ),
                          itemCount: trendingSongs.take(9).length,
                          itemBuilder: (_, idx) {
                            final s = trendingSongs[idx];
                            return SongCard(song: s, onTap: () => playAll(trendingSongs, idx));
                          },
                        ),
              if (trendingSongs.isNotEmpty) ...[
                SectionHeader(title: 'Hot Right Now', onMore: () => context.push('/section/trending')),
                _songRow(trendingSongs, playAll),
              ],
              if (newAlbums.isNotEmpty || trendingAlbums.isNotEmpty) ...[
                SectionHeader(title: 'New Albums', onMore: () => context.push('/section/newReleases')),
                _mediaRow([...newAlbums, ...trendingAlbums], 'album'),
              ],
              if (playlists.isNotEmpty) ...[
                SectionHeader(title: 'Featured Playlists', onMore: () => context.push('/section/playlists')),
                _mediaRow(playlists, 'playlist'),
              ],
              SectionHeader(title: 'Popular Artists', onMore: () => context.push('/artists')),
              const _ArtistsPreview(),
            ],
          ),
        );
      },
    );
  }

  Widget _songRow(List<Song> songs, void Function(List<Song>, [int]) playAll) {
    return SizedBox(
      height: 210,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: songs.take(15).length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (_, i) => SongCard(song: songs[i], onTap: () => playAll(songs, i)),
      ),
    );
  }

  Widget _mediaRow(List<MediaItem> items, String kind) {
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

  String _shortError(Object? e) {
    if (e is ApiException) return 'Server ${e.status}';
    return 'Check connection and retry.';
  }
}

class _ArtistsPreview extends StatefulWidget {
  const _ArtistsPreview();
  @override
  State<_ArtistsPreview> createState() => _ArtistsPreviewState();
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
