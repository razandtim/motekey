package ro.razandtim.motekey;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.BroadcastReceiver;
import android.content.IntentFilter;
import android.media.AudioManager;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.ContentObserver;
import android.graphics.Bitmap;
import android.hardware.input.InputManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;
import android.provider.Settings;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Shows screen/index.html, which draws everything, and connects it to the TV. Runs in the ":screen" process. */
public class MainActivity extends Activity {
    private static final int NAVY = 0xff14213d;
    private static final String SCREEN = "https://motekey.invalid/"; // never leaves the TV: every request is answered below
    private static MainActivity current;

    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView web;
    private Updater updater;
    private Messenger link;
    private Bundle state; // the last STATE from Link
    private boolean pageReady, front;
    private boolean listening; // to the volume

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        current = this;
        updater = new Updater(this, new Updater.Listener() {
            @Override public void onUpdate(JSONObject news) { tell("update", news); }
        }, new Updater.Listener() {
            @Override public void onUpdate(JSONObject news) { tell("mine", news); }
        });
        try {
            web = new WebView(this);
        } catch (RuntimeException e) { // Android System WebView is missing, or being updated right now
            Log.e("motekey", "No WebView", e);
            TextView t = new TextView(this);
            t.setText("motekey needs Android System WebView. Update it in the Play Store, then open motekey again.");
            t.setTextSize(24);
            t.setPadding(96, 96, 96, 96);
            setContentView(t);
            return;
        }
        web.setBackgroundColor(NAVY);
        web.setFocusable(false); // keys come through dispatchKeyEvent
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setTextZoom(100);
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Native(), "Native");
        setContentView(web);
        for (View v = web; v != null; v = v.getParent() instanceof View ? (View) v.getParent() : null) noFocusFrame(v);
        getContentResolver().registerContentObserver(
            Settings.Secure.getUriFor(Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES), false, switched);
        web.loadUrl(SCREEN + "index.html");
        bindService(new Intent(this, Link.class), connection, BIND_AUTO_CREATE);
    }

    /** Android frames whatever has the focus, here the whole screen. Public since Android 8, but this builds against an older SDK. */
    private static void noFocusFrame(View v) {
        try {
            View.class.getMethod("setDefaultFocusHighlightEnabled", boolean.class).invoke(v, false);
        } catch (ReflectiveOperationException e) {
            Log.w("motekey", "Could not turn off the focus frame", e);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) { // opened again from the TV's home screen
        super.onNewIntent(intent);
        tell("open");
        updater.check(true);
    }

    @Override
    protected void onResume() {
        super.onResume();
        front = true;
        toLink(Message.obtain(null, Link.FRONT, 1, 0));
        if (!listening) registerReceiver(volumeMoved, new IntentFilter("android.media.VOLUME_CHANGED_ACTION"));
        if (!listening) getSystemService(InputManager.class).registerInputDeviceListener(devices, main);
        listening = true;
        if (web != null) web.onResume();
        if (pageReady) {
            refresh();
            tell("back");
        }
    }

    @Override
    protected void onPause() {
        front = false;
        toLink(Message.obtain(null, Link.FRONT, 0, 0));
        if (pageReady) tell("release"); // the button comes up somewhere else
        if (web != null) web.onPause();
        if (listening) {
            unregisterReceiver(volumeMoved);
            getSystemService(InputManager.class).unregisterInputDeviceListener(devices);
        }
        listening = false;
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (current == this) current = null;
        main.removeCallbacksAndMessages(null);
        updater.close();
        if (web != null) {
            getContentResolver().unregisterContentObserver(switched);
            unbindService(connection);
            setContentView(new TextView(this));
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    // ---- Keys

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        String key = web == null ? null : name(event.getKeyCode());
        if (key == null) return super.dispatchKeyEvent(event);
        boolean arrow = !key.equals("ok") && !key.equals("back");
        if (event.getAction() == KeyEvent.ACTION_DOWN && (arrow || event.getRepeatCount() == 0)) {
            if (pageReady) tell("press", key, !Buttons.fromController(event), Remote.model(event.getDevice())); // the drawn remote lights up only for a remote
            else if (key.equals("back")) finish();
        }
        if (event.getAction() == KeyEvent.ACTION_DOWN && key.equals("ok") && event.getRepeatCount() == 3 && pageReady) tell("hold"); // about half a second
        if (event.getAction() == KeyEvent.ACTION_UP && key.equals("ok") && pageReady) tell("release");
        return true;
    }

    /** What a key of a remote, keyboard or controller does here, or null to leave it to the TV. */
    private static String name(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_UP: return "up";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "down";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "left";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "right";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: return "ok";
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
            case KeyEvent.KEYCODE_DEL:
            case KeyEvent.KEYCODE_BUTTON_B: return "back";
            default: return null;
        }
    }

    /** A button that does nothing in motekey, but is drawn on some remotes. */
    private static String lit(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_HOME: return "home";
            case KeyEvent.KEYCODE_VOLUME_MUTE: return "mute";
            case KeyEvent.KEYCODE_ASSIST:
            case KeyEvent.KEYCODE_SEARCH:
            case 231: return "assist"; // KEYCODE_VOICE_ASSIST
            case KeyEvent.KEYCODE_POWER: return "power";
            case KeyEvent.KEYCODE_TV_INPUT: return "input";
            default: return null;
        }
    }

    /** Android TV shows the volume buttons to no app, so this goes by the volume itself. */
    private final BroadcastReceiver volumeMoved = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            if (!pageReady || i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1) != AudioManager.STREAM_MUSIC) return;
            int by = i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", 0) - i.getIntExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", 0);
            if (by != 0) tell("light", by > 0 ? "louder" : "quieter");
        }
    };

    /** A remote was connected, or went to sleep. Each one is several input devices, so this waits for the last. */
    private final InputManager.InputDeviceListener devices = new InputManager.InputDeviceListener() {
        @Override public void onInputDeviceAdded(int id) { soon(); }
        @Override public void onInputDeviceRemoved(int id) { soon(); }
        @Override public void onInputDeviceChanged(int id) {}
        private void soon() {
            main.removeCallbacks(remotes);
            main.postDelayed(remotes, 400);
        }
    };
    private final Runnable remotes = new Runnable() {
        @Override public void run() {
            new Thread() { @Override public void run() { sendRemotes(); } }.start();
        }
    };

    // ---- KeyService, in the main process

    private final Messenger inbox = new Messenger(new Handler(Looper.getMainLooper()) {
        @Override public void handleMessage(Message m) {
            if (m.what == Link.STATE) {
                state = m.getData();
                sendButtons();
                sendPower();
            } else if (m.what == Link.KEY && pageReady) {
                tell("app", m.arg1, m.getData().getString("model"));
            } else if (m.what == Link.LIGHT && pageReady && lit(m.arg1) != null) {
                tell("light", lit(m.arg1), m.getData().getString("model"));
            }
        }
    });

    private final ServiceConnection connection = new ServiceConnection() {
        @Override public void onServiceConnected(ComponentName name, IBinder binder) {
            link = new Messenger(binder);
            Message hello = Message.obtain(null, Link.HELLO);
            hello.replyTo = inbox;
            toLink(hello);
            toLink(Message.obtain(null, Link.FRONT, front ? 1 : 0, 0));
        }
        @Override public void onServiceDisconnected(ComponentName name) { link = null; } // Android connects it again
    };

    private void toLink(Message m) {
        if (link == null) return;
        try {
            link.send(m);
        } catch (RemoteException e) {
            Log.w("motekey", "The main process is gone", e);
        }
    }

    // ---- To the screen

    private void refresh() {
        sendApps();
        sendButtons();
        sendPower();
    }

    private void sendButtons() {
        if (state == null) return;
        String[] pkgs = state.getStringArray("pkgs"), labels = state.getStringArray("labels");
        JSONArray list = new JSONArray();
        try {
            for (int i = 0; i < pkgs.length; i++) list.put(new JSONObject().put("pkg", pkgs[i]).put("label", labels[i]));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        tell("buttons", list);
    }

    private final Runnable stuck = new Runnable() {
        @Override public void run() { tell("power", "stuck"); }
    };

    /** motekey was turned on or off in Accessibility settings, or by the installer. */
    private final ContentObserver switched = new ContentObserver(main) {
        @Override public void onChange(boolean self) { sendPower(); }
    };

    private void sendPower() {
        main.removeCallbacks(stuck);
        if (state == null) return;
        if (!serviceOn()) tell("power", "off");
        else if (state.getBoolean("running")) tell("power", "on");
        else main.postDelayed(stuck, 2000); // Android needs a moment to start it
    }

    private boolean serviceOn() {
        String on = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        if (on == null) return false;
        ComponentName me = new ComponentName(this, KeyService.class);
        for (String s : on.split(":")) if (me.equals(ComponentName.unflattenFromString(s))) return true;
        return false;
    }

    /** Every app that can be opened, and the remotes. Reading them takes a moment, so not on the main thread. */
    private void sendApps() {
        new Thread() {
            @Override public void run() {
                PackageManager pm = getPackageManager();
                Set<String> seen = new HashSet<String>();
                JSONArray list = new JSONArray();
                try {
                    for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER}) {
                        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(cat), 0)) {
                            String pkg = r.activityInfo.packageName;
                            if (!seen.add(pkg)) continue;
                            long stamp = 0; // changes when the app is updated, so a new icon is read again
                            try { stamp = pm.getPackageInfo(pkg, 0).lastUpdateTime; } catch (PackageManager.NameNotFoundException e) { continue; }
                            list.put(new JSONObject().put("pkg", pkg).put("stamp", stamp)
                                .put("label", r.activityInfo.applicationInfo.loadLabel(pm).toString()));
                        }
                    }
                    if (Buttons.allApps(MainActivity.this) != null) list.put(new JSONObject().put("pkg", Buttons.ALL_APPS).put("stamp", 0).put("label", "All apps"));
                    tell("apps", list);
                } catch (JSONException e) {
                    throw new IllegalStateException(e);
                }
                sendRemotes();
            }
        }.start();
    }

    /** Not on the main thread either. */
    private void sendRemotes() {
        JSONArray list = new JSONArray();
        try {
            for (Remote r : Remote.all(this)) list.put(new JSONObject().put("name", r.name).put("model", r.model).put("on", r.connected));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        tell("remotes", list);
    }

    /** Calls motekey.what(args...) in screen.js. From any thread. */
    private void tell(String what, Object... args) {
        StringBuilder js = new StringBuilder("motekey.").append(what).append('(');
        for (int i = 0; i < args.length; i++) {
            Object a = args[i];
            js.append(i > 0 ? "," : "").append(a instanceof String ? JSONObject.quote((String) a) : a.toString());
        }
        final String call = js.append(')').toString();
        main.post(new Runnable() {
            @Override public void run() { if (web != null && pageReady) web.evaluateJavascript(call, null); }
        });
    }

    static void installEnded(String how) {
        try {
            if (current != null) current.tell("update", Updater.news(how, false));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    // ---- From the screen

    private SharedPreferences prefs() { return getSharedPreferences("screen", Context.MODE_PRIVATE); }

    /** Called by screen.js, on a background thread. Only our own files are ever loaded, so nothing else can reach it. */
    private final class Native {
        @JavascriptInterface public String start() throws JSONException {
            JSONObject looks = new JSONObject();
            for (Map.Entry<String, ?> e : prefs().getAll().entrySet()) if (e.getKey().startsWith("look_")) looks.put(e.getKey().substring(5), e.getValue());
            String model = prefs().getString("model", ""), old = prefs().getString("look", ""); // 1.1 kept one design, for the remote it had
            if (!model.isEmpty() && !old.isEmpty() && !looks.has(model)) looks.put(model, old);
            return new JSONObject().put("first", !prefs().getBoolean("welcomed", false))
                .put("remote", prefs().getBoolean("remote", true)).put("turn", prefs().getInt("turn", 0))
                .put("model", model).put("looks", looks).put("version", Updater.installedVersion(MainActivity.this)).toString();
        }

        @JavascriptInterface public void ready() {
            main.post(new Runnable() {
                @Override public void run() {
                    pageReady = true;
                    refresh();
                    updater.check(true);
                }
            });
        }

        @JavascriptInterface public void set(final int button, final String pkg, final String label) {
            main.post(new Runnable() {
                @Override public void run() {
                    Log.i("motekey", "Set button " + button + " to " + pkg);
                    if (state != null) { // kept in step, so a refresh does not bring the old choice back
                        state.getStringArray("pkgs")[button] = pkg;
                        state.getStringArray("labels")[button] = label;
                    }
                    Message m = Message.obtain(null, Link.SET, button, 0);
                    Bundle b = new Bundle();
                    b.putString("pkg", pkg);
                    b.putString("label", label);
                    m.setData(b);
                    toLink(m);
                }
            });
        }

        @JavascriptInterface public void welcomed() { prefs().edit().putBoolean("welcomed", true).apply(); }
        /** Which start animation comes next. */
        @JavascriptInterface public void turn(int next) { prefs().edit().putInt("turn", next).apply(); }
        @JavascriptInterface public void showRemote(boolean show) { prefs().edit().putBoolean("remote", show).apply(); }
        /** The remote seen last, so the right one is drawn at once next time. */
        @JavascriptInterface public void model(String model) { prefs().edit().putString("model", model).apply(); }
        /** "zoom", "dots" or "pills" for this remote, or empty for its own design. */
        @JavascriptInterface public void look(String model, String look) { prefs().edit().putString("look_" + model, look).apply(); }

        /** The TV's screen for pairing a remote, which Android TV calls "Add accessory". Where that is missing, all Settings. */
        @JavascriptInterface public void pair() {
            main.post(new Runnable() {
                @Override public void run() {
                    for (String screen : new String[]{"com.google.android.intent.action.CONNECT_INPUT", Settings.ACTION_BLUETOOTH_SETTINGS, Settings.ACTION_SETTINGS}) {
                        try {
                            startActivity(new Intent(screen));
                            return;
                        } catch (ActivityNotFoundException | SecurityException e) {
                            Log.w("motekey", "This TV does not open " + screen, e);
                        }
                    }
                    Toast.makeText(MainActivity.this, "Open Settings > Remotes & Accessories", Toast.LENGTH_LONG).show();
                }
            });
        }
        @JavascriptInterface public void check() { updater.check(false); }
        @JavascriptInterface public void install() { updater.install(); }
        @JavascriptInterface public void notes() { updater.mine(); }

        @JavascriptInterface public void leave() {
            main.post(new Runnable() { @Override public void run() { finish(); } });
        }

        @JavascriptInterface public void settings() {
            main.post(new Runnable() {
                @Override public void run() {
                    try {
                        startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
                    } catch (ActivityNotFoundException e) {
                        Toast.makeText(MainActivity.this, "Open Settings > System > Accessibility", Toast.LENGTH_LONG).show();
                    }
                }
            });
        }
    }

    /** Answers every request from the APK, or with an app's icon. Nothing is fetched from the internet. */
    private final class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            String path = url.startsWith(SCREEN) ? request.getUrl().getPath().substring(1) : "";
            try {
                if (path.startsWith("icon/")) return file("image/png", icon(path.substring(5)));
                if (path.equals("index.html")) return file("text/html", getAssets().open(path));
                if (path.equals("screen.css")) return file("text/css", getAssets().open(path));
                if (path.equals("screen.js")) return file("text/javascript", getAssets().open(path));
                if (path.equals("Outfit.ttf")) return file("font/ttf", getAssets().open(path));
            } catch (IOException | PackageManager.NameNotFoundException | RuntimeException e) {
                Log.w("motekey", "Could not load " + path, e);
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) { return true; }

        private WebResourceResponse file(String type, InputStream in) {
            return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, 200, "OK",
                Collections.singletonMap("Cache-Control", type.equals("image/png") ? "max-age=86400" : "no-cache"), in);
        }

        private InputStream icon(String pkg) throws PackageManager.NameNotFoundException {
            ByteArrayOutputStream png = new ByteArrayOutputStream();
            Icons.round(getPackageManager().getApplicationIcon(pkg)).compress(Bitmap.CompressFormat.PNG, 100, png);
            return new ByteArrayInputStream(png.toByteArray());
        }
    }
}
