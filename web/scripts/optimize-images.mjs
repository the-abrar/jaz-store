import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import sharp from 'sharp';

const ROOT = join(process.cwd(), 'public', 'images');
const OUT = join(process.cwd(), 'public', 'images-opt');

const QUALITY_CARD = 82;
const QUALITY_GALLERY = 85;

async function walk(dir, out) {
  const entries = await readdir(dir, { withFileTypes: true });
  let files = 0;
  let saved = 0;
  for (const e of entries) {
    const full = join(dir, e.name);
    const dest = join(out, e.name);
    if (e.isDirectory()) {
      await mkdir(dest, { recursive: true });
      const r = await walk(full, dest);
      files += r.files;
      saved += r.saved;
    } else if (e.isFile() && extname(e.name).toLowerCase() === '.png') {
      const st = await stat(full);
      const base = relative(ROOT, full).replace(/\.png$/i, '');
      await mkdir(join(OUT, 'card', relative(ROOT, dir)), { recursive: true });
      await mkdir(join(OUT, 'gallery', relative(ROOT, dir)), { recursive: true });
      const cardOut = join(OUT, 'card', base + '.webp');
      const galleryOut = join(OUT, 'gallery', base + '.webp');
      try {
        await sharp(full)
          .resize(480, null, { withoutEnlargement: true, fit: 'inside' })
          .webp({ quality: QUALITY_CARD })
          .toFile(cardOut);
        await sharp(full)
          .resize(1200, null, { withoutEnlargement: true, fit: 'inside' })
          .webp({ quality: QUALITY_GALLERY })
          .toFile(galleryOut);
        const cardSt = await stat(cardOut);
        const gallerySt = await stat(galleryOut);
        saved += st.size - (cardSt.size + gallerySt.size);
        files += 1;
        if (files % 25 === 0) console.log(`  optimized ${files} images...`);
      } catch (err) {
        console.log(`  SKIP ${base}: ${err.message}`);
      }
    }
  }
  return { files, saved };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const { files, saved } = await walk(ROOT, OUT);
  console.log(
    `Optimized ${files} PNG images into ${join(OUT, 'card')} and ${join(OUT, 'gallery')}`,
  );
  console.log(`Approx WebP storage saved vs originals: ${(saved / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
