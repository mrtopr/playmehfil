import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:just_audio_background/just_audio_background.dart';
import 'package:provider/provider.dart';
import 'core/api_client.dart';
import 'screens/collection_screen.dart';
import 'screens/home_screen.dart';
import 'screens/library_screen.dart';
import 'screens/misc_screens.dart';
import 'screens/player_screen.dart';
import 'screens/search_screen.dart';
import 'state/library_provider.dart';
import 'state/player_provider.dart';
import 'widgets/common.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await JustAudioBackground.init(
      androidNotificationChannelId: 'com.mehfil.player.audio',
      androidNotificationChannelName: 'Mehfil Playback',
      androidNotificationOngoing: true,
      androidShowNotificationBadge: true,
    );
  } catch (e) {
    // Never block first frame on background-audio setup failures.
    debugPrint('JustAudioBackground init failed: $e');
  }
  final api = ApiClient();
  final player = PlayerProvider(api);
  final auth = AuthProvider(api);
  final library = LibraryProvider();
  await auth.restore();
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: player),
        ChangeNotifierProvider.value(value: auth),
        ChangeNotifierProvider.value(value: library),
      ],
      child: const MehfilApp(),
    ),
  );
}

final _router = GoRouter(
  initialLocation: '/',
  routes: [
    ShellRoute(
      builder: (context, state, child) => _Shell(child: child),
      routes: [
        GoRoute(path: '/', builder: (_, __) => const HomeScreen()),
        GoRoute(path: '/search', builder: (_, __) => const SearchScreen()),
        GoRoute(path: '/library', builder: (_, __) => const LibraryScreen()),
        GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
      ],
    ),
    GoRoute(path: '/player', builder: (_, __) => const PlayerScreen()),
    GoRoute(path: '/artists', builder: (_, __) => const ArtistsScreen()),
    GoRoute(path: '/auth', builder: (_, __) => const AuthScreen()),
    GoRoute(path: '/library/playlist/:id', builder: (_, s) => LocalPlaylistScreen(playlistId: s.pathParameters['id']!)),
    GoRoute(path: '/section/:section', builder: (_, s) => SectionScreen(section: s.pathParameters['section']!)),
    GoRoute(
      path: '/collection/:type/:id',
      builder: (_, s) => CollectionScreen(type: s.pathParameters['type']!, id: s.pathParameters['id']!),
    ),
  ],
);

class MehfilApp extends StatelessWidget {
  const MehfilApp({super.key});
  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(seedColor: const Color(0xFF8B5CF6), brightness: Brightness.dark);
    return MaterialApp.router(
      title: 'Mehfil',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: scheme,
        scaffoldBackgroundColor: const Color(0xFF0B0B12),
        appBarTheme: const AppBarTheme(backgroundColor: Colors.transparent, elevation: 0),
        cardTheme: CardThemeData(
          color: const Color(0xFF171724),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        ),
        navigationBarTheme: const NavigationBarThemeData(
          backgroundColor: Color(0xFF11111B),
          indicatorColor: Color(0xFF8B5CF6),
        ),
      ),
      routerConfig: _router,
    );
  }
}

class _Shell extends StatelessWidget {
  final Widget child;
  const _Shell({required this.child});

  int _indexFor(String loc) {
    if (loc.startsWith('/search')) return 1;
    if (loc.startsWith('/library')) return 2;
    if (loc.startsWith('/settings')) return 3;
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final loc = GoRouterState.of(context).uri.toString();
    final idx = _indexFor(loc);
    return Scaffold(
      body: Stack(
        children: [
          child,
          const Positioned(left: 0, right: 0, bottom: 0, child: _BottomStack()),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: idx,
        onDestinationSelected: (i) {
          final paths = ['/', '/search', '/library', '/settings'];
          context.go(paths[i]);
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.search), label: 'Search'),
          NavigationDestination(icon: Icon(Icons.library_music_outlined), selectedIcon: Icon(Icons.library_music), label: 'Library'),
          NavigationDestination(icon: Icon(Icons.settings_outlined), selectedIcon: Icon(Icons.settings), label: 'Settings'),
        ],
      ),
    );
  }
}

class _BottomStack extends StatelessWidget {
  const _BottomStack();
  @override
  Widget build(BuildContext context) {
    final player = context.watch<PlayerProvider>();
    final song = player.currentSong;
    if (song == null) return const SizedBox.shrink();
    if (player.mode == PlayerMode.floating) return const FloatingBubble();
    return MiniPlayer(onTap: () => context.push('/player'));
  }
}

