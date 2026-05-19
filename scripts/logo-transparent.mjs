import sharp from "sharp";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const logoPath = path.join(root, "src", "assets", "logo.png");
const faviconPath = path.join(root, "public", "favicon.png");

function isBackground(r, g, b, a) {
  if (a < 10) return true;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  // Koyu lacivert arka plan (#0A1628 benzeri)
  const blueDominant = b >= r && b >= g - 8;
  if (lum < 70 && blueDominant) return true;
  if (lum < 22) return true;
  return false;
}

async function makeTransparent(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  for (let i = 0; i < data.length; i += channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (isBackground(r, g, b, a)) data[i + 3] = 0;
  }

  const tmp = `${file}.tmp.png`;
  await sharp(data, { raw: { width, height, channels } }).png().toFile(tmp);
  fs.renameSync(tmp, file);
  console.log("OK:", file);
}

await makeTransparent(logoPath);
await makeTransparent(faviconPath);
