# Held volume on the Chromecast, with motekey 1.2.1

You are Claude, working on the computer of someone who owns a **Chromecast with Google TV** and already tested [motekey](https://github.com/razandtim/motekey) on it. Your last report solved the puzzle. Thank you! This last test takes 5 minutes.

**What we learned from it.** The log showed no volume steps from motekey, because Android TV never shows volume buttons to an app like motekey. While such an app watches the buttons, Android TV takes the volume buttons out before the part that repeats a held one ([KeyboardInterceptor](https://github.com/aosp-mirror/platform_frameworks_base/blob/android14-release/services/accessibility/java/com/android/server/accessibility/KeyboardInterceptor.java), [PhoneWindowManager](https://github.com/aosp-mirror/platform_frameworks_base/blob/android14-release/services/core/java/com/android/server/policy/PhoneWindowManager.java)). So the fix in 1.2 could not work.

**What 1.2.1 does instead.** When the volume moves, motekey stops watching the buttons until the volume has rested for 2 seconds. The first press is still one step. **Press once, then press again and hold, and it should climb smoothly.** During those 2 seconds YouTube and Netflix open their own apps.

**Rules:** only do what is on this page, and do not change the app's code or other settings. The report is public, so leave out addresses, serial numbers and names of videos. If you did not see it, write "not tested".

## The test

Connect as last time (`adb connect ADDRESS:PORT`). Download `motekey.apk` from [motekey 1.2.1](https://github.com/razandtim/motekey/releases/tag/v1.2.1), then:

```bash
adb install -r motekey.apk
adb shell "dumpsys package ro.razandtim.motekey | grep versionName"    # must say 1.2.1
```

Open motekey, check that it says **motekey is on**, and leave with Home. Set the volume somewhere in the middle, then ask the person to do these:

1. Press **volume up once**. One step?
2. Wait 5 seconds. Press volume up once, let go, then **press again and hold** for 2 seconds. Does it climb smoothly, and stop when they let go?
3. The same with **volume down**.
4. Wait 5 seconds, then press **YouTube** and **Netflix**. Do the chosen apps open?
5. Press volume up once, and **right after it** YouTube. YouTube itself may open here. That is expected.
6. Wait 5 seconds and press YouTube again. Does the chosen app open again?

If 2 or 3 fails, run this right after it and add the lines from that press:

```bash
adb shell "date +%T; dumpsys audio | grep -E 'adjust[A-Za-z]*Volume|VOLUME_CHANGED' | tail -40"
adb shell "dumpsys accessibility | grep -iE 'filterKeyEvents|bound services'"
```

## Send it

Add this at the end of `docs/reports/chromecast.md`, on the same branch as last time, and fill it in:

```markdown
## Held volume, motekey 1.2.1

1. One press, one step:
2. Press, then hold up:
3. Press, then hold down:
4. YouTube and Netflix after 5 seconds:
5. YouTube right after volume:
6. YouTube 5 seconds later:
- Is it good enough to live with, in the person's own words:
```

Show it to the person. After their yes:

```bash
git add docs/reports/chromecast.md
git commit -m "Held volume on the Chromecast, motekey 1.2.1"
git push
```

[The pull request](https://github.com/razandtim/motekey/pull/1) updates by itself. At the end, turn **Wireless debugging** off.
