# Help test motekey with the Xiaomi remote

You are Claude, working with someone who owns a **Xiaomi TV Stick 4K (2nd Gen)**, model `MiTV-AFMU1`, with Android TV 14. They want to test [motekey](https://github.com/razandtim/motekey), an app that changes which app the remote's buttons open. We do not own this stick, so you two are our eyes. Read this whole page first, then go through it together, one step at a time, in their language.

**What you deliver:** one filled-in file, `docs/reports/xiaomi.md`, sent as a pull request to the branch `xiaomi`. Please do not change the app's code. An honest "did not work" helps as much as a "yes".

The person presses buttons and looks at the TV. You run commands and write things down.

## What we already know

The remote is called `Xiaomi RC`, maker `2717`, product `32b9`. Owners of [the same stick](https://github.com/Gathin23/cleanyourtv/blob/main/examples/xiaomi-mitv-afmu1/debloat.txt) and [its sister box](https://github.com/Gathin23/cleanyourtv/blob/main/examples/xiaomi-mitv-afmu0/README.md) read these codes. We have not tested them:

| Button | Android key code | Scan code |
|---|---|---|
| Netflix | 193 (BUTTON_6) | 416 or 240 |
| Prime Video | 194 (BUTTON_7) | 207 |
| YouTube | 190 (BUTTON_3) | 425 |
| Xiaomi TV+ | 192 (BUTTON_5) | 150 or 400 |
| Apps | 284 (ALL_APPS) | 216. This button shows all apps, so motekey asks before you change it |

## Rules

- **Only do what is on this page.** Do not remove or disable anything on the stick, and do not reset or update it.
- **Never tell them to turn Play Protect off.**
- **Keep private things out of the report.** It is public. Leave out IP and Bluetooth addresses (`AA:BB:CC:DD:EE:FF`), serial numbers, the Netflix ESN, pairing codes, account and Wi-Fi names. Never paste a whole log.
- **Do not guess.** If you did not see it, write "not tested".
- **Show the person the finished report before you push it.**

## 1. Install motekey

This needs a Windows computer on the same Wi-Fi as the stick.

1. Download `motekey-installer.zip` from [version 1.1 beta 7](https://github.com/razandtim/motekey/releases/tag/v1.1-beta.7). Use this one, not an older installer.
2. Extract the whole zip, open `motekey-installer.exe` and follow it. It shows how to turn on **Wireless debugging** on the TV. If it offers more than one version, choose **1.1 beta 7**.
3. **Do not choose "Turn them off" at the end yet.** Step 3 needs Wireless debugging.

If something fails, write down the `MK-` number and the message.

## 2. Try it

Open motekey on the TV and note what happens:

1. **The picture.** Does it show the Xiaomi remote with five buttons: Xiaomi TV+ on top, then Netflix, Prime Video, YouTube and Apps? Is the name `Xiaomi RC` at the bottom?
2. **The five buttons, in motekey.** Press each one. Does the right one get selected?
3. **The five buttons, from the home screen.** Choose a different app for each one. For Apps, a warning must come first: it says that All apps must not get lost, and Left and Right pick the button that keeps it. It starts at Xiaomi TV+; try the others too. It fills the whole screen in yellow, and an icon flies from one button to the other: does that run smoothly? A short press on OK must change nothing, and a yellow ring must fill while you hold OK. Keep it held for about a second. Then go Home, and press each. Does your app open? Does the old app flash up first? Does it open once, or several times?
4. **Inside another app**, such as YouTube, press all five again.
5. **All apps on another button.** Press the button that got All apps, from the home screen and inside another app. Does it open the same list of apps that the Apps button opened before? This is the part we are least sure of. Then set **Apps** back to "TV default": does it show all your apps again, and is the other button back to "TV default" too?
6. **Other buttons.** Home, Back, and the microphone must work as before.
7. **Volume.** Hold volume up for two seconds without a short press before. Then press it once, wait a moment, and hold it. Does it climb smoothly, or stop after one step?
8. **Menu > Button design.** Try Circles and Pills. Is anything cut off?
9. **Restart the stick** (Settings > System > Restart). Wait a minute, and press all five again.

## 3. Only if a button does not work

You need [adb](https://developer.android.com/tools/releases/platform-tools). On the TV open **Developer options > Wireless debugging > Pair device with pairing code**.

```bash
adb pair ADDRESS:PAIRING_PORT      # asks for the code
adb connect ADDRESS:PORT           # from the Wireless debugging page itself. This port is a different one
adb shell timeout 30 getevent      # press the button that does not work
adb logcat -d -s motekey | tail -20
```

A press gives a line like `0001 01a0 00000001`. The number in the middle is the scan code, in hexadecimal: `01a0` is 416. Write down the scan code, and the `motekey` lines about that button.

## 4. Send the report

You need `git` and a GitHub account. With the GitHub CLI:

```bash
gh repo fork razandtim/motekey --clone
cd motekey
git fetch upstream +xiaomi:refs/remotes/upstream/xiaomi
git switch -c xiaomi-report upstream/xiaomi
cp docs/reports/xiaomi-template.md docs/reports/xiaomi.md
```

Fill in the file, show it to the person, and after their yes:

```bash
git add docs/reports/xiaomi.md
git commit -m "Test report: Xiaomi remote"
git push -u origin xiaomi-report
gh pr create --repo razandtim/motekey --base xiaomi --title "Test report: Xiaomi remote" --body "Filled in from docs/xiaomi-test.md"
```

The base must be **`xiaomi`**, not `main`. No GitHub account? Then let the person pass the filled-in file on to the friend who sent them here.

## 5. Clean up

Turn off **Wireless debugging** and **USB debugging** on the TV. motekey keeps working without them.

Thank you!
