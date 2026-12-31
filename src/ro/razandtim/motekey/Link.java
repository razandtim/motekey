package ro.razandtim.motekey;

import android.app.Service;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;

/**
 * Connects the screen to KeyService. The screen is a WebView in a process of its own, so that its memory use
 * or a crash can never stop the buttons. Everything here runs on the main process's main thread, like KeyService.
 */
public class Link extends Service {
    // From the screen
    static final int HELLO = 1; // replyTo: where to send the messages below
    static final int FRONT = 2; // arg1: 1 while motekey is on screen
    static final int SET = 3;   // arg1: position in Buttons.CODES, data: pkg and label, or no pkg for TV default
    // To the screen
    static final int STATE = 4; // data: running, pkgs, labels
    static final int KEY = 5;   // arg1: position in Buttons.CODES, data: model of the remote
    static final int LIGHT = 6; // arg1: the key code of another button, only to light it up on the drawn remote, data: model of the remote

    private static Link link;
    private static Messenger screen;
    private static boolean front;

    private final Messenger inbox = new Messenger(new Handler(Looper.getMainLooper()) {
        @Override public void handleMessage(Message m) {
            if (m.what == HELLO) {
                screen = m.replyTo;
                sendState();
            } else if (m.what == FRONT) {
                front = m.arg1 == 1;
            } else if (m.what == SET && m.arg1 >= 0 && m.arg1 < Buttons.CODES.length) {
                Bundle b = m.getData();
                Buttons.setTarget(Link.this, Buttons.CODES[m.arg1], b.getString("pkg"), b.getString("label"));
            }
        }
    });

    @Override public void onCreate() { link = this; }
    @Override public void onDestroy() { link = null; }
    @Override public IBinder onBind(Intent intent) { return inbox.getBinder(); }

    /** Also called when the screen's process dies. */
    @Override
    public boolean onUnbind(Intent intent) {
        screen = null;
        front = false;
        return false;
    }

    /** While motekey is on screen the app buttons go to it and open nothing. False if it is not on screen. */
    static boolean toScreen(int button, String model) {
        return front && send(from(model, Message.obtain(null, KEY, button, 0)));
    }

    static void light(int code, String model) {
        if (front) send(from(model, Message.obtain(null, LIGHT, code, 0)));
    }

    private static Message from(String model, Message m) {
        Bundle b = new Bundle();
        b.putString("model", model);
        m.setData(b);
        return m;
    }

    static void sendState() {
        if (link == null || screen == null) return;
        int n = Buttons.CODES.length;
        String[] pkgs = new String[n], labels = new String[n];
        for (int i = 0; i < n; i++) {
            pkgs[i] = Buttons.target(link, Buttons.CODES[i]);
            labels[i] = Buttons.label(link, Buttons.CODES[i]);
        }
        Message m = Message.obtain(null, STATE);
        Bundle b = new Bundle();
        b.putBoolean("running", KeyService.running);
        b.putStringArray("pkgs", pkgs);
        b.putStringArray("labels", labels);
        m.setData(b);
        send(m);
    }

    private static boolean send(Message m) {
        if (screen == null) return false;
        try {
            screen.send(m);
            return true;
        } catch (RemoteException e) {
            screen = null;
            front = false;
            return false;
        }
    }
}
