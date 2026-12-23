package com.mehfil.player;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.core.app.NotificationCompat;
import androidx.media.app.NotificationCompat.MediaStyle;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Foreground media-playback service.
 *
 * Owns the MediaSessionCompat the system lock screen / Bluetooth / headset
 * controls talk to, and the media notification. Transport actions are
 * broadcast to MehfilMediaPlugin, which forwards them to the web player
 * store — the WebView keeps owning the actual audio.
 *
 * Current track fields are static so LockscreenActivity can render them
 * without binding to the service.
 */
public class PlaybackService extends Service {

    public static final String ACTION_SYNC = "com.mehfil.player.action.SYNC";
    public static final String ACTION_PLAY = "com.mehfil.player.action.PLAY";
    public static final String ACTION_PAUSE = "com.mehfil.player.action.PAUSE";
    public static final String ACTION_NEXT = "com.mehfil.player.action.NEXT";
    public static final String ACTION_PREV = "com.mehfil.player.action.PREV";
    public static final String ACTION_STOP = "com.mehfil.player.action.STOP";
    public static final String ACTION_SEEK = "com.mehfil.player.action.SEEK";

    private static final int NOTIFICATION_ID = 1001;
    private static final String CHANNEL_ID = "mehfil_playback";

    // Latest synced state (read by LockscreenActivity).
    public static volatile String currentTitle = "";
    public static volatile String currentArtist = "";
    public static volatile String currentImage = "";
    public static volatile long durationMs = 0;
    public static volatile long positionMs = 0;
    public static volatile long positionAtMs = 0;
    public static volatile boolean isPlaying = false;
    public static volatile Bitmap artwork = null;

    private MediaSessionCompat mediaSession;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    public static long currentPositionMs() {
        if (isPlaying) {
            long elapsed = SystemClock.elapsedRealtime() - positionAtMs;
            long pos = positionMs + Math.max(0, elapsed);
            return durationMs > 0 ? Math.min(pos, durationMs) : pos;
        }
        return positionMs;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();

        mediaSession = new MediaSessionCompat(this, "MehfilMediaSession");
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() { command("play"); setPlayingOptimistic(true); }
            @Override public void onPause() { command("pause"); setPlayingOptimistic(false); }
            @Override public void onSkipToNext() { command("next"); }
            @Override public void onSkipToPrevious() { command("prev"); }
            @Override public void onStop() { command("stop"); setPlayingOptimistic(false); }
            @Override public void onSeekTo(long pos) {
                positionMs = pos;
                positionAtMs = SystemClock.elapsedRealtime();
                command("seek", pos);
                updateSessionState();
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) return START_NOT_STICKY;

        switch (intent.getAction()) {
            case ACTION_SYNC:
                currentTitle = extra(intent, "title", currentTitle);
                currentArtist = extra(intent, "artist", currentArtist);
                String image = extra(intent, "image", "");
                durationMs = intent.getLongExtra("durationMs", durationMs);
                positionMs = intent.getLongExtra("positionMs", positionMs);
                positionAtMs = SystemClock.elapsedRealtime();
                isPlaying = intent.getBooleanExtra("isPlaying", isPlaying);
                if (!image.equals(currentImage)) {
                    currentImage = image;
                    artwork = null;
                    loadArtwork(image);
                }
                updateSessionState();
                startForegroundWithNotification();
                break;
            case ACTION_PLAY:
                command("play"); setPlayingOptimistic(true); break;
            case ACTION_PAUSE:
                command("pause"); setPlayingOptimistic(false); break;
            case ACTION_NEXT:
                command("next"); break;
            case ACTION_PREV:
                command("prev"); break;
            case ACTION_SEEK:
                long pos = intent.getLongExtra("positionMs", positionMs);
                positionMs = pos;
                positionAtMs = SystemClock.elapsedRealtime();
                command("seek", pos);
                updateSessionState();
                break;
            case ACTION_STOP:
                isPlaying = false;
                updateSessionState();
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
                break;
            default:
                break;
        }
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onDestroy() {
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    // ── helpers ──────────────────────────────────────────────────────────

    private void command(String cmd) { command(cmd, -1); }

    private void command(String cmd, long seekPositionMs) {
        Intent broadcast = new Intent(MehfilMediaPlugin.ACTION_MEDIA_COMMAND);
        broadcast.setPackage(getPackageName());
        broadcast.putExtra("command", cmd);
        if (seekPositionMs >= 0) broadcast.putExtra("positionMs", seekPositionMs);
        sendBroadcast(broadcast);
    }

    private void setPlayingOptimistic(boolean playing) {
        // Anchor the position before flipping state so extrapolation is continuous.
        positionMs = currentPositionMs();
        positionAtMs = SystemClock.elapsedRealtime();
        isPlaying = playing;
        updateSessionState();
        startForegroundWithNotification();
    }

    private void updateSessionState() {
        if (mediaSession == null) return;

        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
                .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durationMs);
        if (artwork != null) {
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, artwork);
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_DISPLAY_ICON, artwork);
        }
        mediaSession.setMetadata(meta.build());

