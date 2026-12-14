/**
 * Read a request stream while enforcing a byte limit before buffering the full body.
 * @param {ReadableStream<Uint8Array> | null} body
 * @param {string | null} contentLength
 * @param {number} maxBytes
 * @returns {Promise<string>}
 */
export async function readLimitedText(body, contentLength, maxBytes) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
    throw new TypeError("Invalid body size limit");
  }

  if (contentLength !== null && contentLength !== undefined && contentLength !== "") {
    if (!/^\\d+$/.test(contentLength)) {
      throw new TypeError("Invalid Content-Length");
    }
    const declared = Number(contentLength);
    if (!Number.isSafeInteger(declared) || declared > maxBytes) {
      throw new RangeError("Request body exceeds the configured limit");
    }
  }

  if (body === null) return "";

  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) {
        throw new TypeError("Request body stream yielded a non-byte chunk");
      }
      total += value.byteLength;
      if (total > maxBytes) {
        throw new RangeError("Request body exceeds the configured limit");
      }
      chunks.push(value);
    }
  } catch (error) {
    // Cancellation is best-effort: a broken stream must not mask the original
    // size-limit/read error returned to the caller.
    try { await reader.cancel(error); } catch { /* preserve the original error */ }
    throw error;
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}
