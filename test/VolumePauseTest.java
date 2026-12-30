package ro.razandtim.motekey;

public class VolumePauseTest {
    static class Fake implements VolumePause.Tv {
        boolean watching = true;
        int switches;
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
        p.moved();
        check("stands aside at the first step", !f.watching);
        f.run(1999); check("still aside", !f.watching);
        f.run(1); check("watches again", f.watching && f.switches == 2);

        p.moved(); f.run(500);
        for (int i = 0; i < 100; i++) { p.moved(); f.run(50); }
        check("a long hold is not cut", !f.watching && f.switches == 3);
        f.run(1950); check("and ends", f.watching && f.switches == 4);

        p.moved(); p.stop(); f.run(5000);
        check("nothing after the service stops", f.switches == 5);
        System.out.println("volume tests OK");
    }
}
