/** Browser-only: removes a plain background from a clothing photo and returns a cropped transparent PNG. */
export async function cutoutPng(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, W, H);
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  // Background colour = average of the border pixels.
  let r = 0, g = 0, b = 0, n = 0;
  const edge = (x: number, y: number) => { const i = (y * W + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; };
  for (let x = 0; x < W; x++) { edge(x, 0); edge(x, H - 1); }
  for (let y = 0; y < H; y++) { edge(0, y); edge(W - 1, y); }
  r /= n; g /= n; b /= n;
  const dist = (p: number) => Math.hypot(d[p * 4] - r, d[p * 4 + 1] - g, d[p * 4 + 2] - b);
  const TOL = 48, SOFT = 80;
  const bg = new Uint8Array(W * H), stack: number[] = [];
  const seed = (p: number) => { if (!bg[p] && dist(p) < TOL) { bg[p] = 1; stack.push(p); } };
  for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
  while (stack.length) {
    const p = stack.pop()!, x = p % W;
    if (x > 0) seed(p - 1); if (x < W - 1) seed(p + 1);
    if (p >= W) seed(p - W); if (p < W * (H - 1)) seed(p + W);
  }
  let removed = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let p = 0; p < W * H; p++) {
    const x = p % W, y = (p / W) | 0;
    if (bg[p]) { d[p * 4 + 3] = 0; removed++; continue; }
    const near = (x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (p >= W && bg[p - W]) || (p < W * (H - 1) && bg[p + W]);
    if (near) { const t = dist(p); if (t < SOFT) d[p * 4 + 3] = Math.round(255 * Math.max(0.15, (t - TOL) / (SOFT - TOL))); }
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const ok = removed > W * H * 0.05 && removed < W * H * 0.97;
  const out = document.createElement("canvas");
  if (ok) {
    ctx.putImageData(img, 0, 0);
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext("2d")!.drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  } else { out.width = W; out.height = H; out.getContext("2d")!.drawImage(bmp, 0, 0, W, H); }
  return new Promise((res, rej) => out.toBlob((bl) => (bl ? res(bl) : rej(new Error("png"))), "image/png"));
}
