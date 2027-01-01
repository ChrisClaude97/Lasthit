/**
 * The screen copy of LastHit for Windows talks to Windows by number and by order, and a mistake there is not seen when it is built: the copy of 1.4.2 never
 * worked, and with its number put right it would have called another function in the middle of a match. So every interface is compared with the official headers.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const code = readFileSync(`${import.meta.dirname}/../windows/Dxgi.cs`, 'utf8');
const OBJECT = 'SetPrivateData SetPrivateDataInterface GetPrivateData GetParent', CHILD = 'GetDevice GetPrivateData SetPrivateData SetPrivateDataInterface';
const OUTPUT = `${OBJECT} GetDesc GetDisplayModeList FindClosestMatchingMode WaitForVBlank TakeOwnership ReleaseOwnership GetGammaControlCapabilities SetGammaControl GetGammaControl SetDisplaySurface GetDisplaySurfaceData GetFrameStatistics`;
/** dxgi.h, dxgi1_2.h and d3d11.h: the number of each interface and its functions, in order. */
const OFFICIAL: Record<string, [string, string]> = {
  IDXGIFactory1: ['770aae78-f26f-4dba-a829-253c83d1b387', `${OBJECT} EnumAdapters MakeWindowAssociation GetWindowAssociation CreateSwapChain CreateSoftwareAdapter EnumAdapters1 IsCurrent`],
  IDXGIAdapter: ['2411e7e1-12ac-4ccf-bd14-9798e8534dc0', `${OBJECT} EnumOutputs GetDesc CheckInterfaceSupport`],
  IDXGIOutput: ['ae02eedb-c735-4690-8d52-5a8dc20213aa', OUTPUT],
  IDXGIOutput1: ['00cddea8-939b-4b83-a340-a685226666cc', `${OUTPUT} GetDisplayModeList1 FindClosestMatchingMode1 GetDisplaySurfaceData1 DuplicateOutput`],
  IDXGIOutputDuplication: ['191cfac3-a341-470d-b26e-a864f428319c', `${OBJECT} GetDesc AcquireNextFrame GetFrameDirtyRects GetFrameMoveRects GetFramePointerShape MapDesktopSurface UnMapDesktopSurface ReleaseFrame`],
  ID3D11Device: ['db6f6ddb-ac77-4e88-8253-819df9bbf140', 'CreateBuffer CreateTexture1D CreateTexture2D'],
  ID3D11Texture2D: ['6f15aaf2-d208-4e89-9ab4-489535d34f9c', `${CHILD} GetType SetEvictionPriority GetEvictionPriority GetDesc`],
  ID3D11DeviceContext: ['c0bfa96c-e089-44fb-8eaf-26f8796190da', `${CHILD} VSSetConstantBuffers PSSetShaderResources PSSetShader PSSetSamplers VSSetShader DrawIndexed Draw Map Unmap PSSetConstantBuffers IASetInputLayout IASetVertexBuffers IASetIndexBuffer DrawIndexedInstanced DrawInstanced GSSetConstantBuffers GSSetShader IASetPrimitiveTopology VSSetShaderResources VSSetSamplers Begin End GetData SetPredication GSSetShaderResources GSSetSamplers OMSetRenderTargets OMSetRenderTargetsAndUnorderedAccessViews OMSetBlendState OMSetDepthStencilState SOSetTargets DrawAuto DrawIndexedInstancedIndirect DrawInstancedIndirect Dispatch DispatchIndirect RSSetState RSSetViewports RSSetScissorRects CopySubresourceRegion`],
};
const ours = new Map([...code.matchAll(/Guid\("([^"]+)"\)[^\n]*\n\s*interface (\w+)\s*\{([\s\S]*?)\n {8}\}/g)].map((m) => [m[2], { id: m[1], body: m[3] }]));

test('each interface of the screen copy has its official number and its functions in the official order', () => {
  assert.deepEqual([...ours.keys()].sort(), Object.keys(OFFICIAL).sort());
  for (const [name, [id, list]] of Object.entries(OFFICIAL)) { const x = ours.get(name)!; assert.equal(x.id, id, name); assert.equal([...x.body.matchAll(/(?:void|int) (\w+)\(/g)].map((m) => m[1]).join(' '), list, name); }
});
test('what Windows answers with nothing is not read as an error, and Direct3D gets its own pointers', () => {
  for (const f of ['void GetDesc(out Texture2DDesc', 'void Unmap(ID3D11Texture2D', 'int Map(ID3D11Texture2D', 'void CopySubresourceRegion(ID3D11Texture2D']) assert.ok(code.includes(`[PreserveSig] ${f}`), f);
  assert.match(code, /D3D11CreateDevice\(IDXGIAdapter adapter/); assert.doesNotMatch(code, /GetIUnknownForObject/);
});
test('the picture is given back just before the next one, and nothing stays when the game is closed', () => {
  assert.match(code, /Let\(\); var hr = dup\.AcquireNextFrame/); assert.equal((code.match(/\?\.ReleaseFrame\(\)/g) ?? []).length, 1); assert.match(readFileSync(`${import.meta.dirname}/../windows/Program.cs`, 'utf8'), /if \(!game\) _ = Task\.Run\(Dxgi\.Rest\)/);
});
test('the overlay pictures travel small: raw dots took nine times longer in the page and 70 MB more of memory', () => {
  assert.match(readFileSync(`${import.meta.dirname}/../src/scan/eye.ts`, 'utf8'), /sheetPng = \(sheet: HTMLCanvasElement\) => sheet\.toDataURL\('image\/png'\)/); assert.doesNotMatch(readFileSync(`${import.meta.dirname}/../windows/Over.cs`, 'utf8'), /raw:/);
});
