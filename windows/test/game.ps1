# Stands in for Dota 2 in the build's test: a borderless window with its name that shows pieces of one of Valve's own screenshots, and a clock that runs.
param([string]$picture, [string]$log)
Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.IO; using System.Windows.Forms;
public class Game : Form {
  readonly Bitmap p; readonly string log;
  public Game(string file, string log) { p = new Bitmap(file); this.log = log; Text = "Dota 2"; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.Manual; Bounds = Screen.PrimaryScreen.Bounds; BackColor = Color.FromArgb(40, 60, 40); KeyPreview = true; DoubleBuffered = true; }
  protected override void OnPaint(PaintEventArgs e) {
    float s = ClientSize.Height / 1080f, c = ClientSize.Width / 2f; var g = e.Graphics; g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
    g.DrawImage(p, new RectangleF(c - 440 * s, 0, 880 * s, 60 * s), new RectangleF(0, 0, 880, 60), GraphicsUnit.Pixel);
    g.DrawImage(p, new RectangleF(c - 240 * s, 930 * s, 480 * s, 80 * s), new RectangleF(0, 60, 480, 80), GraphicsUnit.Pixel);
  }
  // What the game itself still gets of the keyboard.
  protected override void OnKeyDown(KeyEventArgs e) { File.AppendAllText(log, "game got " + e.KeyCode + "\r\n"); base.OnKeyDown(e); }
}
'@
[System.Windows.Forms.Application]::Run((New-Object Game($picture, $log)))
