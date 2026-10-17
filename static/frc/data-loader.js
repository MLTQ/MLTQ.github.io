/** Read same-origin saved fields, including losslessly gzipped frame assets. */
export async function readAsset(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Saved data could not be loaded (${response.status}).`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  // Some hosts apply Content-Encoding automatically; avoid decompressing twice.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.buffer;
  if (!globalThis.DecompressionStream) throw new Error('This browser cannot unpack the saved playback. Please use a current browser.');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
