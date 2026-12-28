// The few things a person does with the keyboard and the mouse, and a photo of the screen: for the proof on a real Windows.
using System; using System.Drawing; using System.Runtime.InteropServices; using System.Text;
public static class H {
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware(); [DllImport("user32.dll")] static extern void keybd_event(byte k, byte s, uint f, IntPtr e); [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr w); [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string c, string t); [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr w, StringBuilder s, int n); [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr w); [StructLayout(LayoutKind.Sequential)] struct R { public int L, T, X, B; }
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr w, out R r); [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, uint d, IntPtr e); [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr w); [DllImport("gdi32.dll")] static extern bool BitBlt(IntPtr a, int x, int y, int w, int h, IntPtr b, int i, int j, uint op);
  static H() { SetProcessDPIAware(); } static void Rest(int ms) { System.Threading.Thread.Sleep(ms); }
  public static string Front(string name) { keybd_event(0x12, 0, 0, IntPtr.Zero); SetForegroundWindow(FindWindow(null, name)); keybd_event(0x12, 0, 2, IntPtr.Zero); Rest(400); return InFront(); }
  public static string InFront() { var s = new StringBuilder(200); GetWindowText(GetForegroundWindow(), s, 200); return s.ToString(); }
  public static void Press(int[] keys) { foreach (var k in keys) keybd_event((byte)k, 0, 0, IntPtr.Zero); Rest(60); Array.Reverse(keys); foreach (var k in keys) keybd_event((byte)k, 0, 2, IntPtr.Zero); }
  public static string Row() { return Seen("LastHit overlay"); }
  public static string Seen(string name) { var w = FindWindow(null, name); R r; if (w == IntPtr.Zero || !GetWindowRect(w, out r)) return "none"; return (IsWindowVisible(w) ? "seen " : "hidden ") + r.L + " " + r.T + " " + (r.X - r.L) + " " + (r.B - r.T); }
  // Puts a window away, or in one place on top of the others without giving it the keyboard.
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr w, int how); [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr w, IntPtr after, int x, int y, int a, int b, uint f);
  public static void Down(string name) { ShowWindow(FindWindow(null, name), 7); } public static void Up(string name) { ShowWindow(FindWindow(null, name), 4); }
  public static void Place(string name, int x, int y, int w, int h) { SetWindowPos(FindWindow(null, name), new IntPtr(-1), x, y, w, h, 0x10); }
  public static string Where(string name) { R r; GetWindowRect(FindWindow(null, name), out r); return r.L + " " + r.T + " " + (r.X - r.L) + " " + (r.B - r.T); }
  public static void Click(int x, int y) { SetCursorPos(x, y); Rest(80); mouse_event(2, 0, 0, 0, IntPtr.Zero); Rest(60); mouse_event(4, 0, 0, 0, IntPtr.Zero); }
  public static void Drag(int x, int y, int a, int b) { SetCursorPos(x, y); Rest(120); mouse_event(2, 0, 0, 0, IntPtr.Zero); for (var i = 1; i <= 12; i++) { Rest(40); SetCursorPos(x + (a - x) * i / 12, y + (b - y) * i / 12); } Rest(150); mouse_event(4, 0, 0, 0, IntPtr.Zero); }
  // With the windows that are drawn on top of the others, as a person sees it.
  public static void Photo(string file) { var b = System.Windows.Forms.Screen.PrimaryScreen.Bounds; using (var i = new Bitmap(b.Width, b.Height)) { using (var g = Graphics.FromImage(i)) { var to = g.GetHdc(); BitBlt(to, 0, 0, b.Width, b.Height, GetDC(IntPtr.Zero), 0, 0, 0x40CC0020); g.ReleaseHdc(to); } i.Save(file, System.Drawing.Imaging.ImageFormat.Jpeg); } }
}
