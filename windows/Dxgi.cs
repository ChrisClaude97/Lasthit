using System;
using System.Drawing;
using System.Runtime.InteropServices;

namespace LastHit
{
    /// <summary>
    /// Screen copy through DXGI Desktop Duplication instead of GDI BitBlt. BitBlt from the screen DC holds the
    /// compositor for about 33 ms per copy (measured Dec 29 2026), which the player feels as an instant FPS drop
    /// that recovers, again and again. Desktop Duplication hands over the frame the compositor already made and
    /// never stalls the game. Only the rectangle Eye asks for (inside the game window) is ever read out; the
    /// duplicated monitor frame itself stays in GPU/staging memory and nothing outside the asked rectangle is
    /// returned. Any failure returns null and Eye falls back to the old BitBlt path.
    /// </summary>
    static class Dxgi
    {
        const int WaitTimeout = unchecked((int)0x887A0027), AccessLost = unchecked((int)0x887A0026);
        static readonly object Gate = new object();
        static ID3D11Device? device; static ID3D11DeviceContext? context; static IDXGIOutputDuplication? dup;
        static Rectangle monitor; static byte[]? frame; static int stride; static DateTime frameAt;

        /// <summary>`all` copied once from the duplicated frame, then each cut scaled to the size the page reads. Null: duplication unavailable, use BitBlt.</summary>
        public static string?[]? Copy(Rectangle all, (Rectangle r, int w, int tall)[] cuts)
        {
            lock (Gate)
            {
                try
                {
                    if (!Ensure(all) || frame == null) return null;
                    // A frame older than half a second is not what is on screen now: say so and let BitBlt answer.
                    if ((DateTime.UtcNow - frameAt).TotalMilliseconds > 500 && !Grab()) return null;
                    var got = new string?[cuts.Length];
                    for (var i = 0; i < cuts.Length; i++) got[i] = Cut(cuts[i].r, cuts[i].w, cuts[i].tall);
                    return got;
                }
                catch { Reset(); return null; }
            }
        }

