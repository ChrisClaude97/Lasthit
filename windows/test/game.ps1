# Stands in for Dota 2 in the build's test: a borderless window with its name that shows pieces of one of Valve's own screenshots, and a clock that runs, with that screenshot's own digits (it has no 8 and no 9).
param([string]$picture, [string]$log, [string]$digits)
Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.IO; using System.Windows.Forms;
public class Game : Form {
  readonly Bitmap p, d; readonly string log; readonly DateTime zero = DateTime.Now.AddSeconds(-660); const string All = "0:5163742"; static readonly int[] X = { 0, 9, 13, 21, 27, 35, 43, 51, 59 }, W = { 9, 4, 8, 6, 8, 8, 8, 8, 8 };
  public Game(string file, string log, string digits) { p = new Bitmap(file); d = new Bitmap(digits); d.SetResolution(96, 96); p.SetResolution(96, 96); this.log = log; var t = new Timer { Interval = 200 }; t.Tick += delegate { Invalidate(); }; t.Start(); Text = "Dota 2"; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.Manual; Bounds = Screen.PrimaryScreen.Bounds; BackColor = Color.FromArgb(40, 60, 40); KeyPreview = true; DoubleBuffered = true; }
  protected override void OnPaint(PaintEventArgs e) {
    float s = ClientSize.Height / 1080f, c = ClientSize.Width / 2f; var g = e.Graphics; g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
    g.DrawImage(p, new RectangleF(c - 440 * s, 0, 880 * s, 60 * s), new RectangleF(0, 0, 880, 60), GraphicsUnit.Pixel);
    g.DrawImage(p, new RectangleF(c - 240 * s, 930 * s, 480 * s, 80 * s), new RectangleF(0, 60, 480, 80), GraphicsUnit.Pixel);
    int v = (int)(DateTime.Now - zero).TotalSeconds; string text = v / 60 + ":" + (v % 60).ToString("00"); float wide = 0, at; foreach (char k in text) wide += All.IndexOf(k) < 0 ? 8 : W[All.IndexOf(k)]; at = -wide / 2;
    using (var dark = new SolidBrush(Color.FromArgb(32, 38, 43))) g.FillRectangle(dark, c - 35 * s, 22 * s, 70 * s, 18 * s);
    foreach (char k in text) { int i = All.IndexOf(k); if (i >= 0) g.DrawImage(d, new RectangleF(c + at * s, 22 * s, W[i] * s, 18 * s), new RectangleF(X[i], 0, W[i], 18), GraphicsUnit.Pixel); at += i < 0 ? 8 : W[i]; }
  }
  // What the game itself still gets of the keyboard.
  protected override void OnKeyDown(KeyEventArgs e) { File.AppendAllText(log, "game got " + e.KeyCode + "\r\n"); base.OnKeyDown(e); }
}
'@
[System.Windows.Forms.Application]::Run((New-Object Game($picture, $log, $digits)))
