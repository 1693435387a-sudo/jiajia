import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const config = JSON.parse(readFileSync(new URL("../app-config.json", import.meta.url), "utf8"));
const output = new URL("../WebToIPA/Resources/Assets.xcassets/AppIcon.appiconset/AppIcon.png", import.meta.url);

if (existsSync(output) && !process.argv.includes("--force")) {
  console.log("检测到正式 AppIcon.png，保留现有图标");
  process.exit(0);
}

const hex = typeof config.iconBackground === "string" ? config.iconBackground.trim() : "#2563EB";
const match = /^#([0-9a-fA-F]{6})$/.exec(hex);
if (!match) {
  throw new Error("iconBackground 必须是 #2563EB 这类 6 位十六进制颜色");
}

const rgb = [0, 2, 4].map((offset) => Number.parseInt(match[1].slice(offset, offset + 2), 16));
const size = 1024;
const stride = 1 + size * 3;
const raw = Buffer.alloc(stride * size);

for (let y = 0; y < size; y += 1) {
  const row = y * stride;
  raw[row] = 0;
  for (let x = 0; x < size; x += 1) {
    const offset = row + 1 + x * 3;
    const gradient = 0.78 + 0.22 * ((x + y) / (2 * (size - 1)));
    const inMark = x > 230 && x < 794 && y > 230 && y < 794 &&
      (Math.abs(x - 512) < 82 || Math.abs(y - 512) < 82);
    for (let channel = 0; channel < 3; channel += 1) {
      raw[offset + channel] = inMark
        ? 245
        : Math.max(0, Math.min(255, Math.round(rgb[channel] * gradient)));
    }
  }
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, checksum]);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(size, 0);
header.writeUInt32BE(size, 4);
header[8] = 8;
header[9] = 2;
header[10] = 0;
header[11] = 0;
header[12] = 0;

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", header),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0))
]);

mkdirSync(new URL(".", output), { recursive: true });
writeFileSync(output, png);
console.log(`已生成 1024×1024 无透明通道占位图标：${output.pathname}`);
