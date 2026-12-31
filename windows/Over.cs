using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace LastHit
{
    /// <summary>
    /// A transparent window on top of the game that shows a small picture the panel gives it, and nothing else. Clicks and keys go through it to the game.
    /// It is an ordinary window of this program: nothing is put inside the game, and the game isn't asked anything.
    /// </summary>
    sealed class Over : NativeWindow, IDisposable
    {
        static readonly int Me = Process.GetCurrentProcess().Id;
        readonly Timer clock = new Timer { Interval = 500 };
        readonly Action<object> tell;
        readonly Action<string> note; readonly Action<string, double> mark; readonly string what;
        Rectangle? game; Size size; Point at; bool has, shown, watching, moving, full; Point? grip, put; IntPtr last; string told = "";
        /// <summary>The one that looks where the game is, and the others that go with it: the game's window is only looked for once.</summary>
        readonly bool first; readonly System.Collections.Generic.List<Over> rest = new System.Collections.Generic.List<Over>();
        /// <summary>For the build's proof: how many pictures, and how long the slowest took.</summary>
        public int Painted { get; private set; } public int Moved { get; private set; } public double Slowest { get; private set; }

        /// <summary>There are three: the row of timers, the card of the live tips, and the small counts under the portraits. Each is drawn only when it changes, and is taken off the screen when it has nothing to show.</summary>
        public Over(string name, string what, Action<object> tell, Action<string> note, Action<string, double> mark, Over? with = null)
        {
            this.tell = tell; this.note = note; this.mark = mark; this.what = what;
            CreateHandle(new CreateParams { Caption = name, Style = unchecked((int)Native.Popup), ExStyle = Native.Layered | Native.Through | Native.NoActivate | Native.ToolWindow | Native.TopMost });
            first = with == null; if (first) clock.Tick += (_, __) => Follow(); else with!.rest.Add(this);
        }
        public void Dispose() { clock.Dispose(); if (Handle != IntPtr.Zero) DestroyHandle(); }

        /// <summary>From here on it follows the game's window: where it is, and whether it is in front.</summary>
        public void Watch(bool on) { watching = on; told = ""; clock.Enabled = on && first; foreach (var x in rest) x.Watch(on); if (!on) { has = false; if (moving) Move(false); Show(false); } else if (first) Follow(); }
        void Follow()
        {
            // Without the game, and only while the person is choosing its place, the main screen stands in for it.
            var found = Eye.Game(); game = found ?? (moving ? Screen.PrimaryScreen.Bounds : (Rectangle?)null);
            // Whether the game had the screen for itself is only known while it is in front, and said after, when the person can read it.
            var front = found != null && Native.GetForegroundWindow() == Eye.Window(); if (front) full = Native.Full();
            var now = $"{game?.Width ?? 0} {game?.Height ?? 0} {found != null} {front} {full}";
            if (now != told) { told = now; tell(new { k = "game", w = game?.Width ?? 0, h = game?.Height ?? 0, on = found != null, front, full }); }
            Place(); foreach (var x in rest) { x.game = game; x.Place(); }
        }
        /// <summary>The game in front, this program in front, or whatever is in front being on another screen. Over the browser or the desktop there is nothing to see.</summary>
        bool InFront()
        {
            var front = Native.GetForegroundWindow(); if (front == IntPtr.Zero || moving) return true; var dota = Eye.Window(); if (front == dota) return true;
            Native.GetWindowThreadProcessId(front, out var id); return id == Me || (dota != IntPtr.Zero && Screen.FromHandle(front).DeviceName != Screen.FromHandle(dota).DeviceName);
        }
        void Place()
        {
            if (!(watching && has && game is Rectangle g && InFront())) { Show(false); return; }
            // Windows is only asked to move it when its place changed, or when another window came to the front and may be over it: asking twice a second for nothing made it draw the game again.
            var to = new Point(g.X + at.X, g.Y + at.Y); var front = Native.GetForegroundWindow(); if (grip == null && (to != put || front != last || !shown)) { Native.SetWindowPos(Handle, Native.OnTop, to.X, to.Y, 0, 0, Native.NoSize | Native.NoActivateMove); put = to; last = front; Moved++; } Show(true);
        }
        void Show(bool on) { if (on == shown) return; shown = on; Native.ShowWindow(Handle, on ? Native.ShowNoActivate : Native.Hide); }

        /// <summary>The picture, already drawn by the panel, and its place from the top left corner of the game. None: nothing on the screen.</summary>
        public void Paint(string? png, int x, int y)
        {
            if (png == null) { has = false; Show(false); return; }
            var watch = Stopwatch.StartNew(); if (grip == null) at = new Point(x, y);
            // Raw premultiplied BGRA ("raw:WxH:base64") goes straight into the DIB: PNG encode in the page and
            // decode here, every second on the UI thread, was a CPU burst the game felt as a jerk.
            if (png.StartsWith("raw:")) { var cut = png.IndexOf(':', 4); var dims = png.Substring(4, cut - 4).Split('x'); PutRaw(Convert.FromBase64String(png.Substring(cut + 1)), int.Parse(dims[0]), int.Parse(dims[1])); }
            else using (var from = new MemoryStream(Convert.FromBase64String(png))) using (var picture = new Bitmap(from)) Put(picture);
            has = true; Place(); Painted++; Slowest = Math.Max(Slowest, watch.Elapsed.TotalMilliseconds); mark(what, watch.Elapsed.TotalMilliseconds);
        }
        void Put(Bitmap picture)
        {
            size = picture.Size; IntPtr screen = Native.GetDC(IntPtr.Zero), mem = Native.CreateCompatibleDC(screen), bits, sheet = IntPtr.Zero;
            try
            {
                var info = new Native.BitmapInfo { Size = 40, Width = size.Width, Height = -size.Height, Planes = 1, BitCount = 32 };
                sheet = Native.CreateDIBSection(screen, ref info, 0, out bits, IntPtr.Zero, 0); if (sheet == IntPtr.Zero) return;
                using (var into = new Bitmap(size.Width, size.Height, size.Width * 4, PixelFormat.Format32bppPArgb, bits)) using (var g = Graphics.FromImage(into)) { g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy; g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.NearestNeighbor; g.DrawImage(picture, new Rectangle(Point.Empty, size)); g.Flush(); }
                var old = Native.SelectObject(mem, sheet); var s = new Native.Extent { W = size.Width, H = size.Height }; var zero = new Native.Point(); var how = new Native.Blend { Alpha = 255, Format = 1 };
                Native.UpdateLayeredWindow(Handle, screen, IntPtr.Zero, ref s, mem, ref zero, 0, ref how, 2); Native.SelectObject(mem, old);
            }
            finally { if (sheet != IntPtr.Zero) Native.DeleteObject(sheet); Native.DeleteDC(mem); Native.ReleaseDC(IntPtr.Zero, screen); }
        }

        void PutRaw(byte[] bgra, int w, int h)
        {
            if (bgra.Length < w * h * 4) return; size = new Size(w, h);
            IntPtr screen = Native.GetDC(IntPtr.Zero), mem = Native.CreateCompatibleDC(screen), bits, sheet = IntPtr.Zero;
            try
            {
                var info = new Native.BitmapInfo { Size = 40, Width = w, Height = -h, Planes = 1, BitCount = 32 };
                sheet = Native.CreateDIBSection(screen, ref info, 0, out bits, IntPtr.Zero, 0); if (sheet == IntPtr.Zero) return;
                Marshal.Copy(bgra, 0, bits, w * h * 4);
                var old = Native.SelectObject(mem, sheet); var s = new Native.Extent { W = w, H = h }; var zero = new Native.Point(); var how = new Native.Blend { Alpha = 255, Format = 1 };
                Native.UpdateLayeredWindow(Handle, screen, IntPtr.Zero, ref s, mem, ref zero, 0, ref how, 2); Native.SelectObject(mem, old);
            }
            finally { if (sheet != IntPtr.Zero) Native.DeleteObject(sheet); Native.DeleteDC(mem); Native.ReleaseDC(IntPtr.Zero, screen); }
        }
        /// <summary>While the person chooses its place the window takes the mouse. The rest of the time it lets everything through.</summary>
        public void Move(bool on)
        {
            moving = on; grip = null; put = null; if (!on) Native.ReleaseCapture(); var x = Native.GetWindowLong(Handle, Native.ExStyle); Native.SetWindowLong(Handle, Native.ExStyle, on ? x & ~Native.Through : x | Native.Through); note($"moving {on}"); if (watching) Follow();
        }
        protected override void WndProc(ref Message m)
        {
            switch (m.Msg)
            {
                case 0x0021: m.Result = (IntPtr)3; return; // The mouse never takes the game out of the front.
                case 0x0084: m.Result = (IntPtr)(moving ? 1 : -1); return;
                case 0x0201: if (moving) { grip = Cursor.Position; Native.SetCapture(Handle); } return;
                case 0x0200:
                    if (grip is Point p && game is Rectangle g) { var c = Cursor.Position; at.Offset(c.X - p.X, c.Y - p.Y); grip = c; Native.SetWindowPos(Handle, Native.OnTop, g.X + at.X, g.Y + at.Y, 0, 0, Native.NoSize | Native.NoActivateMove); }
                    return;
                case 0x0215: grip = null; return; // Capture lost (Alt+Tab, another window): never keep the mouse.
                case 0x0202: if (grip != null) { grip = null; Native.ReleaseCapture(); tell(new { k = "moved", x = at.X, y = at.Y, w = size.Width }); } return;
            }
            base.WndProc(ref m);
        }
    }
}
