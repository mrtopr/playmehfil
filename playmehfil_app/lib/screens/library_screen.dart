import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../state/library_provider.dart';
import '../state/player_provider.dart';
import '../widgets/common.dart';

class LibraryScreen extends StatelessWidget {
  const LibraryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final lib = context.watch<LibraryProvider>();
    final player = context.watch<PlayerProvider>();
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Your Library', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            FilledButton.icon(
              onPressed: () async {
                final name = await showDialog<String>(
                  context: context,
                  builder: (_) {
                    final ctrl = TextEditingController();
                    return AlertDialog(
                      title: const Text('New playlist'),
                      content: TextField(controller: ctrl, autofocus: true, decoration: const InputDecoration(hintText: 'Playlist name')),
                      actions: [
                        TextButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Cancel')),
                        FilledButton(onPressed: () => Navigator.of(context).pop(ctrl.text.trim()), child: const Text('Create')),
                      ],
                    );
                  },
                );
                if (name != null && name.isNotEmpty) lib.createPlaylist(name);
              },
              icon: const Icon(Icons.add),
              label: const Text('Playlist'),
            ),
          ],
        ),
        const SectionHeader(title: 'Liked Songs'),
        if (lib.liked.isEmpty)
          const Text('Tap the heart on any song to save it here.')
        else
          ...lib.liked.asMap().entries.map(
                (e) => SongTile(song: e.value, index: e.key, onTap: () => player.playQueue(lib.liked, index: e.key)),
              ),
        const SectionHeader(title: 'Recently Played'),
        if (player.history.isEmpty)
          const Text('Songs you play will show up here.')
        else
          ...player.history.asMap().entries.map(
                (e) => SongTile(song: e.value, index: e.key, onTap: () => player.playQueue(player.history, index: e.key)),
              ),
        const SectionHeader(title: 'Your Playlists'),
        if (lib.playlists.isEmpty)
          const Text('Create a playlist to organize your music.')
        else
          ...lib.playlists.map(
            (p) => Card(
              child: ListTile(
                leading: const CircleAvatar(child: Icon(Icons.queue_music)),
                title: Text(p.name),
                subtitle: Text('${p.songs.length} songs'),
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline),
                  onPressed: () => lib.deletePlaylist(p.id),
                ),
                onTap: () => context.push('/library/playlist/${p.id}'),
              ),
            ),
          ),
      ],
    );
  }
}

class LocalPlaylistScreen extends StatelessWidget {
  final String playlistId;
  const LocalPlaylistScreen({super.key, required this.playlistId});

  @override
  Widget build(BuildContext context) {
    final lib = context.watch<LibraryProvider>();
    final player = context.watch<PlayerProvider>();
    LocalPlaylist? p;
    for (final e in lib.playlists) {
      if (e.id == playlistId) p = e;
    }
    if (p == null) {
      return Scaffold(appBar: AppBar(title: const Text('Playlist')), body: const Center(child: Text('Playlist not found')));
    }
    final playlist = p;
    return Scaffold(
      appBar: AppBar(title: Text(playlist.name)),
      body: playlist.songs.isEmpty
          ? const Center(child: Text('No songs yet. Add songs with the heart/menu from any song.'))
          : ListView(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
              children: [
                FilledButton.icon(
                  onPressed: () => player.playQueue(playlist.songs),
                  icon: const Icon(Icons.play_arrow),
                  label: const Text('Play All'),
                ),
                const SizedBox(height: 12),
                ...playlist.songs.asMap().entries.map(
                      (e) => SongTile(song: e.value, index: e.key, onTap: () => player.playQueue(playlist.songs, index: e.key)),
                    ),
              ],
            ),
    );
  }
}
