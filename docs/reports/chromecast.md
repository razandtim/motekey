# Chromecast with Google TV: test report

Filled in from [chromecast-test.md](../chromecast-test.md). No addresses, serial numbers, codes or account names here.

- **Date:** 2026-12-30
- **motekey version:** 1.1 for the tests in step 5. 1.0.3 was already installed and on during step 4.

## The Chromecast (step 3)

- **Model:** Chromecast HD
- **Device** (sabrina or boreal): boreal
- **Android version:** 14
- **Build:** UTTC.250917.004

## The remote (step 4)

- **Name:** Chromecast Remote
- **Vendor and product:** vendor 0x18d1, product 0x9450
- **KeyLayoutFile:** /odm/usr/keylayout/Vendor_18d1_Product_9450.kl

| Button | MSC_SCAN | Key name |
|---|---|---|
| YouTube | 000c0077 | KEY_UNKNOWN |
| Netflix | 000c0078 | KEY_UNKNOWN |
| Back | 000c0224 | KEY_BACK |
| Home | 000c0223 | KEY_HOMEPAGE |
| Mute | 000c00e2 | KEY_MUTE |
| Volume up | 000c00e9 | KEY_VOLUMEUP |
| Volume down | 000c00ea | KEY_VOLUMEDOWN |
| Input | 000c0089 | KEY_TV |

**Who handles YouTube:** motekey was already installed and on during this step, with SmartTube chosen for YouTube. The start came from motekey's own uid, and there was no `GlobalKey` line:

```
ActivityTaskManager: START u0 {act=android.intent.action.MAIN cat=[android.intent.category.LEANBACK_LAUNCHER] flg=0x10200000 pkg=org.smarttube.stable cmp=org.smarttube.stable/com.liskovsoft.smartyoutubetv2.tv.ui.main.SplashActivity
```

**Who handles Netflix:** Google's `chromecastservice`, with motekey on:

```
GlobalKeyReceiver: launchNetflix: fromNonInteractive: false
ActivityTaskManager: START u0 {flg=0x10000000 cmp=com.google.android.chromecast.chromecastservice/.TurnScreenOnActivity
ActivityTaskManager: START u0 {act=com.netflix.action.NETFLIX_KEY_START flg=0x10020000 pkg=com.netflix.ninja cmp=com.netflix.ninja/.MainActivity
```

**Global keys, if the TV answered:**

```
KEYCODE_TV_INPUT=com.google.android.chromecast.chromecastservice/com.google.android.chromecast.chromecastservice.GlobalKeyReceiver,dispatchWhenNonInteractive=false
KEYCODE_BUTTON_3=com.google.android.apps.tv.launcherx/com.google.android.apps.tv.launcherx.remotecontrol.GlobalKeyListener_Receiver,dispatchWhenNonInteractive=true
KEYCODE_BUTTON_4=com.google.android.chromecast.chromecastservice/com.google.android.chromecast.chromecastservice.GlobalKeyReceiver,dispatchWhenNonInteractive=true
KEYCODE_PAIRING=com.google.android.chromecast.chromecastservice/com.google.android.chromecast.chromecastservice.GlobalKeyReceiver,dispatchWhenNonInteractive=true
KEYCODE_MACRO_1=com.google.android.apps.tv.launcherx/com.google.android.apps.tv.launcherx.remotecontrol.GlobalKeyListener_Receiver,dispatchWhenNonInteractive=true
```

## motekey (step 5)

- **How it was installed** (installer or adb), and any warning on the TV: adb, `install -r` over 1.0.3. The app choice and the Accessibility setting were kept. No warning was reported.
- **Was the Accessibility setting restricted:** no, it could be turned off and on again from the TV. This was an update of an app that was already allowed, so a first install was not tested.

| Test | yes, no or not tested | What happened |
|---|---|---|
| 1. motekey is on | yes | |
| 2. YouTube jumps to its button | yes | |
| 3. YouTube opens only the chosen app | yes | SmartTube was chosen. |
| 4. The same from inside another app | yes | From inside Netflix. |
| 5. Netflix still opens Netflix | yes | |
| 6. Volume, pressed and held | no | One press is one step. Holding does not repeat while motekey is on. With the motekey service turned off, holding is smooth. Turned on again, the problem came back. See the note below. |
| 7. The other buttons | yes | |
| 8. After a restart | yes | SmartTube opened, without opening motekey first. |

**Volume, on and off:** these are the volume steps Android logged (`dumpsys audio`) on the same remote, a few minutes apart.

- motekey on: 7 steps up in about 7 seconds, mostly 1 to 3 seconds apart, with no steady repeat.
- motekey off: 11 steps up in about 1 second, and 9 steps down in about 1 second, many of them about 50 ms apart.

