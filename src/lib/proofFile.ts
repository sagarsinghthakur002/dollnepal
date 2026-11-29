/** Client-side checks for the payment screenshot, shared by every place that uploads one. */
export const PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const PROOF_ACCEPT = ".jpg,.jpeg,.png,image/jpeg,image/png";

export type ProofCheck = { ok: true; contentType: "image/jpeg" | "image/png" } | { ok: false; error: string };

/**
 * Checks the extension, size AND the real file signature, so a renamed PDF/HEIC/video can't slip through
 * with a .jpg name. Returns the real content type (phones sometimes report an empty `file.type`).
 */
export async function checkProofFile(file: File): Promise<ProofCheck> {
  if (!/\.(jpe?g|png)$/i.test(file.name) && !["image/jpeg", "image/png"].includes(file.type)) {
    return { ok: false, error: "Please choose a .jpg, .jpeg or .png screenshot." };
  }
  if (file.size === 0) return { ok: false, error: "That file is empty. Please choose your screenshot again." };
  if (file.size > PROOF_MAX_BYTES) {
    return { ok: false, error: `That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 5 MB.` };
  }
  try {
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const isPng = head.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => head[i] === b);
    const isJpeg = head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (isPng) return { ok: true, contentType: "image/png" };
    if (isJpeg) return { ok: true, contentType: "image/jpeg" };
  } catch {
    // Couldn't read the file at all.
    return { ok: false, error: "We couldn't read that file. Please choose your screenshot again." };
  }
  return { ok: false, error: "That doesn't look like a JPG or PNG image. Please take a screenshot and try again." };
}
