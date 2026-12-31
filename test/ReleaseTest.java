package ro.razandtim.motekey;

public class ReleaseTest {
    static void check(boolean ok, String what) { if (!ok) throw new AssertionError(what); }
    static String json(String name, String url) {
        return "{\"tag_name\":\"v2.1\",\"assets\":[{\"name\":\"" + name + "\",\"browser_download_url\":\"" + url + "\"}]}";
    }
    static boolean rejects(String j) { try { Release.parse(j); return false; } catch (org.json.JSONException e) { return true; } }
    static void notes(String body, String... want) {
        check(Release.notes(body).equals(java.util.Arrays.asList(want)), body + " -> " + Release.notes(body));
    }
    public static void main(String[] a) throws Exception {
        check(Release.isNewer("0.0.2", "0.0.1"), "0.0.2 > 0.0.1");
        check(Release.isNewer("0.1.0", "0.0.9"), "0.1.0 > 0.0.9");
        check(Release.isNewer("2.1", "2.0"), "2.1 > 2.0");
        check(Release.isNewer("2.10", "2.9"), "2.10 > 2.9");
        check(Release.isNewer("2.0.1", "2.0"), "2.0.1 > 2.0");
        check(!Release.isNewer("2.0", "2.0"), "same");
        check(!Release.isNewer("1.9", "2.0"), "older");
        check(Release.isNewer("1.1", "1.1-beta.4"), "the finished one follows its trial");
        check(!Release.isNewer("1.1-beta.4", "1.1"), "a trial is older than the finished one");
        check(Release.isNewer("1.1-beta.10", "1.1-beta.9"), "beta 10 > beta 9");
        check(!Release.isNewer("1.1-beta.4", "1.1-beta.4"), "same trial");
        check(Release.isNewer("1.1-beta.6.1", "1.1-beta.6"), "beta 6.1 > beta 6");
        check(Release.isNewer("1.1-beta.7", "1.1-beta.6.1"), "beta 7 > beta 6.1");
        check(Release.isNewer("1.1", "1.1-beta.6.1"), "1.1 > beta 6.1");
        check(!Release.isNewer("1.0.3", "1.1-beta.4"), "1.0.3 < 1.1 beta");
        check(Release.isNewer("1.1.1", "1.1-beta.4"), "1.1.1 > 1.1 beta");
        String good = "https://github.com/razandtim/motekey/releases/download/v2.1/motekey.apk";
        Release r = Release.parse(json("motekey.apk", good));
        check(r.version.equals("2.1") && r.apkUrl.equals(good), "parse");
        check(rejects(json("other.apk", good)), "wrong file");
        check(rejects(json("motekey.apk", "https://evil.example/motekey.apk")), "wrong host");
        check(r.notes.isEmpty(), "no notes");
        notes("## What's new\r\n- **Long press** opens a [second app](https://x.y)\r\n* Small fixes\r\n\r\n**Full Changelog**: https://x.y", "Long press opens a second app", "Small fixes");
        notes("First release.\n\nRemap `6` buttons.", "First release.", "Remap 6 buttons.");
        notes("- a\n- b\n- c\n- d\n- e", "a", "b", "c", "d");
        String big = new String(new char[200]).replace("\0", "x");
        check(Release.notes("- " + big).get(0).length() == 90, "long note is cut");
        System.out.println("tests OK");
    }
}
