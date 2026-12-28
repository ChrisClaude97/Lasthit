# Stands in for Dota 2 in the build's test: a borderless window with its name. The bar and the skills are pieces of a real 7.42 picture, the ground is the map
# picture of the site, and the clock runs with figures cut from real pictures. It paints all the time and writes down how evenly it manages to: that is what a player would notice.
param([string]$bar, [string]$here, [string]$log, [int]$from, [string]$things = "")
Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @'
using System; using System.Diagnostics; using System.Drawing; using System.Drawing.Imaging; using System.IO; using System.Globalization; using System.Collections.Generic; using System.Windows.Forms;
public class Game : Form {
  readonly Bitmap digits, still; readonly string log; readonly DateTime zero; readonly Stopwatch run = Stopwatch.StartNew(); double last, worst; int frames, second = -1; bool blind; float s, c;
  static Bitmap Get(string f) { var b = new Bitmap(f); b.SetResolution(96, 96); return b; }
  // What else is on the screen, one a line: middle or left, place and size, the seconds of the clock it is there, how far it walks, and its picture. Like the items and the heads of the minimap.
  class Thing { public bool Middle; public float X, Y, W, H, Walk; public int From, To; public Bitmap Picture; }
  readonly List<Thing> things = new List<Thing>();
  public Game(string bar, string here, string log, int from, string list) {
    if (list != "") foreach (var l in File.ReadAllLines(list)) { var p = l.Split(' '); if (p.Length == 9) things.Add(new Thing { Middle = p[0] == "middle", X = float.Parse(p[1], CultureInfo.InvariantCulture), Y = float.Parse(p[2], CultureInfo.InvariantCulture), W = float.Parse(p[3], CultureInfo.InvariantCulture), H = float.Parse(p[4], CultureInfo.InvariantCulture), From = int.Parse(p[5]), To = int.Parse(p[6]), Walk = float.Parse(p[7], CultureInfo.InvariantCulture), Picture = Get(Path.Combine(Path.GetDirectoryName(list), p[8])) }); }
    this.log = log; zero = DateTime.UtcNow.AddSeconds(-from); digits = Get(Path.Combine(here, "digits.png")); var r = Screen.PrimaryScreen.Bounds; s = r.Height / 1080f; c = r.Width / 2f;
    still = new Bitmap(r.Width, r.Height, PixelFormat.Format32bppPArgb); still.SetResolution(96, 96);
    using (var g = Graphics.FromImage(still)) using (var p = Get(bar)) using (var ground = Get(Path.Combine(here, "ground.jpg"))) {
      g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.DrawImage(ground, new Rectangle(0, 0, r.Width, r.Height));
      g.DrawImage(p, new RectangleF(c - 439.25f * s, 0, 879 * s, 58.5f * s), new RectangleF(0, 0, 586, 39), GraphicsUnit.Pixel); g.DrawImage(p, new RectangleF(c - 240 * s, 930 * s, 480 * s, 79.5f * s), new RectangleF(0, 40, 320, 53), GraphicsUnit.Pixel);
      using (var dark = new SolidBrush(Color.FromArgb(38, 48, 54))) g.FillRectangle(dark, c - 22 * s, 23.5f * s, 44 * s, 12.5f * s);
    }
    Text = "Dota 2"; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.Manual; Bounds = r; KeyPreview = true; SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.Opaque, true);
    File.AppendAllText(log, "zero " + (long)(zero - new DateTime(1970, 1, 1)).TotalMilliseconds + "\r\n"); Application.Idle += delegate { Invalidate(); };
  }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy; g.DrawImageUnscaled(still, 0, 0); g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceOver;
    int v = (int)(DateTime.UtcNow - zero).TotalSeconds; string text = v / 60 + ":" + (v % 60).ToString("00"); float[] at = text.Length == 5 ? new[] { -15.5f, -6.25f, 0.4f, 7, 16 } : new[] { -11, -4.6f, 1.75f, 11 };
    if (!blind) for (int k = 0; k < text.Length; k++) { int i = "0123456789:".IndexOf(text[k]), w = i > 9 ? 4 : 9; g.DrawImage(digits, new RectangleF(c + (at[k] - w / 2f) * s, 23 * s, w * s, 13 * s), new RectangleF(i * 40 + (40 - w * 4) / 2, 2, w * 4, 52), GraphicsUnit.Pixel); }
    foreach (var t in things) if (v >= t.From && v < t.To) g.DrawImage(t.Picture, new RectangleF((t.Middle ? c : 0) + (t.X + t.Walk * (float)Math.Sin(run.Elapsed.TotalSeconds / 6 + t.Y)) * s, t.Y * s, t.W * s, t.H * s), new RectangleF(0, 0, t.Picture.Width, t.Picture.Height), GraphicsUnit.Pixel);
    // Somebody walking, so that every picture is another one.
    double now = run.Elapsed.TotalMilliseconds; g.FillEllipse(Brushes.Gold, c + (float)Math.Sin(now / 700) * 260 * s, 560 * s, 34 * s, 34 * s);
    if (frames++ > 0) { worst = Math.Max(worst, now - last); if (now - last > 40) File.AppendAllText(log, "gap " + (long)(DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalMilliseconds + " " + (now - last).ToString("0") + "\r\n"); } last = now;
    if ((int)(now / 1000) != second) { if (second >= 0) File.AppendAllText(log, "second " + frames + " " + worst.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture) + "\r\n"); second = (int)(now / 1000); frames = 0; worst = 0; blind = File.Exists(log + ".blind"); }
    System.Threading.Thread.Sleep(4); BeginInvoke((Action)Invalidate);
  }
  // What the game itself still gets of the keyboard and the mouse.
  protected override void OnKeyDown(KeyEventArgs e) { File.AppendAllText(log, "game got " + e.KeyCode + "\r\n"); base.OnKeyDown(e); }
  protected override void OnMouseDown(MouseEventArgs e) { File.AppendAllText(log, "game clicked " + e.X + " " + e.Y + "\r\n"); base.OnMouseDown(e); }
}
'@
[System.Windows.Forms.Application]::Run((New-Object Game($bar, $here, $log, $from, $things)))
