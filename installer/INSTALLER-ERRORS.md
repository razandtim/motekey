# motekey installer: error codes

The installer shows a code when something goes wrong. The first digit is the step, in the order of the six circles: 1 connect, 2 download, 3 install, 4 start by itself, 5 turn on, 6 open. 7 is the clean-up after the install, 8 is the update of the installer itself.

| Code | What happened | What to do |
|---|---|---|
| **MK-11** | We can't find your TV | Check that the TV and this PC are on the same Wi-Fi and that Wireless debugging is still on. |
| **MK-12** | That code did not work | Check the TV: it shows a new code each time you open that page. |
| **MK-13** | We lost the TV | Check that the TV is on and that Wireless debugging or USB debugging is still on, then try again. |
| **MK-14** | The TV did not let us in | Try again and look at the TV. When it asks "Allow USB debugging?", choose Allow. If it does not ask, turn USB debugging off and on. |
| **MK-21** | Google's tools did not download | Check that this PC is online. A work network, VPN or antivirus can also block the download. |
| **MK-22** | motekey did not download | Check that this PC is online and that you can open github.com, then try again. |
| **MK-23** | The download is damaged | The file does not match the original, so it was not installed. Try again to download it once more. |
| **MK-31** | Your TV is out of space | Uninstall an app you no longer use on the TV, then try again. |
| **MK-32** | The TV blocked motekey | Try again and look at the TV. If it says Unsafe app blocked, press More details, then Install anyway. Do not turn off Play Protect. If there is no Install anyway, send us the details. |
| **MK-33** | Another motekey is in the way | The TV has a motekey from a different source. Uninstall it on the TV, then try again. Your button choices will be lost. |
| **MK-39** | The TV did not install motekey | Restart the TV, turn debugging on again and try once more. |
| **MK-41** | motekey can't start by itself | motekey is installed, but the TV did not let it start by itself, so your buttons won't change yet. Restart the TV and try again. |
| **MK-51** | motekey did not turn on | It is installed. On the TV, open motekey, press OK on "motekey is off" and turn it on there. |
| **MK-61** | motekey is on, but did not open | Your install is fine. Open motekey from the apps on your TV. |
| **MK-71** | The TV kept them on | motekey is installed and works. On the TV, open Settings, System, Developer options and turn off the switch at the top. That turns off debugging too. |
| **MK-81** | The installer did not update | Nothing was changed. Try again, or download the new installer from GitHub. |
| **MK-99** | Something unexpected happened | Close the installer, open it again and try once more. If it comes back, send us the details. |

## Still stuck?

Press **Report on GitHub** in the installer, or **Copy details** and paste them into a [new issue](https://github.com/razandtim/motekey/issues/new). The details hold the code, the TV model, the versions and what the TV answered. They leave out your pairing code and network address.
