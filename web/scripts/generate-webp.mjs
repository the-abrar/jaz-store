import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const IMAGES_DIR = path.join(process.cwd(), 'public', 'images');
const MAX_WIDTH = 1200;

async function convertPngToWebp(filePath) {
  const webpPath = filePath.replace(/\.png$/i, '.webp');
  if (fs.existsSync(webpPath)) return;
  await sharp(filePath)
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80, effort: 4 })
    .toFile(webpPath);
  console.log('WebP: ' + path.relative(process.cwd(), webpPath));
}

function walk(dir) {
  let results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walk(full));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.png')) {
      results.push(full);
    }
  }
  return results;
}

async function main() {
  if (!fs.existsSync(IMAGES_DIR)) {
    console.log('No images directory at ' + IMAGES_DIR);
    return;
  }
  const files = walk(IMAGES_DIR);
  console.log('Found ' + files.length + ' PNG image(s) in public/images');
  let converted = 0;
  for (const file of files) {
    try {
      await convertPngToWebp(file);
      converted++;
    } catch (err) {
      console.error('Failed to convert ' + file + ':', err);
    }
  }
  console.log(
    'Converted ' +
      converted +
      '/' +
      files.length +
      ' PNG(s) to WebP (max width ' +
      MAX_WIDTH +
      'px). Originals kept.',
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
