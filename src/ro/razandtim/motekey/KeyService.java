package ro.razandtim.motekey;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

import java.util.HashSet;
import java.util.Set;

public class KeyService extends AccessibilityService {
    static boolean running = false; // true only while Android really has the service connected
    // Presses we handled, so their repeats and releases are swallowed too. Per device: two remotes can be held at once.
    private final Set<Long> held = new HashSet<Long>();

    private final VolumeHold volume = new VolumeHold(new VolumeHold.Tv() {
        private final Handler main = new Handler(Looper.getMainLooper());
        private AudioManager audio() { return (AudioManager) getSystemService(AUDIO_SERVICE); }
        @Override public int volume() { return audio().getStreamVolume(AudioManager.STREAM_MUSIC); }
        @Override public void step(int direction) {
            audio().adjustVolume(direction > 0 ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI);
        }
        @Override public boolean connected(int device) { return InputDevice.getDevice(device) != null; }
        @Override public void later(Runnable r, long ms) { main.postDelayed(r, ms); }
        @Override public void cancel(Runnable r) { main.removeCallbacks(r); }
    });

    @Override
    protected void onServiceConnected() {
        running = true;
        Log.i("motekey", "Service connected");
        Link.sendState();
    }

    @Override
    public boolean onUnbind(Intent intent) {
        running = false;
        volume.stop();
        Log.i("motekey", "Service disconnected");
        Link.sendState();
        return super.onUnbind(intent);
    }

    @Override
    protected boolean onKeyEvent(KeyEvent event) {
        int code = event.getKeyCode(), button = Buttons.indexOf(code);
        if (code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN) {
            if (event.getAction() == KeyEvent.ACTION_UP) volume.up(event.getDeviceId(), code);
            else if (event.getRepeatCount() == 0) volume.down(event.getDeviceId(), code, code == KeyEvent.KEYCODE_VOLUME_UP ? 1 : -1);
            else volume.stop(); // this TV does repeat it
            return false; // the TV still gets the button
        }
        if (button < 0) return false;

        Long press = ((long) event.getDeviceId() << 32) | code;
        if (event.getAction() == KeyEvent.ACTION_UP) return held.remove(press);
        if (event.getRepeatCount() > 0) return held.contains(press);
        held.remove(press);
        if (Buttons.fromController(event)) return false;
        if (!Link.toScreen(button) && !open(Buttons.CODES[button])) return false;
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
