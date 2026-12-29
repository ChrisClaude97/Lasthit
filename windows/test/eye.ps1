# Copies pieces of the screen the way the program does, again and again, and says how long each took. For measuring only: it is not part of the program.
param([string]$source, [string]$pieces, [int]$every, [int]$seconds)
$look = @'
namespace LastHit {
  public static class Look {
    // x from the left edge, or from the middle of the game when `mid`: all of it measured on a screen 1080 dots tall.
    static int Piece(Rectangle g, bool mid, int x, int y, int w, int h) {
      var s = g.Height / 1080.0; IntPtr screen = Native.GetDC(IntPtr.Zero), mem = Native.CreateCompatibleDC(screen), bits, picture;
      var info = new Native.BitmapInfo { Size = 40, Width = w, Height = -h, Planes = 1, BitCount = 32 }; picture = Native.CreateDIBSection(screen, ref info, 0, out bits, IntPtr.Zero, 0); var old = Native.SelectObject(mem, picture);
      Native.SetStretchBltMode(mem, Native.Halftone); Native.SetBrushOrgEx(mem, 0, 0, IntPtr.Zero); Native.StretchBlt(mem, 0, 0, w, h, screen, (int)(g.X + (mid ? g.Width / 2.0 : 0) + x * s), (int)(g.Y + y * s), (int)(w * s), (int)(h * s), Native.SourceCopy); Native.GdiFlush();
      var data = new byte[w * h * 4]; Marshal.Copy(bits, data, 0, data.Length); Native.SelectObject(mem, old); Native.DeleteObject(picture); Native.DeleteDC(mem); Native.ReleaseDC(IntPtr.Zero, screen);
      var seen = 0; for (var i = 0; i < data.Length; i += 400) if (data[i] + data[i + 1] + data[i + 2] > 60) seen++; return Convert.ToBase64String(data).Length > 0 ? seen : 0;
    }
    static int Now(Rectangle g, bool mid, int x, int y, int w, int h) { var s = g.Height / 1080.0; var got = Eye.Copy(w, h, new Rectangle((int)(g.X + (mid ? g.Width / 2.0 : 0) + x * s), (int)(g.Y + y * s), (int)(w * s), (int)(h * s))); return got == null ? 0 : got.Length; }
    public static string Run(string pieces, int every, int seconds) {
      var g = Eye.Game(); if (g == null) return "no game"; var r = g.Value; var took = new System.Collections.Generic.Dictionary<string, System.Collections.Generic.List<double>>(); var run = System.Diagnostics.Stopwatch.StartNew(); var n = 0; var seen = "";
      while (run.Elapsed.TotalSeconds < seconds) {
        foreach (var p in pieces.Split(',')) { var apart = p[0] == '+'; var q = p.TrimStart('+'); if (apart) System.Threading.Thread.Sleep(60); var t = System.Diagnostics.Stopwatch.StartNew(); System.Func<bool, int, int, int, int, int> cut = (mid, x, y, w, h) => apart ? Now(r, mid, x, y, w, h) : Piece(r, mid, x, y, w, h); var k = q == "clock" ? cut(true, -40, 0, 80, 90) : q == "items" ? cut(true, 140, 936, 220, 100) : cut(false, 0, 790, 290, 290); if (!took.ContainsKey(p)) { took[p] = new System.Collections.Generic.List<double>(); seen += p + " lit " + k + " "; } took[p].Add(t.Elapsed.TotalMilliseconds); }
        n++; var rest = every * n - run.Elapsed.TotalMilliseconds; if (rest > 0) System.Threading.Thread.Sleep((int)rest);
      }
      var o = r.Width + "x" + r.Height + " " + n + " looks, " + seen; foreach (var k in took) { k.Value.Sort(); o += "| " + k.Key + " middle " + k.Value[k.Value.Count / 2].ToString("0.0") + " ms, slowest " + k.Value[k.Value.Count - 1].ToString("0.0") + " ms "; }
      return o + "| processor " + (100 * System.Diagnostics.Process.GetCurrentProcess().TotalProcessorTime.TotalSeconds / run.Elapsed.TotalSeconds / Environment.ProcessorCount).ToString("0.00") + " % with its start";
    }
  }
}
'@
Add-Type -IgnoreWarnings -WarningAction SilentlyContinue -TypeDefinition ((Get-Content -Raw $source) + $look)
[LastHit.Look]::Run($pieces, $every, $seconds)