        int state = isPlaying ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED;
        long actions = PlaybackStateCompat.ACTION_PLAY
                | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_SKIP_TO_NEXT
                | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                | PlaybackStateCompat.ACTION_SEEK_TO
                | PlaybackStateCompat.ACTION_STOP;
        PlaybackStateCompat.Builder pb = new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(state, currentPositionMs(), isPlaying ? 1.0f : 0.0f,
                        SystemClock.elapsedRealtime());
        mediaSession.setPlaybackState(pb.build());
    }

    private Notification buildNotification() {
        Intent contentIntent = new Intent(this, LockscreenActivity.class);
        contentIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(this, 0, contentIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_media_play)
                .setContentTitle(currentTitle.isEmpty() ? "Mehfil" : currentTitle)
                .setContentText(currentArtist)
                .setLargeIcon(artwork)
                .setContentIntent(contentPi)
                .setDeleteIntent(serviceIntent(ACTION_STOP, 40))
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setShowWhen(false);

        builder.addAction(android.R.drawable.ic_media_previous, "Previous", serviceIntent(ACTION_PREV, 1));
        builder.addAction(isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                isPlaying ? "Pause" : "Play",
                serviceIntent(isPlaying ? ACTION_PAUSE : ACTION_PLAY, 2));
        builder.addAction(android.R.drawable.ic_media_next, "Next", serviceIntent(ACTION_NEXT, 3));

        MediaStyle style = new MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2);
        builder.setStyle(style);

        if (durationMs > 0) {
            builder.setProgress((int) durationMs, (int) Math.min(currentPositionMs(), durationMs), false);
        }
        return builder.build();
    }

    private void startForegroundWithNotification() {
        Notification notification = buildNotification();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Exception e) {
            // Android 14+ may reject FGS starts from background; notification
            // simply appears on the next foreground sync.
        }
    }

    private PendingIntent serviceIntent(String action, int requestCode) {
        Intent intent = new Intent(this, PlaybackService.class);
        intent.setAction(action);
        return PendingIntent.getService(this, requestCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void loadArtwork(final String url) {
        if (url == null || url.isEmpty()) return;
        new Thread(() -> {
            Bitmap decoded = null;
            try {
                HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(6000);
                conn.setRequestProperty("User-Agent", "MehfilAndroid");
                try (InputStream in = conn.getInputStream()) {
                    decoded = BitmapFactory.decodeStream(in);
                }
            } catch (Exception ignored) {}
            if (decoded != null && url.equals(currentImage)) {
                artwork = Bitmap.createScaledBitmap(decoded, 512, 512, true);
                mainHandler.post(() -> {
                    updateSessionState();
                    startForegroundWithNotification();
                });
            }
        }).start();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "Playback", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Mehfil music playback controls");
            channel.setShowBadge(false);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    private String extra(Intent intent, String key, String fallback) {
        String value = intent.getStringExtra(key);
        return value != null ? value : fallback;
    }
}
