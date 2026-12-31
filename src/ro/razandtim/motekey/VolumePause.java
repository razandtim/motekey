package ro.razandtim.motekey;

/**
 * Lets a held volume button move the volume. While any app can see the remote's buttons, Android TV takes the volume
 * buttons out before the part that repeats a held one, and does not show them to that app either
 * (KeyboardInterceptor and PhoneWindowManager in Android's source). So a held button gives one step, and an app
 * cannot add the others. What does work: once the volume moves, stop watching the buttons until it rests again.
 * The first press is then one step, and the next one can be held.
 *
 * Android's message that the volume moved starts this, but cannot say when it ends: on a Chromecast HD (Android 14)
 * none came in time during a hold, and watching again cut the hold off. So while it waits, it reads the volume itself.
 */
final class VolumePause {
    /** What it needs from Android, so that it can be tested without it. */
    interface Tv {
        void watch(boolean buttons);
        int level();
        void later(Runnable r, long ms);
        void cancel(Runnable r);
    }

    static final long REST = 3000; // ms without a change
    static final long LOOK = 200;

    private final Tv tv;
    private boolean paused;
    private int level;
    private long rested;

    VolumePause(Tv tv) { this.tv = tv; }

    private final Runnable look = new Runnable() {
        @Override public void run() {
            int now = tv.level();
            rested = now == level ? rested + LOOK : 0;
            level = now;
            if (rested < REST) {
                tv.later(this, LOOK);
                return;
            }
            paused = false;
            tv.watch(true);
        }
    };

    void moved() {
        rested = 0;
        if (paused) return;
        paused = true;
        level = tv.level();
        tv.watch(false);
        tv.later(look, LOOK);
    }

    void stop() {
        paused = false;
        tv.cancel(look);
    }
}
