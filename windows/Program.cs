using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LastHit
{
    /// <summary>
    /// A window with LastHit's live panel that does the two things a browser can't: hear the keys the person chose while
    /// Dota 2 is in front, and look at two small strips of the screen. It never opens the game, its files or its memory.
    /// </summary>
    static class Program
    {
        public const string Site = "https://playlasthit.com";

        [STAThread]
        static int Main(string[] args)
        {
            using var one = new Mutex(true, "LastHit.Panel", out var first);
            // Already open: that window comes to the front, instead of nothing happening.
            if (!first) { var w = Native.FindWindow(null, "LastHit"); if (w != IntPtr.Zero) { if (Native.IsIconic(w)) Native.ShowWindow(w, Native.Restore); Native.SetForegroundWindow(w); } return 0; }
            // Microsoft's three files go next to this one, in plain sight. Opened from inside the ZIP they aren't there: Windows only takes out the file that was tapped.
            var here = AppDomain.CurrentDomain.BaseDirectory;
            if (!new[] { "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "WebView2Loader.dll" }.All(x => File.Exists(Path.Combine(here, x))))
            {
                MessageBox.Show(System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "en" ? "Primero extrae el ZIP: clic derecho, «Extraer todo». Después abre LastHit desde esa carpeta." : "Extract the ZIP first: right click, “Extract All”. Then open LastHit from that folder.", "LastHit", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return 1;
            }
            return Run(args);
        }
        public static readonly string Folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "LastHit");

        [MethodImpl(MethodImplOptions.NoInlining)]
        static int Run(string[] args)
        {
            // The game always goes first: whatever this program and its page do, they do with what the game leaves free.
            try { using var me = Process.GetCurrentProcess(); me.PriorityClass = ProcessPriorityClass.BelowNormal; } catch (Exception e) when (e is System.ComponentModel.Win32Exception || e is InvalidOperationException) { }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            var spanish = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "en";
            // Only the build's own test passes these: a page of its own, a file to write what happened, and the size of the dots of a screen that isn't there.
            string? page = null, log = null; double? scale = null;
            for (var i = 0; i + 1 < args.Length; i += 2) { if (args[i] == "--test-page") page = args[i + 1]; else if (args[i] == "--test-log") log = args[i + 1]; else if (args[i] == "--test-scale") scale = double.Parse(args[i + 1], System.Globalization.CultureInfo.InvariantCulture); }
            try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
            catch (WebView2RuntimeNotFoundException)
            {
                var text = spanish ? "Falta Microsoft Edge WebView2, que viene con Windows 11 y casi siempre con Windows 10. ¿Abrir la página de Microsoft para instalarlo?" : "Microsoft Edge WebView2 is missing. It comes with Windows 11 and nearly always with Windows 10. Open Microsoft's page to install it?";
                if (MessageBox.Show(text, "LastHit", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes) Process.Start(new ProcessStartInfo("https://developer.microsoft.com/microsoft-edge/webview2/consumer/") { UseShellExecute = true });
                return 1;
            }
            Application.Run(new Panel(page ?? Site + "/panel", spanish, log, scale));
            return 0;
        }
    }

    sealed class Panel : Form
    {
        readonly WebView2 view = new WebView2 { Dock = DockStyle.Fill };
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 8_000_000 };
        readonly List<string> ids = new List<string>();
        readonly string start, place;
        readonly bool spanish;
        readonly string? log; readonly double? pretend;
        readonly Over over, tips;
        bool looking, peeking;

        public Panel(string start, bool spanish, string? log, double? scale)
        {
            this.start = start; this.spanish = spanish; this.log = log; pretend = scale;
            place = Path.Combine(Program.Folder, "window.txt");
            Text = "LastHit"; BackColor = Color.FromArgb(8, 32, 36); TopMost = true;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            Controls.Add(view); over = new Over("LastHit overlay", "paint", x => { Tell(x); Rest(); }, Note, Mark); tips = new Over("LastHit tips", "tip", _ => { }, Note, Mark, over); Resize += (_, __) => Rest(); Put();
        }

        /// <summary>Where the person left it. The first time, on the second screen if there is one.</summary>
        void Put()
        {
            StartPosition = FormStartPosition.Manual;
            try
            {
                var n = File.ReadAllText(place).Split(' ').Select(int.Parse).ToArray(); var was = new Rectangle(n[0], n[1], n[2], n[3]);
                if (Screen.AllScreens.FirstOrDefault(s => Rectangle.Intersect(s.WorkingArea, was).Width > 200)?.WorkingArea is Rectangle home)
                {
                    // Version 1.1.0 measured in dots and on a 4K screen left a window too narrow to read: that one gets its right size.
                    Least(Scale(home)); if (was.Width >= MinimumSize.Width && was.Height >= MinimumSize.Height) Bounds = was; else Usual(home); if (n[4] == 1) WindowState = FormWindowState.Maximized; return;
                }
            }
            catch (Exception e) when (e is IOException || e is FormatException || e is IndexOutOfRangeException || e is OverflowException || e is UnauthorizedAccessException) { }
            var other = Screen.AllScreens.FirstOrDefault(s => !s.Primary)?.WorkingArea;
            if (other is Rectangle o) { Least(Scale(o)); Bounds = Rectangle.Inflate(o, -40, -40); WindowState = FormWindowState.Maximized; }
            else Usual(Screen.PrimaryScreen.WorkingArea);
        }
        double Scale(Rectangle area) => pretend ?? Native.Scale(area);
        void Least(double k) => MinimumSize = new Size((int)(420 * k), (int)(480 * k));
        /// <summary>A column on the right, as wide for the eye on any screen.</summary>
        void Usual(Rectangle a) { var k = Scale(a); Least(k); int w = Math.Min((int)(460 * k), a.Width), h = Math.Min((int)(900 * k), a.Height - 80); Bounds = new Rectangle(Math.Max(a.Left, a.Right - w - 20), a.Top + 40, w, h); }
        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            Free(); if (over.Painted > 0) Note($"overlay: {over.Painted} pictures, the slowest {over.Slowest.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture)} ms"); over.Dispose();
            if (tips.Painted > 0) Note($"tips: {tips.Painted} pictures, the slowest {tips.Slowest.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture)} ms"); tips.Dispose(); Note($"moved: {over.Moved} and {tips.Moved} times");
            var b = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            try { File.WriteAllText(place, $"{b.X} {b.Y} {b.Width} {b.Height} {(WindowState == FormWindowState.Maximized ? 1 : 0)}"); } catch (Exception x) when (x is IOException || x is UnauthorizedAccessException) { }
            base.OnFormClosing(e);
        }

        protected override async void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            try
            {
                // Behind the game the page has to go on counting, and its voice has to sound without a click first. The graphics card is left whole for the game.
                var options = new CoreWebView2EnvironmentOptions("--disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion --autoplay-policy=no-user-gesture-required --disable-gpu" + (log == null ? "" : " --remote-debugging-port=9333"));
                await view.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Folder, "web"), options));
                var web = view.CoreWebView2;
                web.Settings.UserAgent += " LastHitWindows/" + Application.ProductVersion.Split('+')[0];
                web.Settings.AreDevToolsEnabled = log != null; web.Settings.IsStatusBarEnabled = false; web.Settings.AreHostObjectsAllowed = false;
                // Any other page opens in the person's own browser: this window is only for LastHit.
                web.NavigationStarting += (_, x) => { if (!Mine(x.Uri)) { x.Cancel = true; Out(x.Uri); } };
                web.NewWindowRequested += (_, x) => { x.Handled = true; if (Mine(x.Uri)) web.Navigate(x.Uri); else Out(x.Uri); };
                web.WebMessageReceived += (_, x) => { if (Mine(x.Source)) Said(x.WebMessageAsJson); };
                web.PermissionRequested += (_, x) => { if (!Mine(x.Uri)) x.State = CoreWebView2PermissionState.Deny; };
                web.Navigate(start);
            }
            catch (Exception x) { Note("error " + x); if (log == null) MessageBox.Show((spanish ? "LastHit no pudo abrir su ventana.\n\n" : "LastHit couldn't open its window.\n\n") + x.Message, "LastHit"); Close(); }
        }
        /// <summary>LastHit's own address, or the page of the build's test.</summary>
        bool Mine(string address) => Uri.TryCreate(address, UriKind.Absolute, out var u) && Uri.TryCreate(start, UriKind.Absolute, out var s) && u.Scheme == s.Scheme && u.Authority == s.Authority;
        static void Out(string address) { if (Uri.TryCreate(address, UriKind.Absolute, out var u) && (u.Scheme == "https" || u.Scheme == "http")) Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); }
        /// <summary>Behind the game, or put away, the page goes on counting but isn't drawn: there is nobody to see it. On another screen, or pinned on top, it is.</summary>
        void Rest()
        {
            if (view.CoreWebView2 == null || IsDisposed) return; var dota = Eye.Window();
            var see = WindowState != FormWindowState.Minimized && (TopMost || dota == IntPtr.Zero || Native.GetForegroundWindow() != dota || Screen.FromHandle(dota).DeviceName != Screen.FromHandle(Handle).DeviceName);
            if (see != view.Visible) { view.Visible = see; Note(see ? "drawn" : "not drawn"); }
        }
        void Tell(object x) { if (view.CoreWebView2 != null) view.CoreWebView2.PostWebMessageAsJson(json.Serialize(x)); }
        /// <summary>When something was done and how long it took, for the build's test only.</summary>
        void Mark(string what, double ms) { if (log != null) Note($"@{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()} {what} {ms.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture)}"); }
        void Note(string text) { if (log != null) File.AppendAllText(log, text + "\n"); }

        void Said(string text)
        {
            if (json.DeserializeObject(text) is not Dictionary<string, object> x || !x.TryGetValue("k", out var k)) return;
            switch (k as string)
            {
                case "bind": Bind(x); break;
                case "pin": TopMost = x.TryGetValue("on", out var on) && on is true; Rest(); break;
                case "look": _ = Look(x); break;
                case "peek": _ = Peek(x); break;
                // The row of timers over the game: the panel draws it, this program only puts it on the screen.
                case "watch": over.Watch(x.TryGetValue("on", out var w) && w is true); break;
                case "over": if (x.TryGetValue("id", out var which) && which as string != "tips") break; (which == null ? over : tips).Paint(x.TryGetValue("png", out var png) ? png as string : null, x.TryGetValue("x", out var px) && px is int ax ? ax : 0, x.TryGetValue("y", out var py) && py is int ay ? ay : 0); break;
                case "move": over.Move(x.TryGetValue("on", out var v) && v is true); break;
                case "test": Note((x.TryGetValue("text", out var t) ? t as string : null) ?? ""); break;
                case "end": if (log != null) Close(); break;
            }
        }

        /// <summary>Asks Windows for each key the person chose, and only for those. What Windows refuses is told back.</summary>
        void Bind(Dictionary<string, object> x)
        {
            Free(); var bad = new List<string>();
            if (x.TryGetValue("keys", out var l) && l is object[] keys)
                foreach (var one in keys.OfType<Dictionary<string, object>>().Take(40))
                {
                    if (!(one.TryGetValue("id", out var id) && id is string name && one.TryGetValue("vk", out var v) && v is int vk && one.TryGetValue("mod", out var m) && m is int mod) || vk < 8 || vk > 254) continue;
                    if (Native.RegisterHotKey(Handle, ids.Count, (uint)(mod & 7) | Native.NoRepeat, (uint)vk)) ids.Add(name); else bad.Add(name);
                }
            Note($"bound {ids.Count} refused {bad.Count}"); Tell(new { k = "bound", bad });
        }
        void Free() { for (var i = 0; i < ids.Count; i++) Native.UnregisterHotKey(Handle, i); ids.Clear(); }
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == Native.HotKey) { var i = m.WParam.ToInt32(); if (i >= 0 && i < ids.Count) Tell(new { k = "key", id = ids[i] }); return; }
            // Taken to a screen with other dots: Windows says which size looks the same there.
            if (m.Msg == Native.DpiChanged) { Least((m.WParam.ToInt64() & 0xffff) / 96.0); var r = (Native.Rect)Marshal.PtrToStructure(m.LParam, typeof(Native.Rect)); Bounds = Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom); return; }
            base.WndProc(ref m);
        }

        /// <summary>Copies the strip at the top of the game, and the one of the skills when asked. One at a time, away from the window's own thread.</summary>
        async Task Look(Dictionary<string, object> x)
        {
            var n = x.TryGetValue("n", out var a) && a is int i ? i : 0; var low = x.TryGetValue("low", out var b) && b is true; var clock = x.TryGetValue("clock", out var c) && c is true;
            if (looking) { Tell(new { k = "shot", n, seen = false }); return; }
            looking = true; var took = Stopwatch.StartNew();
            try
            {
                var got = await Task.Run(() => { var g = Eye.Game(); return g is Rectangle r ? new[] { Eye.Strip(r, clock ? 40 : 500, 0, 90), low ? Eye.Strip(r, 240, 900, 120) : null } : null; });
                Tell(got?[0] == null ? new { k = "shot", n, seen = false } : (object)new { k = "shot", n, seen = true, top = got[0], low = got[1], ms = Math.Round(took.Elapsed.TotalMilliseconds, 1) });
            }
            finally { looking = false; Mark(clock ? "clock" : "look", took.Elapsed.TotalMilliseconds); Mark("copies", low ? 2 : 1); }
        }
        /// <summary>Copies up to three small pieces of the game for the live tips: the person's own items, and the minimap when they ask for it. Apart from the look above, so neither waits for the other.</summary>
        async Task Peek(Dictionary<string, object> x)
        {
            var n = x.TryGetValue("n", out var a) && a is int i ? i : 0; int At(Dictionary<string, object> p, string k) => p.TryGetValue(k, out var v) && v is int m ? m : 0;
            if (peeking || !(x.TryGetValue("parts", out var l) && l is object[] all)) { Tell(new { k = "piece", n, seen = false }); return; }
            peeking = true; var took = Stopwatch.StartNew();
            try
            {
                var got = await Task.Run(() => { var g = Eye.Game(); return g is Rectangle r ? all.OfType<Dictionary<string, object>>().Take(3).Select(p => Eye.Piece(r, p.TryGetValue("from", out var f) && f as string == "middle", At(p, "x"), At(p, "y"), At(p, "w"), At(p, "h"))).ToArray() : null; });
                Tell(got == null ? new { k = "piece", n, seen = false } : (object)new { k = "piece", n, seen = true, parts = got, ms = Math.Round(took.Elapsed.TotalMilliseconds, 1) });
            }
            finally { peeking = false; Mark("peek", took.Elapsed.TotalMilliseconds); Mark("copies", Math.Min(3, all.Length)); }
        }
    }
}
