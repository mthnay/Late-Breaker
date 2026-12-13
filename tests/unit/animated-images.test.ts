import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { isAnimatedImage, pickFormat } from "@/lib/media-variants";

const frame = (r: number, g: number, b: number) => sharp({ create: { width: 60, height: 40, channels: 3, background: { r, g, b } } }).png().toBuffer();

describe("animated uploads", async () => {
  const frames = await Promise.all([frame(255, 0, 0), frame(0, 255, 0), frame(0, 0, 255)]);
  const gif = await sharp(frames, { join: { animated: true } }).gif({ delay: 200 }).toBuffer();
  const webp = await sharp(frames, { join: { animated: true } }).webp().toBuffer();

  it("tells moving images from still ones", async () => {
    expect(isAnimatedImage(gif)).toBe(true);
    expect(isAnimatedImage(webp)).toBe(true);
    expect(isAnimatedImage(await sharp(frames[0]).gif().toBuffer())).toBe(false);
    expect(isAnimatedImage(await sharp(frames[0]).webp().toBuffer())).toBe(false);
    expect(isAnimatedImage(frames[0])).toBe(false);
    expect(isAnimatedImage(await sharp(frames[0]).jpeg().toBuffer())).toBe(false);
  });

  it("keeps every frame when making a smaller copy", async () => {
    const copy = await sharp(gif, { animated: true }).resize({ width: 30 }).webp().toBuffer();
    expect((await sharp(copy, { animated: true }).metadata()).pages).toBe(3);
  });

  it("serves GIFs as GIF to browsers without WebP", () => {
    expect(pickFormat("image/avif,image/webp", "image/gif")).toBe("avif");
    expect(pickFormat("image/png", "image/gif")).toBe("gif");
    expect(pickFormat(null, "image/jpeg")).toBe("jpeg");
  });
});
