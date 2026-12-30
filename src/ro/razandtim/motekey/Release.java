package ro.razandtim.motekey;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** The latest GitHub release, as far as the updater needs it. No Android classes, so it can be tested on a PC. */
final class Release {
    static final String REPO = "razandtim/motekey";
    static final String APK = "motekey.apk";
    private static final int MAX_NOTES = 4, MAX_NOTE = 90; // what fits on the screen

    final String version;
    final String apkUrl;
    final List<String> notes;

    /** Just published: GitHub is still building the APK. */
    static final class NotReady extends JSONException {
        NotReady() { super("The release has no " + APK + " yet"); }
    }

    private Release(String version, String apkUrl, List<String> notes) {
        this.version = version;
        this.apkUrl = apkUrl;
        this.notes = notes;
    }

    static Release parse(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        String tag = o.getString("tag_name");
        JSONArray assets = o.getJSONArray("assets");
        for (int i = 0; i < assets.length(); i++) {
            JSONObject a = assets.getJSONObject(i);
            String url = a.getString("browser_download_url");
            if (APK.equals(a.getString("name")) && url.startsWith("https://github.com/" + REPO + "/releases/download/")) {
                return new Release(tag.startsWith("v") ? tag.substring(1) : tag, url, notes(o.optString("body")));
            }
        }
        throw new NotReady();
    }

    /** The release text as a few plain lines: its list items, or its sentences if it has no list. */
    static List<String> notes(String markdown) {
        List<String> items = new ArrayList<String>(), text = new ArrayList<String>();
        for (String line : markdown.split("\\r?\\n")) {
            String t = line.trim();
            boolean item = t.matches("[-*+] .*");
            if (item) t = t.substring(2);
            if (t.isEmpty() || t.startsWith("#") || t.startsWith("<!--") || t.contains("Full Changelog")) continue;
            t = t.replaceAll("!?\\[([^\\]]*)\\]\\([^)]*\\)", "$1").replaceAll("\\*\\*|__|`", "").trim();
            if (t.length() > MAX_NOTE) t = t.substring(0, MAX_NOTE - 1).trim() + "\u2026";
            if (!t.isEmpty()) (item ? items : text).add(t);
        }
        List<String> best = items.isEmpty() ? text : items;
        return new ArrayList<String>(best.subList(0, Math.min(MAX_NOTES, best.size())));
    }

    /** Compares versions like 2.0 and 2.10.1 number by number. A trial like 2.0-beta.3 comes before 2.0 itself (semver.org). */
    static boolean isNewer(String candidate, String installed) {
        String[] c = candidate.split("-", 2), d = installed.split("-", 2);
        if (numbersNewer(c[0], d[0])) return true;
        if (numbersNewer(d[0], c[0]) || c.length == 1 && d.length == 1) return false;
        if (c.length == 1 || d.length == 1) return c.length == 1;
        return numbersNewer(c[1], d[1]);
    }

    private static boolean numbersNewer(String candidate, String installed) {
        String[] a = candidate.split("\\."), b = installed.split("\\.");
        for (int i = 0; i < Math.max(a.length, b.length); i++) {
            int x = i < a.length ? number(a[i]) : 0, y = i < b.length ? number(b[i]) : 0;
            if (x != y) return x > y;
        }
        return false;
    }

    private static int number(String s) {
        try { return Integer.parseInt(s); } catch (NumberFormatException e) { return 0; }
    }
}
