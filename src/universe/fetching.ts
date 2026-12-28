/** A download that cannot hang: it gives up when nothing has arrived for a while, tries once more, then lets the caller choose something lighter. */
export async function patiently(url: string, attempts = 2, silence = 12000): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const stop = new AbortController(); let timer = setTimeout(() => stop.abort(), silence); const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), silence); };
    try {
      const response = await fetch(url, { signal: stop.signal }); if (!response.ok || !response.body) throw new Error(`${response.status} ${url}`);
      const reader = response.body.getReader(), parts: Uint8Array<ArrayBuffer>[] = []; for (;;) { alive(); const { done, value } = await reader.read(); if (done) break; parts.push(value as Uint8Array<ArrayBuffer>); }
      return new Response(new Blob(parts, { type: response.headers.get('content-type') ?? '' }));
    } catch (error) { if (attempt >= attempts) throw error; await new Promise(done => setTimeout(done, 700)); } finally { clearTimeout(timer); }
  }
}
/** Decoded away from the page's own thread, so a large picture never freezes a scroll. */
export const picture = async (url: string, options: ImageBitmapOptions = {}) => createImageBitmap(await (await patiently(url)).blob(), { colorSpaceConversion: 'none', ...options });
