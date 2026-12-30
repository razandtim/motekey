package ro.razandtim.motekey;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;

/**
 * The app buttons of every remote motekey knows. Which of them a remote has, and where they sit, is in screen.js.
 * The RC833A's codes were captured from a TCL 50C6K. The RC833's (TCL Home, Web, 4065) come from a TCL 55C655,
 * https://github.com/Gathin23/cleanyourtv/pull/2830
 * The Chromecast's (190, 191) come from https://github.com/simbasjungles/free-my-tv/pull/485
 * The Xiaomi's (193, 194, 190, 192, 284) come from https://github.com/Gathin23/cleanyourtv/tree/main/examples/xiaomi-mitv-afmu1
 * and its neighbours, where several owners read the same ones.
 * Only the main process reads and writes the choices (see Link), so the two processes never disagree.
 */
final class Buttons {
    /** Netflix, Prime Video, YouTube, Media Player, TCL Channel, Disney+, TCL Home, Web, Xiaomi TV+, Apps. screen.js counts on this order: only add at the end. */
    static final int[] CODES = {4062, 4099, 190, 4057, 4020, 4141, 4137, 4159, 192, 284};
    /** Some RC833 remotes send this for YouTube. It is the same button, so it shares YouTube's choice. */
    private static final int YOUTUBE_TOO = 4065;
    /** The Chromecast remote's Netflix button. The same button as a TCL remote's, so it shares its choice. */
    private static final int NETFLIX_TOO = 191;
    /** The Xiaomi remote's Netflix and Prime Video, in the same way. */
    private static final int NETFLIX_XIAOMI = 193, PRIME_XIAOMI = 194;

    /** Chosen like an app: the TV's own list of all apps. The same word is in screen.js. */
    static final String ALL_APPS = "motekey:all-apps";

    private Buttons() {}

    /** Position of this app button in CODES, or -1 for any other key. */
    static int indexOf(int code) {
        if (code == YOUTUBE_TOO) code = 190;
        if (code == NETFLIX_TOO || code == NETFLIX_XIAOMI) code = 4062;
        if (code == PRIME_XIAOMI) code = 4099;
        for (int i = 0; i < CODES.length; i++) if (CODES[i] == code) return i;
        return -1;
    }

    /** The codes 190 to 194 are also "button 3" to "button 7" on some game controllers. Only a controller has sticks. */
    static boolean fromController(KeyEvent event) {
        InputDevice d = event.getDevice();
        return d != null && d.getMotionRange(MotionEvent.AXIS_X, InputDevice.SOURCE_JOYSTICK) != null;
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("buttons", Context.MODE_PRIVATE);
    }

    /** Package chosen for this button, or null to keep the TV's own behaviour. */
    static String target(Context c, int code) {
        return prefs(c).getString("key_" + code, null);
    }

    /** The chosen app's name, kept so it can still be shown after the app is uninstalled. */
    static String label(Context c, int code) {
        String pkg = target(c, code), saved = prefs(c).getString("label_" + code, null);
        if (pkg == null || saved != null) return saved;
        try { // chosen in 0.0.1, which did not save names
            PackageManager pm = c.getPackageManager();
            saved = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
            prefs(c).edit().putString("label_" + code, saved).apply();
            return saved;
        } catch (PackageManager.NameNotFoundException e) {
            return pkg;
        }
    }

    static void setTarget(Context c, int code, String pkg, String label) {
        SharedPreferences.Editor e = prefs(c).edit();
        if (pkg == null) e.remove("key_" + code).remove("label_" + code);
        else e.putString("key_" + code, pkg).putString("label_" + code, label);
        e.apply();
    }

    /** What Android itself does for the Apps button (PhoneWindowManager.launchAllAppsAction), or null if this TV has no such list. */
    static Intent allApps(Context c) {
        PackageManager pm = c.getPackageManager();
        ResolveInfo home = pm.resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0x00100000); // MATCH_SYSTEM_ONLY, which the SDK this builds against does not have yet
        if (home == null) return null;
        Intent i = new Intent(Intent.ACTION_ALL_APPS).setPackage(home.activityInfo.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ResolveInfo list = pm.resolveActivity(i, 0);
        if (list == null || !list.activityInfo.exported) return null;
        String permission = list.activityInfo.permission;
        return permission == null || c.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED ? i : null;
    }

    static Intent launchIntent(Context c, String pkg) {
        if (pkg.equals(ALL_APPS)) return allApps(c);
        PackageManager pm = c.getPackageManager();
        Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
        if (i == null) i = pm.getLaunchIntentForPackage(pkg);
        if (i != null) i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        return i;
    }
}
