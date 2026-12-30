# Help motekey learn the Philips remote

You are Claude, working on the computer of someone who owns a **Philips TV with Google TV or Android TV**. They want to help add its remote to [motekey](https://github.com/razandtim/motekey), an app that changes which app the remote's buttons open. We do not own this TV, so you two are our eyes. Read this whole page first, then go through it together, one step at a time.

**What you deliver:** one filled-in file, `docs/reports/philips.md`, sent as a pull request to the branch `philips`. Please do not change the app's code. An honest "did not work" helps as much as a "yes".

**Nothing gets installed on the TV this time.** motekey does not know this remote yet. This round only finds out what its buttons send. From your answers we make a test version, and then there is a second, short round.

The person presses buttons and looks at the TV. You run the commands and write things down. Speak their language, and tell them what each step does before you start it.

## The TV

We already have photos of its About page: **Philips 65PUS7906/12, Android TV 11, software TPM215E_R.101.000.198.158**. So step 1 is done: Android apps can run on it. If the About page of the TV in front of you says something else, write that in the report.

What [others with this TV family](https://github.com/Gathin23/cleanyourtv/blob/main/examples/philips-50pud7406/debloat.txt) found on the same software, not tested by us:

- "USB debugging" alone is enough to connect.
- The Rakuten TV button can be caught by an app like motekey.
- Such an app stops held volume from climbing. motekey has a way around that, which we test in the second round.
- While USB debugging is on, the TV may not see USB sticks. Step 8 brings them back.

## The remote

Black, with these at the top: Power, **Ambilight**, then four white app buttons, **Prime Video** and **YouTube**, **Netflix** and **Rakuten TV**. Below them Info, a magnifying glass and Sources, then the arrows. If theirs looks different, say how in the report.

## What we want to find out

| | What we found in other projects, on other Philips TVs | What only you can tell us |
|---|---|---|
| Netflix | Sends 632 on [two 2019 models](https://github.com/Gathin23/cleanyourtv/blob/main/examples/philips-tpm191e/README.md). Another app could catch it there. | The same here? |
| Rakuten TV | 779 on the same two. On [another Philips with the same board](https://github.com/aradhyas8/Plume_Launcher/issues/181) it had the same Android key code, 249, as **Ambilight**. Only the scan code differed: 472 and 186. | Which of the two is yours? If they share a code, motekey must tell them apart, or Ambilight would open an app. |
| Prime Video, YouTube | No codes | Their codes |
| Volume | On those TVs, with an app like motekey on, holding volume moved only **one step**. | How it behaves now, so that we can compare later |

## Rules

- **Only do what is on this page.** Do not install, uninstall or disable anything, do not change other settings, do not reset or update the TV.
- **Keep private things out of the report.** It is public. Leave out IP addresses, Bluetooth and Wi-Fi addresses (`AA:BB:CC:DD:EE:FF`), serial numbers, the **Netflix ESN** from the About page, the pairing code, account names and Wi-Fi names. Never paste a whole log, only the lines asked for.
- **Do not guess.** If you did not see it, write "not tested".
- **Show the person the finished report before you push it.**

## 1. Is it the right kind of TV?

Ask the person to look for the **Google Play Store** among the TV's apps. Already answered for the 65PUS7906/12: yes, go on to step 2. For any other TV, check it, because Philips also makes TVs with other systems, such as Titan OS and Saphi. Android apps like motekey cannot run on those.

- **Play Store is there:** go on.
- **It is not there:** stop here. Tell the person that motekey cannot work on this TV, and that this is not their fault. Send only the first part of the report, or let them pass the answer on.

## 2. Get the project

They need `git`, a GitHub account and [adb](https://developer.android.com/tools/releases/platform-tools). With the GitHub CLI:

```bash
gh repo fork razandtim/motekey --clone
cd motekey
git fetch upstream +philips:refs/remotes/upstream/philips
git switch -c philips-report upstream/philips
cp docs/reports/philips-template.md docs/reports/philips.md
```

No GitHub CLI? Press **Fork** on GitHub and untick "Copy the main branch only". Clone the fork, then run `git remote add upstream https://github.com/razandtim/motekey.git` and go on from the `git fetch` line.

## 3. Connect to the TV

The computer and the TV must be on the same home network.

1. On the TV, open the Android settings and find **About**. It is usually under **Settings > System > About** or **Settings > Device Preferences > About**. On some Philips TVs you get there through **All settings > Android settings**.
2. Press OK 7 times on **Android TV OS build**, or on **Build** if that is its name.
3. Go back one step and open **Developer options**.

**If there is "Wireless debugging":** turn it on, open it, and choose **Pair device with pairing code**. The TV shows a code and an address.

```bash
adb pair ADDRESS:PAIRING_PORT      # asks for the code
adb connect ADDRESS:PORT           # the address on the Wireless debugging page itself. This port is a different one
```

**If there is only "USB debugging"** (likely on this TV): turn it on. No cable is needed. Find the TV's IP address in its network settings. Then look at the TV, because it asks you to allow this computer:

```bash
adb connect ADDRESS:5555
```

Then `adb devices` must say `device`. If more than one device is listed, add `-s ADDRESS:PORT` right after `adb` in every command below. Write down which of the two ways worked.

## 4. Which TV is it?

```bash
adb shell "getprop ro.product.model; getprop ro.product.device; getprop ro.build.version.release; getprop ro.build.version.sdk; getprop ro.build.id"
```

Write down all five lines. Ask the person for the model number on the sticker or in the TV's settings too, such as `50PUS8517/12`. The model number only, not the serial number.

## 5. What the buttons send

First the names of everything that can send keys:

```bash
adb shell dumpsys input | grep -E "^ +-?[0-9]+: |KeyLayoutFile|Identifier"
```

Find the remote. It may be infrared, with a name like `MStar Smart TV IR Receiver`, or Bluetooth, with the remote's own name. Write down its **name**, the **vendor and product** numbers and the **KeyLayoutFile**. Nothing that looks like an address.

Now start this, and ask the person to press these once each, slowly, in this order: **Ambilight, Prime Video, YouTube, Netflix, Rakuten TV, Search, Sources, Back, Home, Exit, Volume up, Volume down**. Some of them will open things. That is fine.

```bash
adb shell timeout 90 getevent
```

Each press gives a line like `/dev/input/event3: 0001 030b 00000001`. The `0001` in the middle means a key, and the last number is 1 for down and 0 for up. The part between them is the **scan code**, in hexadecimal: `030b` is 779. A line with `0004 0004` just before it is the maker's own number. Write both down. If a button shows nothing, write "nothing".

If two buttons give the same scan code, press each of them again, alone, to be sure.

Then look up what Android calls each scan code, in the file from above:

```bash
adb shell cat KEYLAYOUTFILE | grep -E "^ *key +(779|632) "      # put in your own numbers, in decimal
```

If the file cannot be read, write that.

Then see who handles the app buttons. Press one, wait two seconds, and run the second line. Do it once each for Prime Video, YouTube, Netflix, Rakuten TV and Ambilight.

```bash
adb logcat -c
adb logcat -d | grep -iE "GlobalKey|KeyInputMgr|START u0" | tail -8
```

Copy only the lines about that button. A `START` line can name what they are watching. Cut everything after `cmp=...`.

## 6. How the TV behaves now

Ask the person to try, and write down what happens:

1. **Hold volume up** for two seconds. Does it climb smoothly, or move one step?
2. Press **Ambilight**. What does it do?
3. Press **Rakuten TV**. Does Rakuten TV open, or something else?
4. In the TV's Android settings, is there an **Accessibility** page with a list of services? Only look, change nothing.
5. Is there another app that changes the buttons, such as Button Mapper?

## 7. Send the report

Fill in every line of `docs/reports/philips.md`. Check it for private things, show it to the person, and after their yes:

```bash
git add docs/reports/philips.md
git commit -m "Test report: Philips remote"
git push -u origin philips-report
gh pr create --repo razandtim/motekey --base philips --title "Test report: Philips remote" --body "Filled in from docs/philips-test.md"
```

The base must be **`philips`**, not `main`.

We write in that pull request when the test version is ready.

## 8. Clean up

Turn off **Wireless debugging** or **USB debugging**, and **Developer options**, on the TV. It is safer without them. If a USB stick is not seen afterwards, restart the TV from its settings. They only need them again for the second round.

Thank you! Without you two, this remote could not be added.
