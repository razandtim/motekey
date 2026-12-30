package ro.razandtim.motekey;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Finds the remote's model in the name it was made with, e.g. "BT_RC833A_B5" is an RC833A. The Chromecast's and Xiaomi's also in the maker's numbers. */
final class RemoteModel {
    private static final Pattern MODEL = Pattern.compile("(?<![A-Z0-9])RC\\d{3,4}[A-Z]{0,3}(?![A-Z0-9])");

    /** Android lists each part of a remote as its own input device and puts what the part is after the name. */
    private static final Pattern PART = Pattern.compile("( (Consumer Control|System Control|Wireless Radio Control|System Multi Axis|Keyboard|Keypad|Mouse|Touchpad|Touchscreen|Stylus|Pen|UNKNOWN))+$");

    private RemoteModel() {}

    /** The remote's own name, from the name of one of its input devices. */
    static String whole(String inputDevice) {
        return PART.matcher(inputDevice).replaceFirst("");
    }

    static final String CHROMECAST = "Chromecast", XIAOMI = "Xiaomi";

    /** The same, for a connected remote, whose maker (USB vendor) and product numbers Android knows. */
    static String of(String factoryName, int vendor, int product) {
        if (vendor == 0x2717 && product == 0x32b9) return XIAOMI;
        return vendor == 0x18d1 && product == 0x9450 ? CHROMECAST : of(factoryName);
    }

    /** The model, or null if this is not the name of a remote motekey knows. */
    static String of(String factoryName) {
        if (factoryName == null) return null;
        String name = factoryName.toUpperCase(Locale.ROOT);
        if (name.contains("CHROMECAST") && name.contains("REMOTE")) return CHROMECAST;
        if (name.equals("XIAOMI RC")) return XIAOMI;
        Matcher m = MODEL.matcher(name);
        return m.find() ? m.group() : null;
    }
}
