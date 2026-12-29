using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;

namespace LastHit
{
    /// <summary>What anybody sees on the screen, and nothing else: a copy of a strip of it, already at the size the page reads.</summary>
    static class Eye
    {
        public static IntPtr Window() { var w = Native.FindWindow("SDL_app", "Dota 2"); return w == IntPtr.Zero ? Native.FindWindow(null, "Dota 2") : w; }
        /// <summary>Where the game's window is. Windows is asked for a window with that name; the game itself is never asked anything.</summary>
        public static Rectangle? Game()
        {
            var w = Window();
            if (w == IntPtr.Zero || Native.IsIconic(w) || !Native.IsWindowVisible(w)) return null;
            if (!Native.GetClientRect(w, out var r)) return null;
            var p = new Native.Point(); if (!Native.ClientToScreen(w, ref p) || r.Right < 640 || r.Bottom < 480) return null;
            return new Rectangle(p.X, p.Y, r.Right, r.Bottom);
        }
        /// <summary>
        /// A strip around the middle of the game, measured on a screen 1080 dots tall: half its width, where it starts and how tall it is.
        /// Blue, green, red and an empty byte for each dot, in base64.
        /// </summary>
        public static string? Strip(Rectangle game, int half, int from, int tall)
        {
            var s = game.Height / 1080.0; return Copy(half * 2, tall, new Rectangle((int)Math.Round(game.X + game.Width / 2.0 - half * s), (int)Math.Round(game.Y + from * s), (int)Math.Round(half * 2 * s), (int)Math.Round(tall * s)));
        }
        /// <summary>The same for a small rectangle that starts anywhere, counted from the middle of the game or from its left edge. Nothing outside the game's window is ever copied.</summary>
        public static string? Piece(Rectangle game, bool middle, int left, int from, int w, int tall)
        {
            var s = game.Height / 1080.0; if (w < 8 || tall < 8 || w * tall > 90_000) return null;
            int X(int v) => (int)Math.Round(game.X + (middle ? game.Width / 2.0 : 0) + v * s); int Y(int v) => (int)Math.Round(game.Y + v * s);
            var r = Rectangle.FromLTRB(X(left), Y(from), X(left + w), Y(from + tall)); return game.Contains(r) ? Copy(w, tall, r) : null;
        }
        /// <summary>
        /// First the piece as it is, dot by dot, and only then smaller. While Windows takes a piece of the screen the game waits for it: made smaller on the way,
        /// on a 4K screen, it waited for all of that sum too (owner, Dec 28 2026: "siguen con pérdida de fps").
        /// </summary>
        internal static string? Copy(int w, int tall, Rectangle r)
        {
            IntPtr screen = Native.GetDC(IntPtr.Zero), a = Native.CreateCompatibleDC(screen), b = Native.CreateCompatibleDC(screen), whole = IntPtr.Zero, small = IntPtr.Zero, bits = IntPtr.Zero;
            try
            {
                IntPtr Sheet(int x, int y, out IntPtr at) { var info = new Native.BitmapInfo { Size = 40, Width = x, Height = -y, Planes = 1, BitCount = 32 }; return Native.CreateDIBSection(screen, ref info, 0, out at, IntPtr.Zero, 0); }
                whole = Sheet(r.Width, r.Height, out bits); if (whole == IntPtr.Zero) return null; var was = Native.SelectObject(a, whole);
                var ok = Native.BitBlt(a, 0, 0, r.Width, r.Height, screen, r.X, r.Y, Native.SourceCopy); Native.GdiFlush();
                if (ok && (r.Width != w || r.Height != tall))
                {
                    small = Sheet(w, tall, out bits); if (small == IntPtr.Zero) { Native.SelectObject(a, was); return null; }
                    var old = Native.SelectObject(b, small); Native.SetStretchBltMode(b, Native.Halftone); Native.SetBrushOrgEx(b, 0, 0, IntPtr.Zero);
                    ok = Native.StretchBlt(b, 0, 0, w, tall, a, 0, 0, r.Width, r.Height, Native.SourceCopy); Native.GdiFlush(); Native.SelectObject(b, old);
                }
                Native.SelectObject(a, was); if (!ok) return null; var data = new byte[w * tall * 4]; Marshal.Copy(bits, data, 0, data.Length); return Convert.ToBase64String(data);
            }
            finally { foreach (var x in new[] { whole, small }) if (x != IntPtr.Zero) Native.DeleteObject(x); Native.DeleteDC(a); Native.DeleteDC(b); Native.ReleaseDC(IntPtr.Zero, screen); }
        }
    }

