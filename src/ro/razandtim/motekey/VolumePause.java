package ro.razandtim.motekey;

/**
 * Lets a held volume button move the volume. While any app can see the remote's buttons, Android TV takes the volume
 * buttons out before the part that repeats a held one, and does not show them to that app either
 * (KeyboardInterceptor and PhoneWindowManager in Android's source). So a held button gives one step, and an app
 * cannot add the others. What does work: once the volume moves, stop watching the buttons until it rests again.
 * The first press is then one step, and the next one can be held.
 */
final class VolumePause {
    /** What it needs from Android, so that it can be tested without it. */
    interface Tv {
        void watch(boolean buttons);
        void later(Runnable r, long ms);
        void cancel(Runnable r);
    }

    static final long REST = 2000; // ms without a change

    private final Tv tv;
    private boolean paused;

    VolumePause(Tv tv) { this.tv = tv; }

    private final Runnable resume = new Runnable() {
        @Override public void run() {
            paused = false;
            tv.watch(true);
        }
    };

    void moved() {
        if (!paused) {
            paused = true;
            tv.watch(false);
        }
        tv.cancel(resume); // watching again in the middle of a hold would end it
        tv.later(resume, REST);
    }

    void stop() {
        paused = false;
        tv.cancel(resume);
    }
}
