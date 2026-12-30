package ro.razandtim.motekey;

public class VolumePauseTest {
    static class Fake implements VolumePause.Tv {
        boolean watching = true;
        int switches, level = 20;
        public int level() { return level; }
        long now, due;
        Runnable next;
        public void watch(boolean b) { watching = b; switches++; }
        public void later(Runnable r, long ms) { next = r; due = now + ms; }
        public void cancel(Runnable r) { next = null; }
        void run(long ms) {
            for (long end = now + ms; now < end; ) {
                now++;
                if (next != null && now == due) { Runnable r = next; next = null; r.run(); }
            }
        }
    }
    static void check(String what, boolean ok) {
        if (!ok) throw new AssertionError(what);
    }
    public static void main(String[] a) {
        Fake f = new Fake(); VolumePause p = new VolumePause(f);
        f.level++; p.moved();
        check("stands aside at the first step", !f.watching);
        f.run(2999); check("still aside", !f.watching);
        f.run(1); check("watches again", f.watching && f.switches == 2);

        // From a Chromecast HD: a press, a pause, then a hold, and Android says nothing about the hold
        for (int[] t : new int[][]{{2000, 3700}, {1600, 2300}, {400, 1700}, {2700, 10000}}) {
            f.switches = 0;
            f.level = 20; p.moved(); f.run(t[0]);
            for (int ms = 0; ms < t[1]; ms += 50) { f.level++; f.run(50); check("a hold is not cut", !f.watching); }
            f.run(2700); check("still aside after a hold", !f.watching);
            f.run(500); check("and ends", f.watching && f.switches == 2);
        }

        // Messages alone keep it aside too
        f.switches = 0;
        for (int i = 0; i < 100; i++) { p.moved(); f.run(50); }
        check("messages keep it aside", !f.watching && f.switches == 1);
        // at the loudest nothing moves any more, so it ends
        f.run(3200); check("ends at the loudest", f.watching && f.switches == 2);

        f.level++; p.moved(); p.stop(); f.run(9000);
        check("nothing after the service stops", f.switches == 3);
        System.out.println("volume tests OK");
    }
}
