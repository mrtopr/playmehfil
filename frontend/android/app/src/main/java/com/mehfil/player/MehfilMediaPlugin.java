package com.mehfil.player;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.Manifest;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Bridge between the web player store and the native playback service.
 * JS -> native: sync() pushes track/playback state for the lock-screen
 * notification + MediaSession. Native -> JS: media commands (lock screen,
 * headset, notification buttons) are forwarded as "mediaCommand" events.
 */
@CapacitorPlugin(name = "MehfilMedia", permissions = @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications"))
public class MehfilMediaPlugin extends Plugin {

    public static final String ACTION_MEDIA_COMMAND = "com.mehfil.player.MEDIA_COMMAND";

    private BroadcastReceiver commandReceiver;

    @Override
    public void load() {
        commandReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                JSObject data = new JSObject();
                data.put("command", intent.getStringExtra("command"));
                if (intent.hasExtra("positionMs")) {
                    data.put("positionMs", intent.getLongExtra("positionMs", 0));
                }
                notifyListeners("mediaCommand", data);
            }
        };
        IntentFilter filter = new IntentFilter(ACTION_MEDIA_COMMAND);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(commandReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(commandReceiver, filter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (commandReceiver != null) {
            try { getContext().unregisterReceiver(commandReceiver); } catch (Exception ignored) {}
            commandReceiver = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void sync(PluginCall call) {
        // Stop the native surface entirely when nothing is queued any more.
        if (Boolean.FALSE.equals(call.getBoolean("hasSong"))) {
            Intent stop = new Intent(getContext(), PlaybackService.class);
            stop.setAction(PlaybackService.ACTION_STOP);
            try { getContext().startService(stop); } catch (Exception ignored) {}
            call.resolve();
            return;
        }

        Intent intent = new Intent(getContext(), PlaybackService.class);
        intent.setAction(PlaybackService.ACTION_SYNC);
        intent.putExtra("title", call.getString("title", "Unknown"));
        intent.putExtra("artist", call.getString("artist", "Unknown artist"));
        intent.putExtra("image", call.getString("image", ""));
        intent.putExtra("durationMs", call.getLong("durationMs", 0L));
        intent.putExtra("positionMs", call.getLong("positionMs", 0L));
        intent.putExtra("isPlaying", Boolean.TRUE.equals(call.getBoolean("isPlaying")));
        try {
            ContextCompat.startForegroundService(getContext(), intent);
        } catch (Exception e) {
            // Background FGS starts are restricted on newer Android; the
            // in-app MediaSession still covers the browser lock screen.
            try { getContext().startService(intent); } catch (Exception ignored) {}
        }
        call.resolve();
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notificationsCallback");
        } else {
            call.resolve();
        }
    }

    @PermissionCallback
    private void notificationsCallback(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void openLockscreen(PluginCall call) {
        Intent intent = new Intent(getContext(), LockscreenActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }
}
