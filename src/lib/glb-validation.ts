export const maxModelBytes = 5 * 1024 * 1024;

export function validateGlb(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 20 || bytes.byteLength > maxModelBytes) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(0, true) === 0x46546c67 && view.getUint32(4, true) === 2 && view.getUint32(8, true) === bytes.byteLength;
}
