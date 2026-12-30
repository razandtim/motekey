package ro.razandtim.motekey;

/**
 * Keeps the volume moving while its button is held. On many TVs Android stops repeating a held volume button
 * once any accessibility service can see the keys. The press itself still goes to the TV, which makes the first step;
 * this only adds the ones that would be missing. A TV that does repeat by itself is left alone.
 */
final class VolumeHold {
    /** What it needs from Android, so that it can be tested without it. */
    interface Tv {
        int volume();
        void step(int direction);
        boolean connected(int device);      // false once the remote is gone, and its release will never come
        void later(Runnable r, long ms);
        void cancel(Runnable r);
    }

    static final long FIRST_LOOK = 200, SECOND_LOOK = 600, EVERY = 50, LONGEST = 6000; // ms after the press

    private final Tv tv;
    private int code = -1, device, direction, before;
    private long time;

    VolumeHold(Tv tv) { this.tv = tv; }

    private final Runnable next = new Runnable() {
        @Override public void run() {
            if (time == FIRST_LOOK) { // the TV's own step is done
                before = tv.volume();
                go(SECOND_LOOK);
            } else if (time > LONGEST || !tv.connected(device) || time == SECOND_LOOK && tv.volume() != before) {
                stop(); // held too long to be true, the remote is gone, or the TV repeats by itself
            } else {
                tv.step(direction);
                go(time + EVERY);
            }
        }
    };

    private void go(long at) {
        tv.later(next, at - time);
        time = at;
    }

    void down(int device, int code, int direction) {
        stop();
        this.device = device;
        this.code = code;
        this.direction = direction;
        time = 0;
        go(FIRST_LOOK);
    }

    void up(int device, int code) {
        if (code == this.code && device == this.device) stop();
    }

    void stop() {
        code = -1;
        tv.cancel(next);
    }
}
