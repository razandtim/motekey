package ro.razandtim.motekey;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;
import android.view.InputDevice;

import java.util.HashMap;
import java.util.Map;

/** The TV's paired remote: the name shown in the Bluetooth menu, and its model. */
final class Remote {
    final String name;  // follows renames made in the Bluetooth menu
    final String model; // read from the factory name, so a rename does not change it

    private Remote(String name, String model) {
        this.name = name;
        this.model = model;
    }

    /** The remote, or null if none is known. Prefers one that is connected. */
    static Remote find(Context c) {
        try {
            Map<String, String> connected = new HashMap<String, String>(); // factory name to model, or to null if not a remote we know
            for (int id : InputDevice.getDeviceIds()) {
                InputDevice d = InputDevice.getDevice(id);
                if (d == null) continue;
                String name = RemoteModel.whole(d.getName()), model = RemoteModel.of(name, d.getVendorId(), d.getProductId());
                if (model != null || !connected.containsKey(name)) connected.put(name, model);
            }
            Remote plugged = null; // by its factory name, for when the Bluetooth menu cannot be read
            for (Map.Entry<String, String> e : connected.entrySet()) if (e.getValue() != null) plugged = new Remote(e.getKey(), e.getValue());
            BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
            if (bt == null || !mayAsk(c)) return plugged;
            Remote found = null;
            for (BluetoothDevice d : bt.getBondedDevices()) {
                String factoryName = d.getName();
                String model = connected.get(factoryName);
                if (model == null) model = RemoteModel.of(factoryName);
                if (model == null) continue;
                String alias = alias(d);
                Remote r = new Remote(alias == null || alias.trim().isEmpty() ? factoryName : alias, model);
                if (connected.containsKey(factoryName)) return r;
                if (found == null) found = r;
            }
            return found == null ? plugged : found;
        } catch (RuntimeException e) { // the TV refused Bluetooth access: motekey works without the name
            Log.w("motekey", "Could not read the remote's name", e);
            return null;
        }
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