        static bool Ensure(Rectangle all)
        {
            var centre = new Point(all.Left + all.Width / 2, all.Top + all.Height / 2);
            if (dup != null && monitor.Contains(centre)) return Grab();
            Reset();
            if (D3D11CreateDevice(IntPtr.Zero, 1, IntPtr.Zero, 0x20, null, 0, 7, out device, out _, out context) != 0 || device == null || context == null) return false;
            if (CreateDXGIFactory1(typeof(IDXGIFactory1).GUID, out var factoryObj) != 0 || !(factoryObj is IDXGIFactory1 factory)) return false;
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
                                if (!bounds.Contains(centre) || desc.Rotation != 1) continue; // rotated monitors: BitBlt path
                                if (!(output is IDXGIOutput1 output1)) continue;
                                if (output1.DuplicateOutput(device, out dup) != 0 || dup == null) continue;
                                monitor = bounds; frame = null;
                                return Grab();
                            }
                            finally { Marshal.ReleaseComObject(output); }
                        }
                    }
                    finally { Marshal.ReleaseComObject(adapter); }
                }
                return false;
            }
            finally { Marshal.ReleaseComObject(factory); }
        }

        /// <summary>Take the newest duplicated frame into CPU memory. A timeout keeps the last frame: the screen simply did not change.</summary>
        static bool Grab()
        {
            if (dup == null || device == null || context == null) return false;
            for (var tries = 0; tries < 3; tries++)
            {
                var hr = dup.AcquireNextFrame(50, out _, out var resource);
                if (hr == WaitTimeout) return frame != null;
                if (hr == AccessLost) { Reset(); return false; }
                if (hr != 0 || resource == null) return frame != null;
                try
                {
                    if (!(resource is ID3D11Texture2D texture)) return frame != null;
                    texture.GetDesc(out var desc);
                    if (desc.Format != 87 && desc.Format != 28) return frame != null; // BGRA or RGBA only
                    var stagingDesc = new Texture2DDesc { Width = desc.Width, Height = desc.Height, MipLevels = 1, ArraySize = 1, Format = desc.Format, SampleCount = 1, SampleQuality = 0, Usage = 3, BindFlags = 0, CPUAccessFlags = 0x20000, MiscFlags = 0 };
                    if (device.CreateTexture2D(ref stagingDesc, IntPtr.Zero, out var staging) != 0 || staging == null) return frame != null;
                    try
                    {
                        context.CopyResource(staging, texture);
                        if (context.Map(staging, 0, 1, 0, out var mapped) != 0) return frame != null;
                        try
                        {
                            stride = (int)mapped.RowPitch;
                            var bytes = new byte[stride * desc.Height];
                            Marshal.Copy(mapped.Data, bytes, 0, bytes.Length);
                            if (desc.Format == 28) for (var i = 0; i + 3 < bytes.Length; i += 4) { var r = bytes[i]; bytes[i] = bytes[i + 2]; bytes[i + 2] = r; } // RGBA -> BGRA, what the page reads
                            frame = bytes; frameAt = DateTime.UtcNow;
                            return true;
                        }
                        finally { context.Unmap(staging, 0); }
                    }
                    finally { Marshal.ReleaseComObject(staging); }
                }
                finally { Marshal.ReleaseComObject(resource); dup.ReleaseFrame(); }
            }
            return frame != null;
        }

        /// <summary>One cut of the frame, box-averaged down to the size the page reads, BGRA base64. Nothing outside the cut is read.</summary>
        static string? Cut(Rectangle r, int w, int tall)
        {
            if (frame == null || w <= 0 || tall <= 0) return null;
            var x0 = r.Left - monitor.Left; var y0 = r.Top - monitor.Top;
            if (x0 < 0 || y0 < 0 || x0 + r.Width > monitor.Width || y0 + r.Height > monitor.Height) return null;
            var data = new byte[w * tall * 4];
            for (var y = 0; y < tall; y++)
            {
                var sy0 = y0 + y * r.Height / tall; var sy1 = Math.Max(sy0 + 1, y0 + (y + 1) * r.Height / tall);
                for (var x = 0; x < w; x++)
                {
                    var sx0 = x0 + x * r.Width / w; var sx1 = Math.Max(sx0 + 1, x0 + (x + 1) * r.Width / w);
                    long b = 0, g = 0, red = 0; var n = 0;
                    for (var sy = sy0; sy < sy1; sy++) for (var sx = sx0; sx < sx1; sx++) { var at = sy * stride + sx * 4; if (at + 3 >= frame.Length) continue; b += frame[at]; g += frame[at + 1]; red += frame[at + 2]; n++; }
                    if (n == 0) continue;
                    var o = (y * w + x) * 4; data[o] = (byte)(b / n); data[o + 1] = (byte)(g / n); data[o + 2] = (byte)(red / n); data[o + 3] = 255;
                }
            }
            return Convert.ToBase64String(data);
        }

        static void Reset()
        {
            if (dup != null) Marshal.ReleaseComObject(dup);
            if (context != null) Marshal.ReleaseComObject(context);
            if (device != null) Marshal.ReleaseComObject(device);
            dup = null; context = null; device = null; frame = null; monitor = Rectangle.Empty;
        }

        [DllImport("d3d11.dll")] static extern int D3D11CreateDevice(IntPtr adapter, int driverType, IntPtr software, uint flags, int[]? featureLevels, uint featureLevelsCount, uint sdkVersion, out ID3D11Device? device, out int featureLevel, out ID3D11DeviceContext? context);
        [DllImport("dxgi.dll")] static extern int CreateDXGIFactory1([MarshalAs(UnmanagedType.LPStruct)] Guid riid, [MarshalAs(UnmanagedType.IUnknown)] out object factory);

        [StructLayout(LayoutKind.Sequential)] struct Rect { public int Left, Top, Right, Bottom; }
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct OutputDesc { [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string DeviceName; public Rect DesktopCoordinates; public int AttachedToDesktop; public int Rotation; public IntPtr Monitor; }
        [StructLayout(LayoutKind.Sequential)] struct Texture2DDesc { public int Width, Height, MipLevels, ArraySize, Format, SampleCount, SampleQuality, Usage, BindFlags, CPUAccessFlags, MiscFlags; }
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
        [ComImport, Guid("5891f7a0-3409-4b2e-88e5-46e3d97ee1da"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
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
            void GetDesc(out Texture2DDesc desc);
        }
        [ComImport, Guid("c0bfa96c-e089-44fb-8eaf-26f8796190da"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface ID3D11DeviceContext
        {
            void GetDevice(); void GetPrivateData(); void SetPrivateData(); void SetPrivateDataInterface();
            void VSSetConstantBuffers(); void PSSetShaderResources(); void PSSetShader(); void PSSetSamplers(); void VSSetShader();
            void DrawIndexed(); void Draw();
            [PreserveSig] int Map([MarshalAs(UnmanagedType.IUnknown)] object resource, uint subresource, int mapType, uint flags, out Mapped mapped);
            void Unmap([MarshalAs(UnmanagedType.IUnknown)] object resource, uint subresource);
            void PSSetConstantBuffers(); void IASetInputLayout(); void IASetVertexBuffers(); void IASetIndexBuffer();
            void DrawIndexedInstanced(); void DrawInstanced(); void GSSetConstantBuffers(); void GSSetShader(); void IASetPrimitiveTopology();
            void VSSetShaderResources(); void VSSetSamplers(); void Begin(); void End(); void GetData(); void SetPredication();
            void GSSetShaderResources(); void GSSetSamplers(); void OMSetRenderTargets(); void OMSetRenderTargetsAndUnorderedAccessViews();
            void OMSetBlendState(); void OMSetDepthStencilState(); void SOSetTargets(); void DrawAuto();
            void DrawIndexedInstancedIndirect(); void DrawInstancedIndirect(); void RSSetState(); void RSSetViewports(); void RSSetScissorRects();
            void CopySubresourceRegion();
            void CopyResource([MarshalAs(UnmanagedType.IUnknown)] object dst, [MarshalAs(UnmanagedType.IUnknown)] object src);
        }
    }
}
