import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/models.dart';
import '../state/library_provider.dart';
import '../state/player_provider.dart';

String fmtDur(Duration d) {
  final m = d.inMinutes;
  final s = d.inSeconds.remainder(60).toString().padLeft(2, '0');
  return '$m:$s';
}

class Artwork extends StatelessWidget {
  final String url;
  final double size;
  final BorderRadius? radius;
  const Artwork({super.key, required this.url, this.size = 48, this.radius});

  @override
  Widget build(BuildContext context) {
    final r = radius ?? BorderRadius.circular(size * 0.16);
    Widget placeholder = Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: const Color(0xFF1E1E2E), borderRadius: r),
      child: const Icon(Icons.music_note, color: Colors.white38),
    );
    if (url.isEmpty) return placeholder;
    return ClipRRect(
      borderRadius: r,
      child: CachedNetworkImage(
        imageUrl: url,
        width: size,
        height: size,
        fit: BoxFit.cover,
        placeholder: (_, __) => placeholder,
        errorWidget: (_, __, ___) => placeholder,
      ),
    );
  }
}

class SongCard extends StatelessWidget {
  final Song song;
  final VoidCallback onTap;
  const SongCard({super.key, required this.song, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final player = context.watch<PlayerProvider>();
    final isCurrent = player.currentSong?.id == song.id;
    final isPlaying = isCurrent && player.isPlaying;
    return LayoutBuilder(
      builder: (context, c) {
        final artSize = (c.maxWidth.isFinite && c.maxWidth < 150) ? c.maxWidth : 150.0;
        return Container(
          width: artSize,
          height: artSize + 40, // extra space for title/artist + EQ bar
          decoration: BoxDecoration(
            color: const Color(0xFF1E1E2E),
            borderRadius: BorderRadius.circular(16),
            boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 8)],
          ),
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              // Artwork
              Positioned(
                left: 0,
                right: 0,
                top: 0,
                height: artSize,
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: Artwork(url: song.image, size: artSize),
                ),
              ),
              // EQ bar when current song (bottom-left)
              if (isCurrent)
                Positioned(
                  left: 8,
                  bottom: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(20)),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _eqBar(0.5),
                        _eqBar(0.9),
                        _eqBar(0.7),
                      ],
                    ),
                  ),
                ),
              // Play/pause button at bottom-right
              Positioned(
                right: 8,
                bottom: 8,
                child: CircleAvatar(
                  radius: 16,
                  backgroundColor: Theme.of(context).colorScheme.primary,
                  child: Icon(isPlaying ? Icons.pause : Icons.play_arrow, size: 18, color: Colors.black),
                ),
              ),
              // Title and artist
              Positioned(
                left: 8,
                bottom: 8,
                right: 8,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      song.cleanTitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                    ),
                    Text(
                      song.displayArtist,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 12, color: Colors.white.withOpacity(0.55)),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _eqBar(double h) => Container(
        margin: const EdgeInsets.symmetric(horizontal: 1),
        width: 3,
        height: 10 * h + 4,
        decoration: BoxDecoration(color: const Color(0xFF8B5CF6), borderRadius: BorderRadius.circular(2)),
      );
}

class MediaCard extends StatelessWidget {
  final MediaItem item;
  final VoidCallback onTap;
  final bool circle;
  const MediaCard({super.key, required this.item, required this.onTap, this.circle = false});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final base = circle ? 130.0 : 140.0;
        final artSize = (c.maxWidth.isFinite && c.maxWidth < base) ? c.maxWidth : base;
        return SizedBox(
          width: artSize,
          child: InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ClipOval(child: circle ? Artwork(url: item.image, size: artSize, radius: BorderRadius.circular(artSize / 2)) : Artwork(url: item.image, size: artSize)),
                const SizedBox(height: 8),
                Text(item.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                if (item.subtitle.isNotEmpty)
                  Text(item.subtitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12, color: Colors.white.withOpacity(0.55))),
              ],
            ),
          ),
        );
      },
    );
  }
}

class SectionHeader extends StatelessWidget {
  final String title;
  final VoidCallback? onMore;
  const SectionHeader({super.key, required this.title, this.onMore});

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

class SongTile extends StatelessWidget {
  final Song song;
  final int index;
  final VoidCallback onTap;
  final List<Song>? queue;
  const SongTile({super.key, required this.song, required this.index, required this.onTap, this.queue});

  @override
  Widget build(BuildContext context) {
    final player = context.watch<PlayerProvider>();
    final lib = context.watch<LibraryProvider>();
    final isCurrent = player.currentSong?.id == song.id;
    return ListTile(
      leading: Artwork(url: song.image, size: 48),
      title: Text(song.cleanTitle, maxLines: 1, overflow: TextOverflow.ellipsis,
          style: TextStyle(fontWeight: isCurrent ? FontWeight.w700 : FontWeight.w500, color: isCurrent ? Theme.of(context).colorScheme.primary : null)),
      subtitle: Text(song.displayArtist, maxLines: 1, overflow: TextOverflow.ellipsis),
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (song.durationSec != null) Text(fmtDur(Duration(seconds: song.durationSec!)), style: const TextStyle(fontSize: 12, color: Colors.white54)),
          IconButton(
            icon: Icon(lib.isLiked(song.id) ? Icons.favorite : Icons.favorite_border, color: lib.isLiked(song.id) ? Colors.redAccent : null),
            onPressed: () => lib.toggleLike(song),
          ),
          PopupMenuButton<String>(
            onSelected: (v) async {
              if (v == 'download') {
                final ok = await player.downloadSong(song);
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ok ? 'Downloaded for offline' : 'Download failed')));
                }
              } else if (v == 'queue') {
                player.queue.add(song);
                player.poke();
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Added to queue')));
              }
            },
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'queue', child: Text('Add to queue')),
              PopupMenuItem(value: 'download', child: Text('Download')),
            ],
          ),
        ],
      ),
      onTap: onTap,
    );
  }
}

class LoadingView extends StatelessWidget {
  const LoadingView({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Padding(padding: EdgeInsets.all(32), child: CircularProgressIndicator()));
}

class ErrorView extends StatelessWidget {
  final String message;
  final VoidCallback? onRetry;
  const ErrorView({super.key, required this.message, this.onRetry});
  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.cloud_off, size: 48, color: Colors.white38),
              const SizedBox(height: 12),
              Text(message, textAlign: TextAlign.center),
              if (onRetry != null) ...[
                const SizedBox(height: 12),
                FilledButton(onPressed: onRetry, child: const Text('Retry')),
              ],
            ],
          ),
        ),
      );
}