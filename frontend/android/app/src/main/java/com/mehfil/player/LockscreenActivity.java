package com.mehfil.player;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.SeekBar;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

/**
 * Custom fullscreen player shown over the Android lock screen.
 *
 * Opened by tapping the media notification (Android 12+ forbids background
 * activity launches, and a notification tap is user-initiated). When the
 * device is already unlocked it forwards straight to the main app instead.
 * Controls send transport intents to PlaybackService, which forwards them
 * to the web player store via MehfilMediaPlugin.
 */
public class LockscreenActivity extends AppCompatActivity {

    private TextView titleView;
    private TextView artistView;
    private TextView currentTimeView;
    private TextView durationView;
    private SeekBar seekBar;
    private ImageView artworkView;
    private ImageView backgroundView;
    private ImageButton playButton;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Bitmap lastArtwork = null;
    private boolean scrubbing = false;

    private final Runnable ticker = new Runnable() {
        @Override
        public void run() {
            refresh();
            handler.postDelayed(this, 500);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        KeyguardManager keyguard = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        boolean locked = keyguard != null && keyguard.isKeyguardLocked();
        if (!locked) {
            Intent main = new Intent(this, MainActivity.class);
            main.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            startActivity(main);
            finish();
            return;
        }

        // Show over the lock screen and wake the display (API 27+).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }

        setContentView(R.layout.activity_lockscreen);

        titleView = findViewById(R.id.lockscreen_title);
        artistView = findViewById(R.id.lockscreen_artist);
        currentTimeView = findViewById(R.id.lockscreen_current);
        durationView = findViewById(R.id.lockscreen_duration);
        seekBar = findViewById(R.id.lockscreen_seek);
        artworkView = findViewById(R.id.lockscreen_art);
        backgroundView = findViewById(R.id.lockscreen_bg);
        ImageButton prevButton = findViewById(R.id.lockscreen_prev);
        ImageButton nextButton = findViewById(R.id.lockscreen_next);
        playButton = findViewById(R.id.lockscreen_play);
        ImageButton closeButton = findViewById(R.id.lockscreen_close);

        prevButton.setOnClickListener(v -> sendCommand(PlaybackService.ACTION_PREV));
        nextButton.setOnClickListener(v -> sendCommand(PlaybackService.ACTION_NEXT));
        playButton.setOnClickListener(v -> sendCommand(
                PlaybackService.isPlaying ? PlaybackService.ACTION_PAUSE : PlaybackService.ACTION_PLAY));
        closeButton.setOnClickListener(v -> finish());

        seekBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar sb, int progress, boolean fromUser) {
                if (fromUser) currentTimeView.setText(formatTime(progress));
            }
            @Override public void onStartTrackingTouch(SeekBar sb) { scrubbing = true; }
            @Override public void onStopTrackingTouch(SeekBar sb) {
                scrubbing = false;
                Intent intent = serviceIntent(PlaybackService.ACTION_SEEK);
                intent.putExtra("positionMs", (long) sb.getProgress());
                startService(intent);
            }
        });

        refresh();
    }

    @Override
    protected void onResume() {
        super.onResume();
        handler.post(ticker);
    }

    @Override
    protected void onPause() {
        handler.removeCallbacks(ticker);
        super.onPause();
    }

    private void refresh() {
        titleView.setText(PlaybackService.currentTitle.isEmpty() ? "Mehfil" : PlaybackService.currentTitle);
        artistView.setText(PlaybackService.currentArtist);

        long duration = PlaybackService.durationMs;
        long position = PlaybackService.currentPositionMs();
        seekBar.setMax((int) Math.max(0, duration));
        if (!scrubbing) seekBar.setProgress((int) position);
        currentTimeView.setText(formatTime(position));
        durationView.setText(formatTime(duration));

        playButton.setImageResource(PlaybackService.isPlaying
                ? android.R.drawable.ic_media_pause
                : android.R.drawable.ic_media_play);

        Bitmap art = PlaybackService.artwork;
        if (art != lastArtwork) {
            lastArtwork = art;
            if (art != null) {
                artworkView.setImageBitmap(art);
                backgroundView.setImageBitmap(art);
                backgroundView.setAlpha(0.55f);
            }
        }
    }

    private void sendCommand(String action) {
        try {
            ContextCompat.startForegroundService(this, serviceIntent(action));
        } catch (Exception ignored) {
            try { startService(serviceIntent(action)); } catch (Exception ignored2) {}
        }
        // Optimistic icon flip; the next sync from JS confirms real state.
        handler.postDelayed(this::refresh, 200);
    }

    private Intent serviceIntent(String action) {
        Intent intent = new Intent(this, PlaybackService.class);
        intent.setAction(action);
        return intent;
    }

    private String formatTime(long ms) {
        long totalSec = ms / 1000;
        long min = totalSec / 60;
        long sec = totalSec % 60;
        return min + ":" + (sec < 10 ? "0" : "") + sec;
    }
}
