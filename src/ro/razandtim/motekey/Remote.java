package ro.razandtim.motekey;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;
import android.view.InputDevice;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.TreeMap;

/** A remote paired with the TV: the name shown in the Bluetooth menu, its model, and if it is connected right now. */
final class Remote {
    final String name;  // follows renames made in the Bluetooth menu
    final String model; // read from the factory name, so a rename does not change it
    final boolean connected;

    private Remote(String name, String model, boolean connected) {
        this.name = name;
        this.model = model;
        this.connected = connected;
    }

    /** The model of the remote this key came from, or "" for anything else, such as a keyboard or a controller. */
    static String model(InputDevice d) {
        String model = d == null ? null : RemoteModel.of(RemoteModel.whole(d.getName()), d.getVendorId(), d.getProductId());
        return model == null ? "" : model;
    }

    /** Every remote motekey can name, one of each model. Of two alike, the connected one. */
    static Collection<Remote> all(Context c) {
        Map<String, Remote> found = new TreeMap<String, Remote>(); // by model
        try {
            Map<String, String> connected = new HashMap<String, String>(); // factory name to model, or to "" if not a remote we know
            for (int id : InputDevice.getDeviceIds()) {
                InputDevice d = InputDevice.getDevice(id);
                if (d == null) continue;
                String name = RemoteModel.whole(d.getName()), model = model(d);
                if (!model.isEmpty() || !connected.containsKey(name)) connected.put(name, model);
            }
            BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
            if (bt != null && mayAsk(c)) {
                for (BluetoothDevice d : bt.getBondedDevices()) {
                    String factoryName = d.getName(), model = connected.get(factoryName);
                    if (model == null || model.isEmpty()) model = RemoteModel.of(factoryName);
                    if (model == null) continue;
                    String alias = alias(d);
                    Remote known = found.get(model);
                    if (known == null || !known.connected)
                        found.put(model, new Remote(alias == null || alias.trim().isEmpty() ? factoryName : alias, model, connected.containsKey(factoryName)));
                }
            }
            for (Map.Entry<String, String> e : connected.entrySet()) { // by its factory name, for when the Bluetooth menu cannot be read
                Remote known = found.get(e.getValue());
                if (e.getValue().isEmpty() || known != null && known.connected) continue;
                found.put(e.getValue(), new Remote(known == null ? e.getKey() : known.name, e.getValue(), true));
            }
        } catch (RuntimeException e) { // the TV refused Bluetooth access: motekey works without the names
            Log.w("motekey", "Could not read the remotes' names", e);
        }
        return found.values();
    }

    /** From Android 12 the names in the Bluetooth menu need a permission, which the installer grants. */
    private static boolean mayAsk(Context c) {
        return Build.VERSION.SDK_INT < 31 || c.checkSelfPermission("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED;
    }

    /** The name given in the Bluetooth menu. Public since Android 11, but this builds against an older SDK. */
    private static String alias(BluetoothDevice d) {
        try {
            return (String) BluetoothDevice.class.getMethod("getAlias").invoke(d);
        } catch (ReflectiveOperationException e) {
            return null;
        }
    }
}
