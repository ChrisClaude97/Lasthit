using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Runtime.InteropServices;

namespace LastHit
{
    /// <summary>
    /// Screen copy through DXGI Desktop Duplication instead of GDI BitBlt. BitBlt from the screen DC holds the
    /// compositor for about 33 ms per copy (measured Dec 29 2026), which the player feels as an instant FPS drop
    /// that recovers, again and again. Desktop Duplication hands over the frame the compositor already made.
    /// Dec 30 2026, still small jerks with the first DXGI build: that version copied the WHOLE monitor into a new
    /// staging texture and a new 8-33 MB array on every call and held the duplicated frame through the Map sync.
    /// This version copies only the asked rectangle (CopySubresourceRegion), reuses staging textures and the CPU
    /// buffer, and reuses a frame younger than 60 ms for burst calls (top strip + bottom strip, grouped pieces).
    /// Jan 1 2027: none of those versions ever copied anything (219 tries, 219 BitBlt), because the number of
    /// IDXGIOutputDuplication was not Windows' and the context lacked Dispatch and DispatchIndirect. Every interface
    /// here follows the official headers, in their order, and the proof fails if the copy falls back. The frame is
    /// kept until just before the next one is asked for, as Microsoft recommends for speed. Only the rectangle Eye asks for (inside the game
    /// window) is ever read out. Any failure returns null and Eye falls back to BitBlt; setup failures back off
    /// 30 s instead of retrying device creation on every call. `How` says which path ran, for the owner panel.
    /// </summary>
    static class Dxgi
    {
        const int WaitTimeout = unchecked((int)0x887A0027), AccessLost = unchecked((int)0x887A0026);
        static readonly object Gate = new object();
        static ID3D11Device? device; static ID3D11DeviceContext? context; static IDXGIOutputDuplication? dup;
        static Rectangle monitor, frameRect; static byte[]? frame; static int stride, frameBytes; static bool rgba; static DateTime frameAt;
        static ID3D11Texture2D? shown; static bool held, drawn; static DateTime shownAt;
        static readonly Dictionary<long, ID3D11Texture2D> Staging = new Dictionary<long, ID3D11Texture2D>();
        static DateTime retryAt; static string reason = "not tried yet";
        public static int Calls, Fallbacks; public static double LastMs;
        public static string How => $"dxgi {LastMs:0.0}ms calls={Calls} fallbacks={Fallbacks} {reason}";

        /// <summary>`all` copied once from the duplicated frame, then each cut scaled to the size the page reads. Null: duplication unavailable, use BitBlt.</summary>
        public static string?[]? Copy(Rectangle all, (Rectangle r, int w, int tall)[] cuts)
        {
            lock (Gate)
            {
                var took = Stopwatch.StartNew();
                try
                {
                    if (!Ensure(all)) { Fallbacks++; return null; }
                    var want = Rectangle.Intersect(all, monitor); if (want.IsEmpty) { reason = "outside monitor"; Fallbacks++; return null; }
                    var fresh = frame != null && frameRect.Contains(want) && (DateTime.UtcNow - frameAt).TotalMilliseconds < 60;
                    if (!fresh && !Grab(want)) { Fallbacks++; return null; }
                    var got = new string?[cuts.Length];
                    for (var i = 0; i < cuts.Length; i++) got[i] = Cut(cuts[i].r, cuts[i].w, cuts[i].tall);
                    if (Array.TrueForAll(got, x => x == null)) { reason = "cuts outside frame"; Fallbacks++; return null; }
                    Calls++; reason = "ok"; return got;
                }
                catch (Exception e) { reason = e.GetType().Name; Reset(); retryAt = DateTime.UtcNow.AddSeconds(30); Fallbacks++; return null; }
                finally { LastMs = took.Elapsed.TotalMilliseconds; }
            }
        }