## Netflix (step 6)

| Test | yes, no or not tested | What happened |
|---|---|---|
| 1. The white remote with two buttons | not tested | 1.2 was not released yet. |
| 2. Netflix jumps to its button | not tested | 1.2 was not released yet. |
| 3. Netflix opens only the chosen app | not tested | 1.2 was not released yet. |
| 4. After a restart | not tested | 1.2 was not released yet. |
| 5. Zoom, Circles and Pills | not tested | 1.2 was not released yet. |

**The motekey lines from the log:** not tested

## Anything else you noticed

- The volume problem in test 6 is the main finding. `KeyService` returns `false` for the volume keys, so motekey does not swallow them itself. Our guess, not tested: Android stops repeating a held key when an accessibility service filters key events.
- Mute, Volume up, Volume down and Input all reach the Chromecast as key events on this remote.

## Held volume, second round

- motekey version: 1.2 (the same `motekey.apk` as in the release), on
- Remote (step 3): `UP` comes when the button is let go, not right away
- A, home screen: steps from motekey / from others / seen: 0 / 2 / 1 (held 4.6 s)
- B, video playing: steps from motekey / from others / seen: 0 / 2 / 1 (held 3.4 s)
- motekey off: steps from motekey / from others / seen: 0 / 19 / smooth (held 1.6 s)
- 5 steps from outside (step 6), moved by: 0. Sent three times. In the two rounds that were watched, no volume bar appeared. `streamVolume` was 2 before and after every round.
- Sound comes from, and whose volume bar: the Chromecast is connected to a monitor without speakers, so nothing can be heard. "Seen" above means the volume bar, which is the Chromecast's own.
- Netflix after a restart: yes. Stremio was chosen for Netflix and it opened, without opening motekey first.
- Zoom and Circles: both look right

The lines from steps 3, 4, 5 and 7:

Step 3. The presses were recorded during A and B, with `getevent -lt` running the whole time:

```
A  [ 746.216884] /dev/input/event4: EV_KEY  KEY_VOLUMEUP  DOWN
A  [ 750.820448] /dev/input/event4: EV_KEY  KEY_VOLUMEUP  UP
B  [ 853.946325] /dev/input/event4: EV_KEY  KEY_VOLUMEUP  DOWN
B  [ 857.378198] /dev/input/event4: EV_KEY  KEY_VOLUMEUP  UP
```

Step 4, A. On the TV's clock, `DOWN` was at about 12:02:06.56 and `UP` at about 12:02:11.16, so one step comes with the press and one with the release:

```
12:02:06:692 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:02:11:140 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
```

Step 4, B. `DOWN` at about 12:03:54.26, `UP` at about 12:03:57.69:

```
12:03:54:415 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:03:57:697 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
```

Step 5, motekey off. 19 lines, the first 6 and the last 2:

```
12:06:05:144 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:06:05:402 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:06:05:446 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:06:05:499 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:06:05:574 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:06:05:646 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:06:06:565 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
12:06:06:656 adjustSuggestedStreamVolume(sugg:USE_DEFAULT_STREAM_TYPE dir:ADJUST_RAISE flags:0x1005) from android/WindowManager uid:1000
```

Step 6. Android did get these steps, 5 lines like this each time:

```
12:07:35:873 adjustStreamVolume(stream:STREAM_MUSIC dir:ADJUST_RAISE flags:0x1) from com.android.server.media
```

Step 7:

```
mFixedVolumeDevices=0x800,0x200000
mFullVolumeDevices=0x40000,0x40001
absolute volume devices=
adjust-only absolute volume devices=
mHdmiCecVolumeControlEnabled=false
```

Our guess, not tested: volume steps asked for by an app do not move the volume on this setup, so adding steps from motekey may not be able to fix this here. We also saw no steps from motekey in the log at all, and do not know why.

## Held volume, motekey 1.2.1

1. One press, one step: yes
2. Press, then hold up: yes, smooth. The log shows steps about 50 ms apart, all from `android/WindowManager`.
3. Press, then hold down: yes, smooth, also about 50 ms apart. The hold came about 1 second after holding up, so inside the 2 seconds and without a first press. The full "wait 5 seconds, press, then hold" was not seen in the log for volume down.
4. YouTube and Netflix after 5 seconds: yes, SmartTube and Stremio opened
5. YouTube right after volume: YouTube itself opened, as expected (about 1.3 seconds after the volume press)
6. YouTube 5 seconds later: yes, SmartTube opened again
- Is it good enough to live with, in the person's own words: "E destul de bun" ("It's good enough")
