<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/motekey-logo-dark.svg">
    <img src="assets/motekey-logo.svg" alt="motekey" width="420">
  </picture>
</p>

<p align="center"><b>Hotkeys for your TV remote</b><br>Tired of a button you never use? Make it open the app you want.</p>

<p align="center">
  <a href="https://github.com/razandtim/motekey/releases/latest"><b>Download</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#works-with">Works with</a> ·
  <a href="#samsung-tvs">Samsung TVs</a> ·
  <a href="#privacy">Privacy</a>
</p>

<p align="center"><a href="#works-with"><img src="assets/screens/chromecast-mi-tv-stick-unlocked.png" alt="Chromecast and Mi TV Stick unlocked! New in motekey 1.1" width="880"></a></p>

<p align="center"><img src="assets/screens/before-after.gif" alt="Before: the Media Player button opens Media Player. Then Kodi is chosen for it in motekey. After: the same button opens Kodi on the TV." width="800"></p>

Your TV remote has buttons for Netflix, Prime Video, YouTube and other apps. motekey changes what they open. Press Netflix, get Stremio. Press YouTube, get SmartTube. No root needed.

## What it does

- **Your buttons, your apps.** Choose any app installed on the TV for each app button, or leave the button as it was.
- **Works from any screen.** The buttons open your apps wherever you are on the TV.
- **Shows your own remote.** It lights up as you press, with the name it has in the TV's Bluetooth menu. Choose how its buttons look in **Menu > Button design**.
- **Easy to undo.** Choose "TV default" and the button does what it always did.
- **Easy to update.** motekey tells you when there is a new version, with its release notes.

| | |
|:---:|:---:|
| <img src="assets/screens/home-timmy.png" alt="The main screen: six dots, one for each app button, next to a drawing of the remote"><br>**Six dots, six buttons** | <img src="assets/screens/choose-app.png" alt="The list of installed apps for the Netflix button"><br>**Choose any app on your TV** |
| <img src="assets/screens/menu-timmy.png" alt="The menu: Updates, Show remote, Tutorial and About"><br>**A small menu** | <img src="assets/screens/update.png" alt="A new version with its release notes"><br>**Updates with release notes** |

<sub>Sample apps, and an example of an update. On your TV you see the apps you have.</sub>

### The first time you open it

A short tutorial lets you practice on the real screen. It is only practice, so your buttons stay as they are.

<p align="center"><img src="assets/screens/first-run-timmy.gif" alt="The first start: a short tutorial, then Welcome to motekey" width="800"></p>

## Works with

| Remote | App buttons | Tested on |
|---|---|---|
| **TCL RC833A** | Netflix, Prime Video, YouTube, Media Player, TCL Channel, Disney+ | TCL 50C6K, 55C6K and 65C6K |
| **Chromecast with Google TV** | YouTube, Netflix | Chromecast HD |
| **Xiaomi TV Stick** | Netflix, Prime Video, YouTube, Apps, Xiaomi TV+ | Xiaomi TV Stick with Android TV 14 |
| **TCL RC833** | Netflix, Prime Video, YouTube, TCL Channel, TCL Home, Web | Not confirmed on a real one yet |

Other remotes may use the same button codes, but they are untested.

<details>
<summary>Button codes</summary>

| Button | Key code |
|---|---|
| Netflix | 4062, 191 on Chromecast, 193 on Xiaomi |
| Prime Video | 4099, 194 on Xiaomi |
| YouTube | 190, 4065 on some RC833 remotes |
| Media Player | 4057 |
| TCL Channel | 4020 |
| Disney+ | 4141 |
| TCL Home | 4137 |
| Web | 4159 |
| Xiaomi TV+ | 192 |
| Apps | 284 |

</details>

### Samsung TVs

<p align="center"><a href="https://github.com/darianski143/motekey-tizen"><img src="assets/screens/motekey-for-tizen.png" alt="Have a Samsung TV? There is a motekey for it too. Get motekey for Tizen, by Darian." width="880"></a></p>

<p align="center">Made and maintained by <a href="https://github.com/darianski143">Darian</a>. Experimental, and tested on one TV so far.</p>

## Install

You need a Windows 10 or 11 PC on the same network as the TV. It takes a few minutes, and there is nothing to type except a code from your TV.

