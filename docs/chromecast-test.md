# Help motekey learn the Chromecast remote

You are Claude, working on the computer of someone who owns a **Chromecast with Google TV**. They want to help add its remote to [motekey](https://github.com/razandtim/motekey), an app that changes which app the remote's buttons open. We do not own this Chromecast, so you two are our eyes. Read this whole page first, then go through it together, one step at a time.

**What you deliver:** one filled-in file, `docs/reports/chromecast.md`, sent as a pull request to the branch `chromecast`. Please do not change the app's code. An honest "did not work" helps as much as a "yes".

The person presses buttons and looks at the TV. You run the commands and write things down. Speak their language, and tell them what each step does before you start it.

**Second round?** If you already sent a report made with motekey 1.1, only [step 6](#6-netflix-with-motekey-12) is left. Update motekey to 1.2 as in step 5, do step 6, add the answers to the same `docs/reports/chromecast.md`, and push to the same branch. The pull request updates by itself. If holding volume still moves it one step, go on with [the volume test](chromecast-volume.md).

## What we want to find out

The remote has two app buttons: **YouTube** and **Netflix**.

| | What we found in other projects | What only you can tell us |
|---|---|---|
| YouTube | Key 190 (`BUTTON_3`). [Free My TV](https://github.com/simbasjungles/free-my-tv/pull/485) can change it on this Chromecast. | Does **motekey** change it, and still after a restart? |
| Netflix | Key 191 (`BUTTON_4`). There it kept opening Netflix, because Google handles that button itself. | Can an app catch it at all? **This is the big question.** |
| The rest | Nothing | The remote's name, and whether volume and the other buttons still work with motekey on |

## Rules

- **Only do what is on this page.** Do not uninstall or disable any other app, do not change other settings, do not reset or update the Chromecast.
- **Leave Play Protect on.** If the TV warns about motekey, tell the person what it says and let them decide.
- **Keep private things out of the report.** It is public. Leave out IP addresses, Bluetooth and Wi-Fi addresses (`AA:BB:CC:DD:EE:FF`), serial numbers, the pairing code, account names and Wi-Fi names. Never paste a whole log, only the lines asked for.
- **Do not guess.** If you did not see it, write "not tested".
- **Show the person the finished report before you push it.**

## 1. Get the project

They need `git`, a GitHub account and [adb](https://developer.android.com/tools/releases/platform-tools). With the GitHub CLI:

```bash
gh repo fork razandtim/motekey --clone
cd motekey
git fetch upstream +chromecast:refs/remotes/upstream/chromecast
git switch -c chromecast-report upstream/chromecast
cp docs/reports/chromecast-template.md docs/reports/chromecast.md
```

No GitHub CLI? Press **Fork** on GitHub and untick "Copy the main branch only". Clone the fork, then run `git remote add upstream https://github.com/razandtim/motekey.git` and go on from the `git fetch` line.

## 2. Connect to the Chromecast

The computer and the Chromecast must be on the same Wi-Fi.

1. On the TV: **Settings > System > About**, then press OK 7 times on **Android TV OS build**.
2. **Settings > System > Developer options**, turn on **Wireless debugging**, and open it.
3. Choose **Pair device with pairing code**. The TV shows a code and an address.

```bash
adb pair ADDRESS:PAIRING_PORT      # asks for the code
adb connect ADDRESS:PORT           # the address on the Wireless debugging page itself. This port is a different one
adb devices                        # must say "device"
```

If more than one device is listed, add `-s ADDRESS:PORT` right after `adb` in every command below.

## 3. Which Chromecast is it?

```bash
adb shell "getprop ro.product.model; getprop ro.product.device; getprop ro.build.version.release; getprop ro.build.id"
```

`sabrina` is the 4K one, `boreal` the HD one. Write down all four lines.

## 4. The remote's name and buttons

Press any button first, so that the remote is awake.

```bash
adb shell dumpsys input | grep -iE -A16 "^ +-?[0-9]+: .*(remote|chromecast)"
```

From this, write down the **name**, the **vendor and product** numbers, and the **KeyLayoutFile**. Leave out `UniqueId`, `Location` and anything else that looks like an address. If nothing comes up, look through the names in `adb shell dumpsys input` yourself.

Now the buttons. Start this, then ask the person to press these once each, slowly, in this order: **YouTube, Netflix, Back, Home, Mute, Volume up, Volume down, Input**. YouTube and Netflix will open their apps. That is fine.

```bash
adb shell timeout 60 getevent -lt
```

For each button, write down the `MSC_SCAN` value and the `KEY_` or `BTN_` name. If a button shows nothing, write "nothing". Volume and Input may go straight to the TV by infrared, so nothing is a normal answer there.

Then see who handles the two app buttons. Press one, wait two seconds, and run the second line. Do it once for YouTube and once for Netflix.

```bash
adb logcat -c
adb logcat -d | grep -iE "GlobalKey|START u0" | tail -8
adb shell dumpsys window policy | grep -iE -A8 "global.?key"    # once is enough. No answer is fine too
```

Copy only the lines about that button. A `START` line can name what they are watching. Cut everything after `cmp=...`.

## 5. Try motekey with the YouTube button

Use the trial version, **[motekey 1.2](https://github.com/razandtim/motekey/releases/tag/v1.2)**. It knows this remote: it should draw it, close up, with its **two** app buttons.

If that page does not exist yet, use [motekey 1.1](https://github.com/razandtim/motekey/releases/tag/v1.1) and leave out step 6. It works for the YouTube button, but it shows six buttons and the wrong drawing. Update to 1.2 later, over it.

**On Windows:** download `motekey-installer.zip` from that page, unzip it and open `motekey-installer.exe`. Click the logo, then the motekey version, find 1.2 and choose **Try 1.2**. At the end, choose **Keep them on**, because you still need Wireless debugging.

**On a Mac or Linux**, download `motekey.apk` from that page, then:

```bash
adb install -r motekey.apk
adb shell settings get secure enabled_accessibility_services    # write this down, you need it to undo
```

On the TV, open motekey, go to **motekey is off** and press OK. Turn it on in the TV's own Accessibility settings. If the TV says the setting is **restricted**, note that. Then turn it on from here. `OLD` is what the line above printed. If it printed `null` or nothing, leave out `OLD:`.

```bash
adb shell settings put secure enabled_accessibility_services OLD:ro.razandtim.motekey/ro.razandtim.motekey.KeyService
adb shell settings put secure accessibility_enabled 1
```

Now test. For each line write **yes**, **no** or **not tested**, and what happened if it was not a plain yes:

1. motekey opens and says **motekey is on**.
2. While motekey is on screen, pressing **YouTube** on the remote jumps to its YouTube button.
3. Choose another app for YouTube. Leave motekey with Home and press **YouTube**. The chosen app opens, and YouTube does **not** open as well.
4. The same from inside another app, such as while a video plays.
5. With **TV default** chosen for it, **Netflix** still opens Netflix.
6. Holding **volume up** still raises the volume smoothly, and one press is still one step.
7. Back, Home, Mute, the arrows and the Assistant button work as before.
8. Restart the Chromecast (**Settings > System > Restart**). Without opening motekey, wait a minute and press **YouTube**. The chosen app opens.

If step 3 or 8 fails, turn Wireless debugging on again if the restart turned it off, run `adb connect` with the new port, and add the answer to this:

```bash
adb logcat -d -s motekey
adb shell dumpsys accessibility | grep -iE "bound services|enabled services"
```

## 6. Netflix, with motekey 1.2

This is the big question. Google may keep this button for itself, and then motekey cannot change it. That is a useful answer too.

1. motekey draws the white remote with two buttons, **YouTube** and **Netflix**. The remote's name at the bottom is the one from step 4.
2. While motekey is on screen, press **Netflix** on the remote. Does it jump to the Netflix button, or does Netflix open?
3. Choose another app for Netflix. Leave with Home and press **Netflix**. Does the chosen app open, does Netflix open, or both? If both, which one stays on screen?
4. The same after a restart.
5. In **Menu > Button design**, try **Zoom**, **Circles** and **Pills**. Does each one look right and move smoothly?

6. **Hold volume up**, then volume down. With 1.1 it moved one step. Now it should climb smoothly after about half a second, and stop as soon as you let go. One short press is still one step. Try it with a soundbar too, if there is one.

Right after step 3, add this to the report:

```bash
adb logcat -d -s motekey | tail -5
```

## 7. Send the report

Fill in every line of `docs/reports/chromecast.md`. Check it for private things, show it to the person, and after their yes:

```bash
git add docs/reports/chromecast.md
git commit -m "Test report: Chromecast with Google TV"
git push -u origin chromecast-report
gh pr create --repo razandtim/motekey --base chromecast --title "Test report: Chromecast with Google TV" --body "Filled in from docs/chromecast-test.md"
```

The base must be **`chromecast`**, not `main`.

To get our later changes and questions:

```bash
git fetch upstream +chromecast:refs/remotes/upstream/chromecast
git merge upstream/chromecast
```

## 8. Clean up

Ask the person whether they want to keep motekey for the Netflix test.

- **Keep it:** nothing to do.
- **Remove it:** `adb uninstall ro.razandtim.motekey`. The buttons go back to normal.

Either way, turn off **Wireless debugging** and **Developer options** on the TV. The Chromecast is safer without them.

Thank you! Without you two, this remote could not be added.
