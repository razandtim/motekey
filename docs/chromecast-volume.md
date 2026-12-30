# Help motekey fix the held volume button

You are Claude, working on the computer of someone who owns a **Chromecast with Google TV** and already tested [motekey](https://github.com/razandtim/motekey) on it. Both app buttons work now. One problem is left: **holding volume up or down moves it only one step while motekey is on.** motekey 1.2 should have fixed that, but it did not.

You two are the testers. It takes about 10 minutes. Read this page first, then do it together, one step at a time. The person holds the button and watches the TV. You run the commands. Speak their language.

**Rules**

- Only do what is on this page. Do not change the app's code or other settings.
- The report is public. Leave out IP and Bluetooth addresses, serial numbers and names of videos. Copy only the lines asked for.
- Do not guess. If you did not see it, write "not tested".

## 1. Connect

Turn on **Wireless debugging** on the TV (Settings > System > Developer options) and open it. The computer is probably paired already.

```bash
adb connect ADDRESS:PORT      # the address on the Wireless debugging page itself
adb devices                   # must say "device"
```

If it does not connect, choose **Pair device with pairing code** on the TV and run `adb pair ADDRESS:PAIRING_PORT` first.

## 2. Which motekey is it?

```bash
adb shell "dumpsys package ro.razandtim.motekey | grep versionName"
```

It must say **1.2**. Only 1.2 has the volume fix. If it says 1.0.3 or 1.1, that explains everything: install [1.2](https://github.com/razandtim/motekey/releases/tag/v1.2) over it, hold volume again, and carry on only if it still moves one step. In the Windows installer, click the logo, then the motekey version, and choose **Try 1.2**. Without the installer: `adb install -r motekey.apk`.

Then open motekey and check that it says **motekey is on**.

## 3. What does the remote send?

Set the volume low. Start this, then ask the person to **hold volume up for 3 seconds, once**, and let go.

```bash
adb shell "timeout 12 getevent -lt | grep KEY_VOLUME"
```

Write down every line, or the first 6 and the last 2 if there are many. We want to see whether `UP` comes at the end of the 3 seconds, or right away.

## 4. Who moves the volume?

This is the important one. Do it twice: **A** on the home screen with nothing playing, **B** while a video plays. Set the volume low each time.

Ask the person to **hold volume up for 3 seconds, once**. Then run:

```bash
adb shell "date +%T; dumpsys audio | grep -E 'adjust[A-Za-z]*Volume' | tail -40"
```

Copy the lines from that press. Each one has a time and says who asked for the step (`from ...`). Count how many come from `ro.razandtim.motekey` and how many from something else. Also write down how many steps the person **saw or heard**.

## 5. The same with motekey off

In motekey, go to **motekey is on**, press OK, and turn it off in the TV's Accessibility settings. Do step 4 B once more, then turn motekey **on** again.

## 6. Can a step from outside move it at all?

This asks for 5 steps up without the remote. Set the volume low first.

```bash
adb shell "for i in 1 2 3 4 5; do cmd media_session volume --show --stream 3 --adj raise; done"
```

Did the volume go up, and by about how many steps?

## 7. Where does the sound come out?

```bash
adb shell "dumpsys audio | grep -iE 'mHdmiCecVolumeControlEnabled|mFixedVolumeDevices|mFullVolumeDevices|absolute volume' | head"
```

Also ask the person: does the sound come from the **TV** or from a **soundbar or receiver**? When they press volume, whose volume bar appears: the **Chromecast's** or the **TV's own**?

## 8. Two quick checks while you are there

1. Choose another app for **Netflix**, restart the Chromecast, wait a minute without opening motekey, and press **Netflix**. Does the chosen app open?
2. In motekey, **Menu > Button design**, try **Zoom** and **Circles**. Does anything look wrong or jump?

## 9. Send it

Add this at the end of `docs/reports/chromecast.md`, in the same folder and branch as last time (`chromecast-report`), and fill it in:

```markdown
## Held volume, second round

- motekey version:
- Remote (step 3):
- A, home screen: steps from motekey / from others / seen:
- B, video playing: steps from motekey / from others / seen:
- motekey off: steps from motekey / from others / seen:
- 5 steps from outside (step 6), moved by:
- Sound comes from, and whose volume bar:
- Netflix after a restart:
- Zoom and Circles:

The lines from steps 3, 4, 5 and 7:
```

Show it to the person. After their yes:

```bash
git add docs/reports/chromecast.md
git commit -m "Held volume on the Chromecast, second round"
git push
```

[The pull request](https://github.com/razandtim/motekey/pull/1) updates by itself. If you no longer have the folder, paste the filled-in part there as a comment.

At the end, turn **Wireless debugging** off. Thank you!
