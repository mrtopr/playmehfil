import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/models.dart';
import '../state/library_provider.dart';
import '../state/player_provider.dart';
import '../widgets/common.dart';
import 'collection_screen.dart';

const curatedSingers = ['Arijit Singh', 'Shreya Ghoshal', 'Sonu Nigam', 'Jubin Nautiyal', 'Neha Kakkar', 'Mohit Chauhan'];
const curatedRappers = ['Badshah', 'Divine', 'Raftaar', 'Emiway Bantai', 'MC Stan', 'KR\$NA'];

class ArtistsScreen extends StatefulWidget {
  const ArtistsScreen({super.key});
  @override
  State<ArtistsScreen> createState() => _ArtistsScreenState();
}

class _ArtistsScreenState extends State<ArtistsScreen> {
  late Future<Map<String, List<MediaItem>>> _future;

  @override
  void initState() {
    super.initState();
    _future = _load();
  }

  Future<List<MediaItem>> _fetchNames(List<String> names) async {
    final api = context.read<PlayerProvider>().api;
    final out = <MediaItem>[];
    for (final n in names) {
      try {
        final res = await api.searchArtists(n, limit: 1);
        final items = itemsOf(res is Map ? res['results'] : null, kind: 'artist');
        if (items.isNotEmpty) out.add(items.first);
      } catch (_) {}
    }
    return out;
  }

  Future<Map<String, List<MediaItem>>> _load() async {
    final singers = await _fetchNames(curatedSingers);
    final rappers = await _fetchNames(curatedRappers);
    List<MediaItem> trending = [];
    try {
      final api = context.read<PlayerProvider>().api;
      final modules = await api.modules(language: 'hindi,english');
      final trendingMap = modules is Map && modules['trending'] is Map ? Map<String, dynamic>.from(modules['trending'] as Map) : {};
      final songs = songsOf(trendingMap['songs']);
      final names = <String>{...['Diljit Dosanjh', 'Karan Aujla', 'AP Dhillon', 'King', 'MC Stan', 'Seedhe Maut', 'Talwiinder', 'Shubh', 'Sidhu Moose Wala', 'Anuv Jain', 'Prateek Kuhad']};
      for (final s in songs) {
        for (final n in s.displayArtist.split(',').map((e) => e.trim()).where((e) => e.length > 2)) {
          if (!names.contains(n)) names.add(n);
        }
      }
      trending = await _fetchNames(names.take(18).toList());
    } catch (_) {}
    return {'singers': singers, 'rappers': rappers, 'trending': trending};
  }

  Widget _row(List<MediaItem> items, BuildContext context) {
    if (items.isEmpty) return const Text('Unavailable right now.');
    return SizedBox(
      height: 190,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: items.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (_, i) => MediaCard(item: items[i], circle: true, onTap: () => context.push('/collection/artist/${items[i].id}')),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Discover Artists')),
      body: FutureBuilder<Map<String, List<MediaItem>>>(
        future: _future,
        builder: (context, snap) {
          if (snap.connectionState == ConnectionState.waiting) return const LoadingView();
          if (snap.hasError) return ErrorView(message: 'Could not load artists.', onRetry: () => setState(() => _future = _load()));
          final d = snap.data ?? {};
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
            children: [
              const Text('Explore top singers, rappers, and rising talents from across India.', style: TextStyle(color: Colors.white60)),
              const SectionHeader(title: 'Top Hindi Singers'),
              _row(d['singers'] ?? [], context),
              const SectionHeader(title: 'Top Indian Rappers'),
              _row(d['rappers'] ?? [], context),
              const SectionHeader(title: 'Trending Artists'),
              _row(d['trending'] ?? [], context),
            ],
          );
        },
      ),
    );
  }
}

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _pass = TextEditingController();
  bool _isLogin = true;
  bool _busy = false;
  String? _error;

  Future<void> _submit() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final auth = context.read<AuthProvider>();
      if (_isLogin) {
        await auth.login(_email.text, _pass.text);
      } else {
        await auth.register(_name.text, _email.text, _pass.text);
      }
      if (mounted) context.pop();
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceAll('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_isLogin ? 'Welcome back' : 'Create account')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          const Icon(Icons.library_music, size: 64),
          const SizedBox(height: 12),
          Text(_isLogin ? 'Sign in to Mehfil' : 'Join Mehfil', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800), textAlign: TextAlign.center),
          const SizedBox(height: 24),
          if (!_isLogin) ...[
            TextField(controller: _name, decoration: const InputDecoration(labelText: 'Name', border: OutlineInputBorder())),
            const SizedBox(height: 12),
          ],
          TextField(controller: _email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(controller: _pass, obscureText: true, decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: const TextStyle(color: Colors.redAccent)),
          ],
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _busy ? null : _submit,
            style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
            child: _busy ? const CircularProgressIndicator() : Text(_isLogin ? 'Sign In' : 'Create Account'),
          ),
          TextButton(
            onPressed: () => setState(() => _isLogin = !_isLogin),
            child: Text(_isLogin ? 'New here? Create an account' : 'Already have an account? Sign in'),
          ),
        ],
      ),
    );
  }
}

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final player = context.watch<PlayerProvider>();
    final user = auth.user;
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: CircleAvatar(child: Text((user?['name']?.toString() ?? 'G')[0].toUpperCase())),
              title: Text(user?['name']?.toString() ?? 'Guest'),
              subtitle: Text(user?['email']?.toString() ?? 'Sign in for sync & favorites'),
              trailing: auth.isAuthenticated
                  ? TextButton(onPressed: auth.logout, child: const Text('Sign out'))
                  : FilledButton(onPressed: () => context.push('/auth'), child: const Text('Sign in')),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.music_note),
                  title: const Text('Audio quality'),
                  subtitle: const Text('Highest available (up to 320kbps)'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.picture_in_picture_alt),
                  title: const Text('Floating player'),
                  subtitle: const Text('Minimize the player to use the draggable bubble'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () {
                    player.setMode(PlayerMode.floating);
                    context.pop();
                  },
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.bedtime),
                  title: const Text('Sleep timer'),
                  subtitle: Text(player.sleepRemaining == null ? 'Off' : 'Active'),
                  onTap: () => context.push('/player'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.info_outline),
                  title: const Text('About Mehfil'),
                  subtitle: const Text('Mehfil — Suno Dil Se'),
                  onTap: () => showAboutDialog(
                    context: context,
                    applicationName: 'Mehfil',
                    applicationVersion: '1.0.0',
                    children: const [Text('Stream Bollywood and Indian music with AI recommendations and seamless playback.')],
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.web),
                  title: const Text('Open web version'),
                  subtitle: const Text('playmehfil.vercel.app'),
                  onTap: () => launchUrl(Uri.parse('https://playmehfil.vercel.app'), mode: LaunchMode.externalApplication),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text('Backend: musicbackend-blush.vercel.app', style: TextStyle(color: Colors.white.withOpacity(0.4), fontSize: 12), textAlign: TextAlign.center),
        ],
      ),
    );
  }
}

class CollectionRoute {
  static Widget page(String type, String id) => CollectionScreen(type: type, id: id);
}