class MiniPlayer extends StatelessWidget {
  final VoidCallback onTap;
  const MiniPlayer({super.key, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final player = context.watch<PlayerProvider>();
    final song = player.currentSong;
    if (song == null) return const SizedBox.shrink();
    final dur = player.duration;
    final pos = player.position;
    final progress = dur.inMilliseconds > 0 ? pos.inMilliseconds / dur.inMilliseconds : 0.0;
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 10),
      decoration: BoxDecoration(color: const Color(0xFF1B1B2B), borderRadius: BorderRadius.circular(18), boxShadow: const [BoxShadow(color: Colors.black45, blurRadius: 16)]),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          LinearProgressIndicator(value: progress.clamp(0, 1), minHeight: 2),
          ListTile(
            leading: Artwork(url: song.image, size: 46),
            title: Text(song.cleanTitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
            subtitle: Text(song.displayArtist, maxLines: 1, overflow: TextOverflow.ellipsis),
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                IconButton(icon: const Icon(Icons.skip_previous), onPressed: player.prev),
                IconButton(icon: Icon(player.isPlaying ? Icons.pause : Icons.play_arrow), onPressed: player.togglePlay),
                IconButton(icon: const Icon(Icons.skip_next), onPressed: player.next),
              ],
            ),
            onTap: onTap,
          ),
        ],
      ),
    );
  }
}

/// Draggable floating bubble (mobile minimized player parity).
/// Tap bubble -> controls (next / play-pause / prev + expand). Drag to move, long-press to restore.
class FloatingBubble extends StatefulWidget {
  const FloatingBubble({super.key});
  @override
  State<FloatingBubble> createState() => _FloatingBubbleState();
}

class _FloatingBubbleState extends State<FloatingBubble> {
  Offset _offset = const Offset(16, 140);
  bool _expanded = false;
  Offset? _dragStart;
  Offset? _posStart;
  bool _moved = false;

  @override
  Widget build(BuildContext context) {
    final player = context.watch<PlayerProvider>();
    final song = player.currentSong;
    if (song == null) return const SizedBox.shrink();
    final size = MediaQuery.of(context).size;
    final dx = _offset.dx.clamp(0.0, size.width - 72);
    final dy = _offset.dy.clamp(60.0, size.height - 220);

    return SizedBox(
      height: size.height,
      child: Stack(
        children: [
          Positioned(
            left: dx,
            top: dy,
            child: GestureDetector(
              onPanStart: (d) {
                _dragStart = d.globalPosition;
                _posStart = Offset(dx, dy);
                _moved = false;
              },
              onPanUpdate: (d) {
                if (_dragStart == null || _posStart == null) return;
                final delta = d.globalPosition - _dragStart!;
                if (delta.distance > 6) _moved = true;
                setState(() => _offset = _posStart! + delta);
              },
              onPanEnd: (_) {
                _dragStart = null;
                _posStart = null;
              },
              onTap: () {
                if (_moved) return;
                setState(() => _expanded = !_expanded);
              },
              onLongPress: () {
                player.setMode(PlayerMode.docked);
              },
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: Theme.of(context).colorScheme.primary, width: 2),
                      boxShadow: const [BoxShadow(color: Colors.black54, blurRadius: 12)],
                    ),
                    child: ClipOval(child: Artwork(url: song.image, size: 64)),
                  ),
                  if (_expanded) ...[
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(color: const Color(0xFF1B1B2B), borderRadius: BorderRadius.circular(20), boxShadow: const [BoxShadow(color: Colors.black45, blurRadius: 16)]),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          SizedBox(
                            width: 190,
                            child: Text(song.cleanTitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                          ),
                          Text(song.displayArtist, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.6))),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              IconButton(icon: const Icon(Icons.skip_previous), onPressed: player.prev),
                              IconButton(icon: Icon(player.isPlaying ? Icons.pause_circle_filled : Icons.play_circle_filled, size: 34), onPressed: player.togglePlay),
                              IconButton(icon: const Icon(Icons.skip_next), onPressed: player.next),
                              IconButton(
                                icon: const Icon(Icons.open_in_full, size: 18),
                                onPressed: () {
                                  player.setMode(PlayerMode.docked);
                                  context.push('/player');
                                },
                              ),
                            ],
                          ),
                          TextButton(
                            onPressed: () => player.setMode(PlayerMode.docked),
                            child: const Text('Restore player', style: TextStyle(fontSize: 12)),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