        static bool Ensure(Rectangle all)
        {
            var centre = new Point(all.Left + all.Width / 2, all.Top + all.Height / 2);
            if (dup != null && monitor.Contains(centre)) return true;
            if (DateTime.UtcNow < retryAt) return false;
            Reset();
            // The device must be created on the adapter that owns the output: DuplicateOutput rejects a device
            // from another adapter (integrated + discrete GPU), and the first builds created it on the default
            // adapter before enumerating, silently falling back to BitBlt and its 33 ms compositor hold.
            if (CreateDXGIFactory1(typeof(IDXGIFactory1).GUID, out var factoryObj) != 0 || !(factoryObj is IDXGIFactory1 factory)) { reason = "no dxgi factory"; retryAt = DateTime.UtcNow.AddSeconds(30); return false; }
            try
            {
                for (var a = 0; factory.EnumAdapters(a, out var adapter) == 0; a++)
                {
                    try
                    {
                        for (var o = 0; adapter.EnumOutputs(o, out var output) == 0; o++)
                        {
                            try
                            {
                                if (output.GetDesc(out var desc) != 0) continue;
                                var bounds = Rectangle.FromLTRB(desc.DesktopCoordinates.Left, desc.DesktopCoordinates.Top, desc.DesktopCoordinates.Right, desc.DesktopCoordinates.Bottom);
                                // Rotation 0 = unspecified, 1 = identity: both are the ordinary unrotated monitor.
                                // The first build rejected 0, silently falling back to BitBlt on drivers that report it.
                                if (!bounds.Contains(centre) || desc.Rotation > 1) continue;
                                if (!(output is IDXGIOutput1 output1)) continue;
                                if (D3D11CreateDevice(adapter, 0, IntPtr.Zero, 0x20, null, 0, 7, out device, out _, out context) != 0 || device == null || context == null) { reason = "no d3d11 device"; Reset(); continue; }
                                var hr = output1.DuplicateOutput(device, out dup);
                                if (hr != 0 || dup == null) { reason = $"DuplicateOutput 0x{hr:X8}"; Reset(); continue; }
                                monitor = bounds; frame = null; frameRect = Rectangle.Empty;
                                return true;
                            }
                            finally { Marshal.ReleaseComObject(output); }
                        }
                    }
                    finally { Marshal.ReleaseComObject(adapter); }
                }
                if (reason == "ok" || reason == "not tried yet") reason = "no duplicable output";
                retryAt = DateTime.UtcNow.AddSeconds(30); return false;
            }
            finally { Marshal.ReleaseComObject(factory); }
        }

        /// <summary>
        /// Copy only `want` out of the newest duplicated frame. That frame is kept: a second piece asked within 60 ms comes out of it, and it is given back only
        /// when a newer one is needed, because while nobody holds one Windows copies every new picture of the game into it.
        /// </summary>
        static bool Grab(Rectangle want)
        {
            if (dup == null || device == null || context == null) return false;
            if (shown == null || (DateTime.UtcNow - shownAt).TotalMilliseconds > 60)
            {
                Let(); var hr = dup.AcquireNextFrame(50, out var info, out var resource); held = hr == 0;
                // No new frame presented means the screen is unchanged: the last copy is still exact, however old.
                // Falling back to BitBlt here was a 33 ms hold for a picture we already had.
                if (hr == WaitTimeout) { reason = "frame timeout"; return frame != null && frameRect.Contains(want); }
                if (hr == AccessLost) { reason = "access lost (mode change/fullscreen)"; Reset(); retryAt = DateTime.UtcNow.AddSeconds(2); return false; }
                if (hr != 0 || resource == null) { reason = $"AcquireNextFrame 0x{hr:X8}"; return false; }
                if (!(resource is ID3D11Texture2D texture)) { Marshal.ReleaseComObject(resource); reason = "frame not a texture"; return false; }
                shown = texture; shownAt = DateTime.UtcNow;
                // Before the first picture Windows can hand over only a move of the mouse, with nothing drawn in it.
                if (info.AccumulatedFrames == 0 && !drawn) { Let(); reason = "no picture yet"; return false; }
                drawn = true;
            }
            shown.GetDesc(out var desc);
            if (desc.Format != 87 && desc.Format != 28) { reason = $"format {desc.Format} (HDR/10-bit?)"; retryAt = DateTime.UtcNow.AddSeconds(30); return false; }
            var staging = Stage(want.Width, want.Height, desc.Format); if (staging == null) { reason = "no staging texture"; return false; }
            var box = new Box { Left = want.Left - monitor.Left, Top = want.Top - monitor.Top, Front = 0, Right = want.Right - monitor.Left, Bottom = want.Bottom - monitor.Top, Back = 1 };
            context.CopySubresourceRegion(staging, 0, 0, 0, 0, shown, 0, ref box);
            if (context.Map(staging, 0, 1, 0, out var mapped) != 0) { reason = "map failed"; return false; }
            try
            {
                stride = (int)mapped.RowPitch; frameBytes = stride * want.Height;
                if (frame == null || frame.Length < frameBytes) frame = new byte[frameBytes];
                Marshal.Copy(mapped.Data, frame, 0, frameBytes);
                rgba = desc.Format == 28; frameRect = want; frameAt = shownAt;
                return true;
            }
            finally { context.Unmap(staging, 0); }
        }
        static void Let() { if (shown != null) Marshal.ReleaseComObject(shown); shown = null; if (held) dup?.ReleaseFrame(); held = false; }
        /// <summary>Nothing of it stays while there is no game to look at.</summary>
        public static void Rest() { lock (Gate) { if (device == null && frame == null) return; Reset(); frame = null; retryAt = DateTime.MinValue; } GC.Collect(); }

