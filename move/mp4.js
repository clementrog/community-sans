// A film made one frame after another, and not live: it holds every frame, even when the browser is slow or shows another tab.

const FPS = 60;
const TICKS = 1000; // of one frame, in the file's own time

const bytes = (...parts) => {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  parts.reduce((at, part) => (all.set(part, at), at + part.length), 0);
  return all;
};
const ascii = (word) => Uint8Array.from(word, (c) => c.charCodeAt(0));
const u16 = (...list) => bytes(...list.map((n) => [n >> 8, n & 255]));
const u32 = (...list) => bytes(...list.map((n) => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]));
/** An MP4 is made of boxes: a size, a name of four letters, then what it holds, often other boxes. */
const box = (name, ...parts) => bytes(u32(8 + parts.reduce((sum, part) => sum + part.length, 0)), ascii(name), ...parts);

/** The file: what the film is, then its frames, `chunks`, as { data, key }. `avcC` is what a player needs to read them. */
export function file(chunks, avcC, size) {
  const length = chunks.length * TICKS;
  const same = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000); // neither turned nor stretched
  const head = (start) => {
    const picture = box("avc1", u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(size, size), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), box("avcC", avcC));
    const keys = chunks.flatMap(({ key }, i) => (key ? [i + 1] : []));
    const table = box("stbl",
      box("stsd", u32(0, 1), picture),
      box("stts", u32(0, 1, chunks.length, TICKS)),
      box("stss", u32(0, keys.length, ...keys)),
      box("stsc", u32(0, 1, 1, chunks.length, 1)),
      box("stsz", u32(0, 0, chunks.length, ...chunks.map(({ data }) => data.length))),
      box("stco", u32(0, 1, start)));
    const media = box("mdia",
      box("mdhd", u32(0, 0, 0, FPS * TICKS, length), u16(0x55c4, 0)), // no language
      box("hdlr", u32(0, 0), ascii("vide"), u32(0, 0, 0), [0]),
      box("minf", box("vmhd", u32(1, 0, 0)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))), table));
    const track = box("trak", box("tkhd", u32(3, 0, 0, 1, 0, length, 0, 0, 0, 0), same, u32(size << 16, size << 16)), media);
    return bytes(
      box("ftyp", ascii("isom"), u32(512), ascii("isomiso2avc1mp41")),
      box("moov", box("mvhd", u32(0, 0, 0, FPS * TICKS, length, 0x10000), u16(0x100, 0), u32(0, 0), same, u32(0, 0, 0, 0, 0, 0, 2)), track));
  };
  return bytes(head(head(0).length + 8), box("mdat", ...chunks.map(({ data }) => data)));
}

/** Films a square canvas: `shoot(i)` draws frame i on it, `count` times. Throws where the browser can't make an MP4 this way. */
export async function mp4(canvas, count, shoot) {
  const chunks = [];
  let avcC;
  let broken;
  const encoder = new VideoEncoder({
    output(chunk, about) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      if (about?.decoderConfig?.description) avcC = new Uint8Array(about.decoderConfig.description);
      // The file has them play in the order they come out. Safari's times are a hair off, so it's the nearest frame that counts.
      if (Math.round((chunk.timestamp * FPS) / 1_000_000) !== chunks.length) broken ??= new Error("The frames came out in another order.");
      chunks.push({ data, key: chunk.type === "key" });
    },
    error: (error) => (broken ??= error),
  });
  try {
    encoder.configure({ codec: "avc1.64002a", width: canvas.width, height: canvas.height, bitrate: 12_000_000, framerate: FPS, avc: { format: "avc" } });
    for (let i = 0; i < count; i++) {
      shoot(i);
      const frame = new VideoFrame(canvas, { timestamp: time(i), duration: time(1) });
      encoder.encode(frame, { keyFrame: i % FPS === 0 });
      frame.close();
      if (i % 30 === 29) await encoder.flush(); // half a second at a time, so that they don't pile up in memory
    }
    await encoder.flush();
    if (broken || !avcC || chunks.length !== count) throw broken ?? new Error("Some frames are missing.");
    return new Blob([file(chunks, avcC, canvas.width)], { type: "video/mp4" });
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
}
const time = (i) => Math.round((i * 1_000_000) / FPS);
