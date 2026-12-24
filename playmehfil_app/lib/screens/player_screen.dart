import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/models.dart';
import '../state/library_provider.dart';
import '../state/player_provider.dart';
import '../widgets/common.dart';
import 'package:go_router/go_router.dart';

class PlayerScreen extends StatefulWidget {
  const PlayerScreen({super.key});
  @override
  State<PlayerScreen> createState() => _PlayerScreenState();
}

class _PlayerScreenState extends State<PlayerScreen> {
  bool _showLyrics = false;
  String? _lyrics;
  bool _lyricsLoading = false;

  Future<void> _loadLyrics(Song song) async {
    setState(() {
      _lyricsLoading = true;
      _lyrics = null;
    });
    try {
      final api = context.read<PlayerProvider>().api;
      final res = await api.lyrics(title: song.cleanTitle, artist: song.displayArtist, album: song.albumName, duration: song.durationSec);
      String? text;
      if (res is Map) {
        text = (res['plainLyrics'] ?? res['syncedLyrics'] ?? res['lyrics'])?.toString();
        if (text != null) {
          // Strip LRC timestamps for a clean read.
          text = text.replaceAll(RegExp(r'\[\d{2}:\d{2}(?:\.\d+)?\]'), '').trim();
        }
      }
      if (mounted) {
        setState(() {
          _lyrics = text;
          _lyricsLoading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _lyrics = 'Lyrics unavailable for this song.';
          _lyricsLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final player = context.watch<PlayerProvider>();
    final lib = context.watch<LibraryProvider>();
    final song = player.currentSong;

    if (song == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Now Playing')),
        body: const Center(child: Text('Nothing playing yet')),
      );
    }

    final pos = player.position;
    final dur = player.duration;
    final progress = dur.inMilliseconds > 0 ? (pos.inMilliseconds / dur.inMilliseconds).clamp(0.0, 1.0) : 0.0;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Now Playing'),
        actions: [
          IconButton(
            tooltip: 'Minimize to floating bubble',
            icon: const Icon(Icons.picture_in_picture_alt),
            onPressed: () {
              player.setMode(PlayerMode.floating);
              player.setFullScreen(false);
              context.pop();
            },
          ),
          IconButton(
            tooltip: 'Queue',
            icon: const Icon(Icons.queue_music),
            onPressed: () => showModalBottomSheet(
              context: context,
              isScrollControlled: true,
              builder: (_) => const QueueSheet(),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
        children: [
          Center(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: Artwork(url: song.image, size: 300, radius: BorderRadius.circular(24)),
            ),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(song.cleanTitle, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800), maxLines: 1, overflow: TextOverflow.ellipsis),
                    Text([song.displayArtist, if (song.albumName != null) song.albumName!].join(' • '), style: TextStyle(color: Colors.white.withOpacity(0.6)), maxLines: 1, overflow: TextOverflow.ellipsis),
                  ],
                ),
              ),
              IconButton(
                icon: Icon(lib.isLiked(song.id) ? Icons.favorite : Icons.favorite_border, color: lib.isLiked(song.id) ? Colors.redAccent : null),
                onPressed: () => lib.toggleLike(song),
              ),
              IconButton(
                tooltip: 'Download',
                icon: const Icon(Icons.download),
                onPressed: () async {
                  final ok = await player.downloadSong(song);
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ok ? 'Downloaded' : 'Download failed')));
                  }
                },
              ),
            ],
          ),
          const SizedBox(height: 16),
          Slider(
            value: progress,
            onChanged: (v) => player.seek(Duration(milliseconds: (v * dur.inMilliseconds).toInt())),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(fmtDur(pos)),
              Text(dur.inSeconds > 0 ? fmtDur(dur) : '--:--'),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              IconButton(
                icon: Icon(Icons.shuffle, color: player.shuffle ? Theme.of(context).colorScheme.primary : null),
                onPressed: player.toggleShuffle,
              ),
              IconButton(icon: const Icon(Icons.skip_previous, size: 36), onPressed: player.prev),
              CircleAvatar(
                radius: 34,
                backgroundColor: Theme.of(context).colorScheme.primary,
                child: IconButton(
                  icon: Icon(player.isPlaying ? Icons.pause : Icons.play_arrow, size: 36, color: Colors.black),
                  onPressed: player.togglePlay,
                ),
              ),
              IconButton(icon: const Icon(Icons.skip_next, size: 36), onPressed: player.next),
              IconButton(
                icon: Icon(player.repeatOne ? Icons.repeat_one : Icons.repeat, color: (player.repeatAll || player.repeatOne) ? Theme.of(context).colorScheme.primary : null),
                onPressed: player.cycleRepeat,
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.volume_down, size: 18),
              SizedBox(
                width: 160,
                child: Slider(value: player.player.volume, onChanged: (v) => player.setVolume(v)),
              ),
              const Icon(Icons.volume_up, size: 18),
            ],
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.bedtime),
              title: const Text('Sleep timer'),
              subtitle: Text(player.sleepRemaining == null ? 'Off' : 'Stops in ${fmtDur(player.sleepRemaining!)}'),
              trailing: PopupMenuButton<int>(
                onSelected: (m) => player.setSleepTimer(m == 0 ? null : Duration(minutes: m)),
                itemBuilder: (_) => const [
                  PopupMenuItem(value: 0, child: Text('Off')),
                  PopupMenuItem(value: 5, child: Text('5 minutes')),
                  PopupMenuItem(value: 15, child: Text('15 minutes')),
                  PopupMenuItem(value: 30, child: Text('30 minutes')),
                  PopupMenuItem(value: 60, child: Text('60 minutes')),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          FilledButton.tonalIcon(
            onPressed: () {
              setState(() => _showLyrics = !_showLyrics);
              if (_showLyrics && _lyrics == null && !_lyricsLoading) _loadLyrics(song);
            },
            icon: const Icon(Icons.lyrics),
            label: Text(_showLyrics ? 'Hide lyrics' : 'Show lyrics'),
          ),
          if (_showLyrics) ...[
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: _lyricsLoading
                    ? const Center(child: CircularProgressIndicator())
                    : Text(_lyrics ?? 'Tap again to load lyrics.', style: const TextStyle(height: 1.5)),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class QueueSheet extends StatelessWidget {
  const QueueSheet({super.key});
  @override
  Widget build(BuildContext context) {
    final player = context.watch<PlayerProvider>();
    return SafeArea(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Queue (${player.queue.length})', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.of(context).pop()),
              ],
            ),
          ),
          Flexible(
            child: ListView.builder(
              shrinkWrap: true,
              itemCount: player.queue.length,
              itemBuilder: (_, i) {
                final s = player.queue[i];
                final isCurrent = i == player.currentIndex;
                return ListTile(
                  leading: Artwork(url: s.image, size: 44),
                  title: Text(s.cleanTitle, style: TextStyle(fontWeight: isCurrent ? FontWeight.w700 : FontWeight.w400)),
                  subtitle: Text(s.displayArtist),
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (isCurrent) const Icon(Icons.graphic_eq, size: 18),
                      IconButton(icon: const Icon(Icons.remove_circle_outline), onPressed: () => player.removeFromQueue(i)),
                    ],
                  ),
                  onTap: () async {
                    await player.skipToIndex(i);
                    if (context.mounted) Navigator.of(context).pop();
                  },
                );
              },
            ),
          ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }
}