        /// <summary>Staging textures are kept per size: creating one per call was part of the jerk.</summary>
        static ID3D11Texture2D? Stage(int w, int h, int format)
        {
            var key = ((long)w << 42) | ((long)h << 21) | (uint)format;
            if (Staging.TryGetValue(key, out var kept)) return kept;
            var desc = new Texture2DDesc { Width = w, Height = h, MipLevels = 1, ArraySize = 1, Format = format, SampleCount = 1, SampleQuality = 0, Usage = 3, BindFlags = 0, CPUAccessFlags = 0x20000, MiscFlags = 0 };
            if (device!.CreateTexture2D(ref desc, IntPtr.Zero, out var made) != 0 || made == null) return null;
            if (Staging.Count >= 6) { foreach (var old in Staging.Values) Marshal.ReleaseComObject(old); Staging.Clear(); }
            Staging[key] = made; return made;
        }

        /// <summary>One cut of the copied rectangle, box-averaged (sampled, at most 4x4 per dot) to the size the page reads, BGRA base64.</summary>
        static string? Cut(Rectangle r, int w, int tall)
        {
            if (frame == null || w <= 0 || tall <= 0 || !frameRect.Contains(r)) return null;
            var x0 = r.Left - frameRect.Left; var y0 = r.Top - frameRect.Top;
            var data = new byte[w * tall * 4];
            for (var y = 0; y < tall; y++)
            {
                var sy0 = y0 + y * r.Height / tall; var sy1 = Math.Max(sy0 + 1, y0 + (y + 1) * r.Height / tall); var stepY = Math.Max(1, (sy1 - sy0) / 4);
                for (var x = 0; x < w; x++)
                {
                    var sx0 = x0 + x * r.Width / w; var sx1 = Math.Max(sx0 + 1, x0 + (x + 1) * r.Width / w); var stepX = Math.Max(1, (sx1 - sx0) / 4);
                    long b = 0, g = 0, red = 0; var n = 0;
                    for (var sy = sy0; sy < sy1; sy += stepY) for (var sx = sx0; sx < sx1; sx += stepX) { var at = sy * stride + sx * 4; if (at + 3 >= frameBytes) continue; b += frame[at + (rgba ? 2 : 0)]; g += frame[at + 1]; red += frame[at + (rgba ? 0 : 2)]; n++; }
                    if (n == 0) continue;
                    var o = (y * w + x) * 4; data[o] = (byte)(b / n); data[o + 1] = (byte)(g / n); data[o + 2] = (byte)(red / n); data[o + 3] = 255;
                }
            }
            return Convert.ToBase64String(data);
        }

