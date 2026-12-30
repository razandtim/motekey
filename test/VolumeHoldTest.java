package ro.razandtim.motekey;

public class VolumeHoldTest {
    /** A TV with a clock of its own. repeats: it moves the volume by itself while the button is held. */
    static class Fake implements VolumeHold.Tv {
        final boolean repeats;
        int volume = 20, steps;
        long now, due = -1;
        Runnable next;
        boolean connected = true, held;
        Fake(boolean repeats) { this.repeats = repeats; }
        public int volume() { return volume; }
        public void step(int d) { volume += d; steps++; }
        public boolean connected(int device) { return connected; }
        public void later(Runnable r, long ms) { next = r; due = now + ms; }
        public void cancel(Runnable r) { next = null; }
        void run(long ms) {
            for (long end = now + ms; now < end; ) {
                now++;
                if (repeats && held && now >= 400 && now % 50 == 0) volume++;
                if (next != null && now == due) { Runnable r = next; next = null; r.run(); }
            }
        }
    }
    static void check(String what, int got, int want) {
        if (got != want) throw new AssertionError(what + ": " + got + ", wanted " + want);
    }
    static Fake press(Fake f, VolumeHold h, int direction, long ms) {
        f.held = true; f.volume += direction; h.down(5, 24, direction); f.run(ms);
        return f;
    }
    public static void main(String[] a) {
        Fake f = new Fake(false); VolumeHold h = new VolumeHold(f);
        press(f, h, 1, 150); h.up(5, 24); f.run(3000);
        check("a short press adds nothing", f.steps, 0);

        f = new Fake(false); h = new VolumeHold(f);
        press(f, h, 1, 1100); h.up(5, 24); f.run(3000);
        check("held for 1.1 s", f.volume, 20 + 1 + 11);

        f = new Fake(false); h = new VolumeHold(f);
        press(f, h, -1, 800); h.up(5, 24); f.run(3000);
        check("held down", f.volume, 20 - 1 - 5);

        f = new Fake(true); h = new VolumeHold(f);
        press(f, h, 1, 1100); f.held = false; h.up(5, 24); f.run(3000);
        check("a TV that repeats by itself", f.steps, 0);

        f = new Fake(false); h = new VolumeHold(f);
        press(f, h, 1, 800); f.connected = false; f.run(20000);
        check("the remote went away", f.steps, 5);

        f = new Fake(false); h = new VolumeHold(f);
        press(f, h, 1, 20000);
        check("a release that never came", f.steps, 109);

        f = new Fake(false); h = new VolumeHold(f);
        press(f, h, 1, 800); h.up(6, 24); f.run(50);
        check("another remote's release", f.steps, 6);
        h.down(5, 25, -1); f.run(100);
        check("the other volume button starts over", f.steps, 6);
        System.out.println("volume tests OK");
    }
}