    /// <summary>The few functions of Windows this program uses. None of them reads or writes in another program.</summary>
    static class Native
    {
        public const int HotKey = 0x0312, DpiChanged = 0x02E0, Halftone = 4, Restore = 9; public const uint NoRepeat = 0x4000, SourceCopy = 0x00CC0020, Popup = 0x80000000, NoSize = 1, NoActivateMove = 0x10;
        public const int Layered = 0x80000, Through = 0x20, NoActivate = 0x08000000, ToolWindow = 0x80, TopMost = 8, ExStyle = -20, Hide = 0, ShowNoActivate = 8; public static readonly IntPtr OnTop = new IntPtr(-1);
        [StructLayout(LayoutKind.Sequential)] public struct Extent { public int W, H; }
        [StructLayout(LayoutKind.Sequential, Pack = 1)] public struct Blend { public byte Op, Flags, Alpha, Format; }
        [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr w);
        [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(Point p, uint how);
        [DllImport("shcore.dll")] static extern int GetDpiForMonitor(IntPtr screen, int kind, out uint x, out uint y);
        [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int state);
        /// <summary>How many dots this screen uses for each one of an ordinary screen: 1 there, and usually 1.5 to 2.25 on a 4K one.</summary>
        public static double Scale(Rectangle area)
        {
            try { return GetDpiForMonitor(MonitorFromPoint(new Point { X = area.Left + area.Width / 2, Y = area.Top + area.Height / 2 }, 2), 0, out var x, out _) == 0 && x > 0 ? x / 96.0 : 1; }
            catch (Exception e) when (e is DllNotFoundException || e is EntryPointNotFoundException) { return 1; }
        }
        /// <summary>Windows says that some program has the whole screen for itself: there no other window can be seen.</summary>
        public static bool Full() => SHQueryUserNotificationState(out var s) == 0 && s == 3;
        [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr w, out int id);
        [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr w, IntPtr after, int x, int y, int cx, int cy, uint how);
        [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr w, int how);
        [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr w, int what);
        [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr w, int what, int v);
        [DllImport("user32.dll")] public static extern IntPtr SetCapture(IntPtr w);
        [DllImport("user32.dll")] public static extern bool ReleaseCapture();
        [DllImport("user32.dll", SetLastError = true)] public static extern bool UpdateLayeredWindow(IntPtr w, IntPtr screen, IntPtr place, ref Extent size, IntPtr from, ref Point at, int key, ref Blend how, int flags);
        [StructLayout(LayoutKind.Sequential)] public struct Point { public int X, Y; }
        [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
        [StructLayout(LayoutKind.Sequential)] public struct BitmapInfo { public int Size, Width, Height; public short Planes, BitCount; public int Compression, SizeImage, XPels, YPels, ClrUsed, ClrImportant, Colors; }
        [DllImport("user32.dll", SetLastError = true)] public static extern bool RegisterHotKey(IntPtr w, int id, uint mod, uint vk);
        [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr w, int id);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string? kind, string title);
        [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr w);
        [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr w);
        [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr w, out Rect r);
        [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr w, ref Point p);
        [DllImport("user32.dll")] public static extern IntPtr GetDC(IntPtr w);
        [DllImport("user32.dll")] public static extern int ReleaseDC(IntPtr w, IntPtr dc);
        [DllImport("gdi32.dll")] public static extern IntPtr CreateCompatibleDC(IntPtr dc);
        [DllImport("gdi32.dll")] public static extern bool DeleteDC(IntPtr dc);
        [DllImport("gdi32.dll")] public static extern IntPtr CreateDIBSection(IntPtr dc, ref BitmapInfo info, uint use, out IntPtr bits, IntPtr section, uint offset);
        [DllImport("gdi32.dll")] public static extern IntPtr SelectObject(IntPtr dc, IntPtr x);
        [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr x);
        [DllImport("gdi32.dll")] public static extern int SetStretchBltMode(IntPtr dc, int mode);
        [DllImport("gdi32.dll")] public static extern bool SetBrushOrgEx(IntPtr dc, int x, int y, IntPtr old);
        [DllImport("gdi32.dll")] public static extern bool StretchBlt(IntPtr to, int x, int y, int w, int h, IntPtr from, int sx, int sy, int sw, int sh, uint how);
        [DllImport("gdi32.dll")] public static extern bool BitBlt(IntPtr to, int x, int y, int w, int h, IntPtr from, int sx, int sy, uint how);
        [DllImport("gdi32.dll")] public static extern bool GdiFlush();
    }
}