        static void Reset()
        {
            Let(); foreach (var old in Staging.Values) Marshal.ReleaseComObject(old); Staging.Clear();
            if (dup != null) Marshal.ReleaseComObject(dup);
            if (context != null) Marshal.ReleaseComObject(context);
            if (device != null) Marshal.ReleaseComObject(device);
            dup = null; context = null; device = null; drawn = false; frameRect = Rectangle.Empty; monitor = Rectangle.Empty;
        }

        [DllImport("d3d11.dll")] static extern int D3D11CreateDevice(IDXGIAdapter adapter, int driverType, IntPtr software, uint flags, int[]? featureLevels, uint featureLevelsCount, uint sdkVersion, out ID3D11Device? device, out int featureLevel, out ID3D11DeviceContext? context);
        [DllImport("dxgi.dll")] static extern int CreateDXGIFactory1([MarshalAs(UnmanagedType.LPStruct)] Guid riid, [MarshalAs(UnmanagedType.IUnknown)] out object factory);

        [StructLayout(LayoutKind.Sequential)] struct Rect { public int Left, Top, Right, Bottom; }
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct OutputDesc { [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string DeviceName; public Rect DesktopCoordinates; public int AttachedToDesktop; public int Rotation; public IntPtr Monitor; }
        [StructLayout(LayoutKind.Sequential)] struct Texture2DDesc { public int Width, Height, MipLevels, ArraySize, Format, SampleCount, SampleQuality, Usage, BindFlags, CPUAccessFlags, MiscFlags; }
        [StructLayout(LayoutKind.Sequential)] struct Box { public int Left, Top, Front, Right, Bottom, Back; }
        [StructLayout(LayoutKind.Sequential)] struct Mapped { public IntPtr Data; public uint RowPitch, DepthPitch; }
        [StructLayout(LayoutKind.Sequential)] struct FrameInfo { public long LastPresentTime, LastMouseUpdateTime; public uint AccumulatedFrames, RectsCoalesced, ProtectedContentMaskedOut; public int PointerPositionX, PointerPositionY; public int PointerVisible; public uint TotalMetadataBufferSize, PointerShapeBufferSize; }

        [ComImport, Guid("770aae78-f26f-4dba-a829-253c83d1b387"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IDXGIFactory1
        {
            void SetPrivateData(); void SetPrivateDataInterface(); void GetPrivateData(); void GetParent();
            [PreserveSig] int EnumAdapters(int adapter, out IDXGIAdapter output);
            void MakeWindowAssociation(); void GetWindowAssociation(); void CreateSwapChain(); void CreateSoftwareAdapter();
            void EnumAdapters1(); void IsCurrent();
        }
        [ComImport, Guid("2411e7e1-12ac-4ccf-bd14-9798e8534dc0"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IDXGIAdapter
        {
            void SetPrivateData(); void SetPrivateDataInterface(); void GetPrivateData(); void GetParent();
            [PreserveSig] int EnumOutputs(int output, out IDXGIOutput result);
            void GetDesc(); void CheckInterfaceSupport();
        }
        [ComImport, Guid("ae02eedb-c735-4690-8d52-5a8dc20213aa"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IDXGIOutput
        {
            void SetPrivateData(); void SetPrivateDataInterface(); void GetPrivateData(); void GetParent();
            [PreserveSig] int GetDesc(out OutputDesc desc);
            void GetDisplayModeList(); void FindClosestMatchingMode(); void WaitForVBlank(); void TakeOwnership(); void ReleaseOwnership();
            void GetGammaControlCapabilities(); void SetGammaControl(); void GetGammaControl(); void SetDisplaySurface(); void GetDisplaySurfaceData(); void GetFrameStatistics();
        }
        [ComImport, Guid("00cddea8-939b-4b83-a340-a685226666cc"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IDXGIOutput1
        {
            void SetPrivateData(); void SetPrivateDataInterface(); void GetPrivateData(); void GetParent();
            [PreserveSig] int GetDesc(out OutputDesc desc);
            void GetDisplayModeList(); void FindClosestMatchingMode(); void WaitForVBlank(); void TakeOwnership(); void ReleaseOwnership();
            void GetGammaControlCapabilities(); void SetGammaControl(); void GetGammaControl(); void SetDisplaySurface(); void GetDisplaySurfaceData(); void GetFrameStatistics();
            void GetDisplayModeList1(); void FindClosestMatchingMode1(); void GetDisplaySurfaceData1();
            [PreserveSig] int DuplicateOutput([MarshalAs(UnmanagedType.IUnknown)] object device, out IDXGIOutputDuplication duplication);
        }
        [ComImport, Guid("191cfac3-a341-470d-b26e-a864f428319c"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IDXGIOutputDuplication
        {
            void SetPrivateData(); void SetPrivateDataInterface(); void GetPrivateData(); void GetParent();
            void GetDesc();
            [PreserveSig] int AcquireNextFrame(uint timeoutMs, out FrameInfo info, [MarshalAs(UnmanagedType.IUnknown)] out object? resource);
            void GetFrameDirtyRects(); void GetFrameMoveRects(); void GetFramePointerShape(); void MapDesktopSurface(); void UnMapDesktopSurface();
            [PreserveSig] int ReleaseFrame();
        }
        [ComImport, Guid("db6f6ddb-ac77-4e88-8253-819df9bbf140"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface ID3D11Device
        {
            void CreateBuffer(); void CreateTexture1D();
            [PreserveSig] int CreateTexture2D(ref Texture2DDesc desc, IntPtr initialData, out ID3D11Texture2D? texture);
        }
        [ComImport, Guid("6f15aaf2-d208-4e89-9ab4-489535d34f9c"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface ID3D11Texture2D
        {
            void GetDevice(); void GetPrivateData(); void SetPrivateData(); void SetPrivateDataInterface();
            void GetType(); void SetEvictionPriority(); void GetEvictionPriority();
            [PreserveSig] void GetDesc(out Texture2DDesc desc);
        }
        [ComImport, Guid("c0bfa96c-e089-44fb-8eaf-26f8796190da"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface ID3D11DeviceContext
        {
            void GetDevice(); void GetPrivateData(); void SetPrivateData(); void SetPrivateDataInterface();
            void VSSetConstantBuffers(); void PSSetShaderResources(); void PSSetShader(); void PSSetSamplers(); void VSSetShader();
            void DrawIndexed(); void Draw();
            [PreserveSig] int Map(ID3D11Texture2D resource, uint subresource, int mapType, uint flags, out Mapped mapped);
            [PreserveSig] void Unmap(ID3D11Texture2D resource, uint subresource);
            void PSSetConstantBuffers(); void IASetInputLayout(); void IASetVertexBuffers(); void IASetIndexBuffer();
            void DrawIndexedInstanced(); void DrawInstanced(); void GSSetConstantBuffers(); void GSSetShader(); void IASetPrimitiveTopology();
            void VSSetShaderResources(); void VSSetSamplers(); void Begin(); void End(); void GetData(); void SetPredication();
            void GSSetShaderResources(); void GSSetSamplers(); void OMSetRenderTargets(); void OMSetRenderTargetsAndUnorderedAccessViews();
            void OMSetBlendState(); void OMSetDepthStencilState(); void SOSetTargets(); void DrawAuto();
            void DrawIndexedInstancedIndirect(); void DrawInstancedIndirect(); void Dispatch(); void DispatchIndirect(); void RSSetState(); void RSSetViewports(); void RSSetScissorRects();
            [PreserveSig] void CopySubresourceRegion(ID3D11Texture2D dst, uint dstSub, uint dstX, uint dstY, uint dstZ, ID3D11Texture2D src, uint srcSub, ref Box box);
        }
    }
}
