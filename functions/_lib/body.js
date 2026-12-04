export class ResponseTooLarge extends Error {}

export async function readCapped(response, max) {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > max) {
    await discard(response);
    throw new ResponseTooLarge();
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let seen = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      seen += value.byteLength;
      if (seen > max) throw new ResponseTooLarge();
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      /* tělo už je zavřené */
    }
  }
  text += decoder.decode();
  if (text.length > max) throw new ResponseTooLarge();
  return text;
}

export async function discard(response) {
  try {
    await response?.body?.cancel();
  } catch {
    /* tělo už je zavřené */
  }
}
