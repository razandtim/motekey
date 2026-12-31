package ro.razandtim.motekey;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

import java.util.HashSet;
import java.util.Set;

public class KeyService extends AccessibilityService {
    static boolean running = false; // true only while Android really has the service connected
    // Presses we handled, so their repeats and releases are swallowed too. Per device: two remotes can be held at once.
    private final Set<Long> held = new HashSet<Long>();

    private final VolumePause volume = new VolumePause(new VolumePause.Tv() {
        private final Handler main = new Handler(Looper.getMainLooper());
        @Override public void watch(boolean buttons) {
            watchButtons(buttons);
            Log.i("motekey", buttons ? "Volume rests, watching the buttons again" : "Volume moved, not watching the buttons");
        }
        @Override public int level() { return getSystemService(AudioManager.class).getStreamVolume(AudioManager.STREAM_MUSIC); }
        @Override public void later(Runnable r, long ms) { main.postDelayed(r, ms); }
        @Override public void cancel(Runnable r) { main.removeCallbacks(r); }
    });
    private final BroadcastReceiver volumeMoved = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            if (i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1) != AudioManager.STREAM_MUSIC) return;
            int now = i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", -1);
            if (now != i.getIntExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", -1)) volume.moved();
        }
    };
    private boolean listening;

    private void watchButtons(boolean on) {
        AccessibilityServiceInfo info = getServiceInfo();
        if (info == null) return; // the service is gone
        if (on) info.flags |= AccessibilityServiceInfo.FLAG_REQUEST_FILTER_KEY_EVENTS;
        else info.flags &= ~AccessibilityServiceInfo.FLAG_REQUEST_FILTER_KEY_EVENTS;
        setServiceInfo(info);
    }

    private void listen(boolean on) {
        if (on == listening) return;
        listening = on;
        if (on) registerReceiver(volumeMoved, new IntentFilter("android.media.VOLUME_CHANGED_ACTION")); // only Android can send it
        else unregisterReceiver(volumeMoved);
    }

    @Override
    protected void onServiceConnected() {
        running = true;
        watchButtons(true);
        listen(true);
        Log.i("motekey", "Service connected");
        Link.sendState();
    }

    @Override
    public boolean onUnbind(Intent intent) {
        running = false;
        listen(false);
        volume.stop();
        Log.i("motekey", "Service disconnected");
        Link.sendState();
        return super.onUnbind(intent);
    }

    @Override
    protected boolean onKeyEvent(KeyEvent event) {
        int code = event.getKeyCode(), button = Buttons.indexOf(code);
        if (button < 0) {
            if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0 && !Buttons.fromController(event)) Link.light(code, Remote.model(event.getDevice()));
            return false; // the TV still gets it
        }

        Long press = ((long) event.getDeviceId() << 32) | code;
        if (event.getAction() == KeyEvent.ACTION_UP) return held.remove(press);
        if (event.getRepeatCount() > 0) return held.contains(press);
        held.remove(press);
        if (Buttons.fromController(event)) return false;
        if (!Link.toScreen(button, Remote.model(event.getDevice())) && !open(Buttons.CODES[button])) return false;
        held.add(press);
        return true;
    }

    /** Opens the app chosen for this button. False leaves the button to the TV. */
    private boolean open(int code) {
        String pkg = Buttons.target(this, code);
        if (pkg == null) {
            Log.i("motekey", "Button " + code + ": no app chosen, TV default");
            return false;
        }
        Intent i = Buttons.launchIntent(this, pkg);
        if (i == null) { // app was uninstalled: let the TV do its default
            Log.w("motekey", "Button " + code + ": cannot open " + pkg);
            return false;
        }
        try {
            startActivity(i);
        } catch (RuntimeException e) {
            Log.w("motekey", "Could not open " + pkg, e);
            return false;
        }
        Log.i("motekey", "Button " + code + " -> " + pkg);
        return true;
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent event) {}
    @Override public void onInterrupt() {}
}
