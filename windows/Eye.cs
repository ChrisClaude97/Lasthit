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
            var s = game.Height / 1080.0; int w = half * 2, x = (int)Math.Round(game.X + game.Width / 2.0 - half * s), y = (int)Math.Round(game.Y + from * s);
            IntPtr screen = Native.GetDC(IntPtr.Zero), mem = Native.CreateCompatibleDC(screen), bits = IntPtr.Zero, picture = IntPtr.Zero;
            try
            {
                var info = new Native.BitmapInfo { Size = 40, Width = w, Height = -tall, Planes = 1, BitCount = 32 };
                picture = Native.CreateDIBSection(screen, ref info, 0, out bits, IntPtr.Zero, 0); if (picture == IntPtr.Zero) return null;
                var old = Native.SelectObject(mem, picture); Native.SetStretchBltMode(mem, Native.Halftone); Native.SetBrushOrgEx(mem, 0, 0, IntPtr.Zero);
                var ok = Native.StretchBlt(mem, 0, 0, w, tall, screen, x, y, (int)Math.Round(w * s), (int)Math.Round(tall * s), Native.SourceCopy); Native.GdiFlush();
                var data = new byte[w * tall * 4]; Marshal.Copy(bits, data, 0, data.Length); Native.SelectObject(mem, old);
                return ok ? Convert.ToBase64String(data) : null;
            }
            finally { if (picture != IntPtr.Zero) Native.DeleteObject(picture); Native.DeleteDC(mem); Native.ReleaseDC(IntPtr.Zero, screen); }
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
        [DllImport("gdi32.dll")] public static extern bool GdiFlush();
    }
}
