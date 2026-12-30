package ro.razandtim.motekey;

public class ButtonsTest {
    static void check(int code, int want) {
        int got = Buttons.indexOf(code);
        if (got != want) throw new AssertionError(code + " -> " + got + ", wanted " + want);
    }
    public static void main(String[] a) {
        int[] rc833a = {4062, 4099, 190, 4057, 4020, 4141}, rc833 = {4062, 4099, 4065, 4020, 4137, 4159}, at = {0, 1, 2, 4, 6, 7};
        for (int i = 0; i < 6; i++) check(rc833a[i], i);
        for (int i = 0; i < 6; i++) check(rc833[i], at[i]);
        check(191, 0); // Netflix on the Chromecast remote
        check(193, 0); // the Xiaomi remote: Netflix, Prime Video, YouTube, Apps
        check(194, 1);
        check(190, 2);
        check(284, 8);
        check(192, -1); // its Xiaomi TV+ button stays with the TV
        check(24, -1); // volume up
        check(3, -1);  // home
        System.out.println("button tests OK");
    }
}
