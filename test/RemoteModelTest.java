package ro.razandtim.motekey;

public class RemoteModelTest {
    static void check(String name, String want) {
        String got = RemoteModel.of(name);
        if (want == null ? got != null : !want.equals(got)) throw new AssertionError(name + " -> " + got + ", wanted " + want);
    }
    static void whole(String name, String want) {
        String got = RemoteModel.whole(name);
        if (!want.equals(got)) throw new AssertionError(name + " -> " + got + ", wanted " + want);
    }
    public static void main(String[] a) {
        check("BT_RC833A_B5", "RC833A");
        check("RC833A", "RC833A");
        check("bt_rc833a_b5", "RC833A");
        check("BT_RC833_U1", "RC833");
        check("BT_RC833_A1", "RC833");
        check("Chromecast Remote", "Chromecast");
        check("Living room Chromecast", null); // the Chromecast itself, not its remote
        if (!"Chromecast".equals(RemoteModel.of("Any name", 0x18d1, 0x9450))) throw new AssertionError("Chromecast by number");
        if (RemoteModel.of("Any name", 0x18d1, 1) != null) throw new AssertionError("another Google device");
        if (!"RC833".equals(RemoteModel.of("BT_RC833_U1", 1, 2))) throw new AssertionError("TCL by name");
        check("Xiaomi RC", "Xiaomi");
        check("Xiaomi Buds 3", null);
        if (!"Xiaomi".equals(RemoteModel.of("Any name", 0x2717, 0x32b9))) throw new AssertionError("Xiaomi by number");
        if (RemoteModel.of("Any name", 0x2717, 1) != null) throw new AssertionError("another Xiaomi device");
        check("Living room", null);
        check("SRC1234", null);
        check("WH-1000XM4", null);
        check("", null);
        check(null, null);
        whole("BT_RC833A_B5 Consumer Control", "BT_RC833A_B5");
        whole("BT_RC833A_B5 Keyboard", "BT_RC833A_B5");
        whole("BT_RC833A_B5", "BT_RC833A_B5");
        whole("Living room Keyboard remote", "Living room Keyboard remote");
        System.out.println("remote model tests OK");
    }
}