1. Download [**motekey-installer.zip**](https://github.com/razandtim/motekey/releases/latest/download/motekey-installer.zip) and choose **Extract All**.
2. Open **motekey-installer** in the new folder and follow the steps on your screen.
3. At the end, choose **Turn them off**. motekey does not need Wireless debugging or Developer options any more.

<p align="center"><img src="assets/screens/installer.png" alt="The motekey installer, with a Start button and a drawing of a TV" width="720"></p>

Windows may warn about the installer, because it is new and not signed yet. Choose **More info**, then **Run anyway**. When Windows asks about **adb**, choose **Allow**: it is Google's tool for talking to Android TVs, and the installer removes it when you close it.

If something goes wrong, you see a code such as MK-12. [What each code means](installer/INSTALLER-ERRORS.md).

<details>
<summary><b>Why it needs a computer</b></summary>
<br><dl><dd>

TCL stops new apps from starting by themselves, and the C6K series does not show the setting that allows it. The installer allows it for motekey only. In some countries, Google Play Protect also blocks motekey when you download it on the TV, with "App blocked to protect your device". This happens to apps from outside Google Play that use Accessibility, and motekey needs Accessibility to notice the buttons.

</dd></dl>
</details>

<details>
<summary><b>Install with a script instead</b></summary>
<br><dl><dd>

You need Windows and `adb` ([Platform-Tools](https://developer.android.com/tools/releases/platform-tools)).

1. On the TV, open Settings > System > About and press OK 7 times on "Android TV OS build".
2. In System > Developer options, turn on **Wireless debugging**, then pair the computer with `adb pair`.
3. Download [`tools/install.ps1`](tools/install.ps1) and run it. It downloads the latest motekey for you.

   ```powershell
   powershell -ExecutionPolicy Bypass -File install.ps1 -Adb "C:\path\to\adb.exe" -Tv "TV_IP:PORT"
   ```

4. Turn Wireless debugging off again.

</dd></dl>
</details>

<details>
<summary><b>Install on the TV, without a computer</b></summary>
<br><dl><dd>

**This does not work everywhere.** Your TV needs the **Auto Launch** page from step 4, and Play Protect must not block motekey in your country. On a TCL 55C6K in Romania it was blocked.

1. On the TV, install [Downloader by AFTVnews](https://www.aftvnews.com/downloader/) from Google Play.
2. Open it and enter the code [**6678255**](https://aftv.news/6678255). It always downloads the latest version.
3. If the TV asks, allow installs from Downloader. Then choose **Install**.
4. Open **Safety Guard > Permission Shield > Auto Launch** and turn on **motekey**. If you only see "Sensitive Permissions" there, [use the installer](#install).
5. Open motekey and follow the tutorial.
6. Press OK on **motekey is off** and turn motekey on in the Accessibility settings.
7. When it says **motekey is on**, choose your apps.

**No Downloader?** Get `motekey.apk` from the [latest release](https://github.com/razandtim/motekey/releases/latest) and move it to the TV with a USB stick or an app such as Send Files to TV. Install it there, then continue from step 4.

</dd></dl>
</details>

### Update

When a new version is out, the Menu button gets a yellow dot. Open **Menu > New update** and choose **Update**. Your buttons stay as they are.

| | |
|:---:|:---:|
| <img src="assets/screens/update-dot.png" width="400" alt="Close-up of the Menu button with a yellow dot"><br>**A yellow dot: new version** | <img src="assets/screens/update-download.png" width="400" alt="Six dots that fill up while the update downloads"><br>**The dots show the download** |

Then confirm the installation on the next screen. The first time, Android also asks you to allow installs from motekey.

### Remove

Uninstall it like any other app, in the TV's Settings > Apps. Your buttons go back to what they did before.

## If something does not work

| You see | What to do |
|---|---|
| **App blocked to protect your device**, from Play Protect | Do not turn Play Protect off. [Use the installer](#install) instead. |
| **motekey is off** | Press OK on it and turn motekey on in the Accessibility settings. If the TV does not let you, [use the installer](#install). |
| **Not started yet** | The TV is stopping it from starting. Allow it under Auto Launch in Safety Guard, or [use the installer](#install). |
| **Holding volume** moves it only one step | Press volume once, then press again and hold. This is how Android TV works while an app like motekey is on. |
| **Not installed**, under a button | That app was removed from the TV. Choose another one, or install it again. |

## Privacy

- motekey uses Android's Accessibility service to notice the app buttons. It cannot read the screen and does not store key presses.
- It uses the Bluetooth permission only to show your remote's name and model. Neither leaves the TV.
- It goes online only to check for updates, when you open it or ask it to, and only to GitHub.

## Build

On Ubuntu 24.04, install the packages listed in [`build.sh`](build.sh) and run it. Pushing a tag such as `v1.0` builds, signs and publishes a release.

The screen is a web page in [`screen/`](screen), shown in a WebView. Its font is [Outfit](https://github.com/Outfitio/Outfit-Fonts), under the [SIL Open Font License](screen/Outfit-OFL.txt).

## License

Copyright (C) 2026 Razvan Andrei Timofte

motekey is free software under the [GNU General Public License v3.0](LICENSE). You may use, change and share it. If you share a changed version, share its code under the same license. It comes with no warranty.

The Outfit font has its own license, the [SIL Open Font License](screen/Outfit-OFL.txt).

## Credits

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/dev-interactive.svg">
    <img src="assets/dev-interactive-light.svg" alt="dev / interactive" width="340">
  </picture>
</p>

<p align="center">Developed by <a href="https://github.com/razandtim">Razvan Andrei Timofte</a></p>

<p align="center"><sub><i>motekey is an independent project, not affiliated with TCL, Google, Xiaomi or any other brand mentioned here. App names and icons belong to their owners.</i></sub></p>
