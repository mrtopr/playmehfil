# Mehfil — Flutter App

Native Flutter (Material 3) rebuild of Play Mehfil with full feature parity, reusing the same backend: `https://musicbackend-blush.vercel.app`

## Run

```powershell
cd playmehfil_app
flutter pub get
flutter run
# custom backend:
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3001
```

## Build

```powershell
flutter build apk --debug     # quick check
flutter build apk --release   # release (configure signing in android/app/build.gradle)
flutter build appbundle       # Play Store AAB
```

## Features (parity with web app)

- **Home** — hero, category chips (Romantic/Dance/Pop/...), Trending grid, Hot Right Now, New Albums, Featured Playlists, Popular Artists; pull-to-refresh
- **Search** — songs/albums/artists/playlists (Mehfil) + YouTube source toggle (stream-resolved playback)
- **Library** — Liked songs, Recently played, local playlists (create/delete), plays downloaded files offline
- **Collections** — album / playlist / artist detail pages with Play All + Shuffle
- **Artists** — Top Hindi Singers, Top Indian Rappers, Trending Artists
- **Player** — full-screen player: seek, next/prev, shuffle, repeat/repeat-one, volume, sleep timer, queue sheet (jump/remove), like, download, lyrics (plain text via `/api/lyrics`)
- **Mini player** — persistent bottom bar with progress
- **Floating bubble** — minimize to a draggable circular bubble; tap for next/play-pause/prev/expand, long-press to restore
- **Lock screen / notification** — background audio via `just_audio_background` + `audio_service` (media notification, headset/lock-screen controls, artwork)
- **Auth** — register/login/logout (JWT, persisted), session restore via `/api/auth/me`
- **Settings** — account, floating-player shortcut, sleep timer shortcut, about, web version link

## Stack

Flutter 3.35 · `just_audio`, `just_audio_background`, `audio_service`, `provider`, `go_router`, `http`, `cached_network_image`, `shared_preferences`, `path_provider`

## Android notes

- Permissions: `INTERNET`, `FOREGROUND_SERVICE(_MEDIA_PLAYBACK)`, `POST_NOTIFICATIONS`, `WAKE_LOCK`
- Media service + notification channel are declared in `android/app/src/main/AndroidManifest.xml`
- App icon still uses the Flutter default; replace `android/app/src/main/res/mipmap-*` / add `flutter_launcher_icons` with `assets/mehfil-logo.png` before release

## Structure

```text
lib/
  main.dart                  theme, router, shell, mini-player, floating bubble
  core/api_client.dart       backend client (data unwrapping, cache, auth header)
  core/models.dart           Song / MediaItem parsing + image/audio URL picking
  state/player_provider.dart queue/playback/history/sleep/downloads, floating mode
  state/library_provider.dart auth + liked/playlists (persisted)
  screens/                   home, search, library, collection, player, misc (artists/auth/settings)
  widgets/common.dart        artwork, cards, tiles, headers, loading/error views
```
