const fs = require('fs');
const path = require('path');

const imagesRoot = path.join(__dirname, '..', 'web', 'public', 'images');
const outFile = path.join(__dirname, '..', 'api', 'prisma', 'products.seed.json');

const META = {
  'ACC-CAP-012': {
    name: 'Heritage Canvas Cap',
    category: 'Accessories',
    price: 3200,
    stock: 44,
    desc: 'Structured cotton canvas cap with an adjustable strap and embroidered logo.',
  },
  'ACC-MPD-016': {
    name: 'Extended Mouse Pad Desk Mat',
    category: 'Accessories',
    price: 2400,
    stock: 52,
    desc: 'Large desk mouse pad with stitched edges and non-slip rubber base.',
  },
  'ACC-MPD-019': {
    name: 'RGB Extended Mouse Pad',
    category: 'Accessories',
    price: 3400,
    stock: 38,
    desc: 'Extended mouse pad with RGB lighting strip and water-resistant surface.',
  },
  'ACC-SUN-006': {
    name: 'Horizon Sunglasses',
    category: 'Accessories',
    price: 7900,
    stock: 26,
    desc: 'Polarized sunglasses with UV400 protection and lightweight frame.',
  },
  'AWD-YTB-010': {
    name: 'YouTube Creator Award Replica',
    category: 'Decor',
    price: 4900,
    stock: 18,
    desc: 'Replica creator award plaque for your desk or shelf.',
  },
  'BAG-CAT-008': {
    name: 'Canvas Tote Bag',
    category: 'Bags',
    price: 2800,
    stock: 40,
    desc: 'Heavy cotton canvas tote bag with reinforced handles.',
  },
  'BOK-ATH-021': {
    name: "Athlete's Journal",
    category: 'Books',
    price: 2900,
    stock: 44,
    desc: 'Refillable journal for training, goals, and progress tracking.',
  },
  'BOK-COL-020': {
    name: 'Design Essentials Collection',
    category: 'Books',
    price: 2200,
    stock: 26,
    desc: 'Curated design theory and visual reference book collection.',
  },
  'CLO-JEAN-005': {
    name: 'Heritage Selvedge Jeans',
    category: 'Clothing',
    price: 11900,
    stock: 24,
    desc: 'Heavyweight selvedge denim jeans with classic straight fit.',
  },
  'DEC-CLD-018': {
    name: 'Cloud Ceramic Vase',
    category: 'Decor',
    price: 4900,
    stock: 36,
    desc: 'Hand-thrown stoneware vase with matte cloud glaze.',
  },
  'DEC-ROB-011': {
    name: 'Robot Figurine',
    category: 'Decor',
    price: 3900,
    stock: 22,
    desc: 'Painted robot desk figurine with articulated joints.',
  },
  'DEC-TRS-022': {
    name: 'Terrazzo Serving Tray',
    category: 'Decor',
    price: 5500,
    stock: 22,
    desc: 'Terrazzo-patterned serving tray with cutout handles.',
  },
  'EAR-Y2K-001': {
    name: 'Y2K Heart Earrings',
    category: 'Accessories',
    price: 1600,
    stock: 60,
    desc: 'Y2K-style heart-shaped drop earrings with enamel finish.',
  },
  'ELC-CLK-017': {
    name: 'Nova Digital Clock',
    category: 'Electronics',
    price: 5900,
    stock: 32,
    desc: 'Minimalist LED digital alarm clock with dimmable display.',
  },
  'HOM-MIR-013': {
    name: 'Oak Floor Mirror',
    category: 'Home',
    price: 17900,
    stock: 8,
    desc: 'Full-length oak-framed floor mirror with brass hardware.',
  },
  'SH-KIDMI-002': {
    name: 'Kidmi Runner Sneakers',
    category: 'Shoes',
    price: 8900,
    stock: 48,
    desc: 'Lightweight everyday runner sneakers with cushioned sole.',
  },
  'SH-PUMA-009': {
    name: 'Puma Runner Sneakers',
    category: 'Shoes',
    price: 12900,
    stock: 30,
    desc: 'Puma cushioned runner sneakers with breathable mesh upper.',
  },
  'SH-RUN-007': {
    name: 'TrailRun Sneakers',
    category: 'Shoes',
    price: 13900,
    stock: 16,
    desc: 'All-terrain trail running shoes with aggressive grip outsole.',
  },
  'STI-IMF-023': {
    name: 'Infinite Sticker Pack',
    category: 'Stationery',
    price: 1200,
    stock: 52,
    desc: 'Assorted sticker pack with 20 waterproof vinyl stickers.',
  },
  'STI-LKY-014': {
    name: 'Lucky Sticker Set',
    category: 'Stationery',
    price: 900,
    stock: 60,
    desc: 'Lucky charm sticker set for journals and laptops.',
  },
  'STI-VIN-015': {
    name: 'Vintage Sticker Pack',
    category: 'Stationery',
    price: 1400,
    stock: 28,
    desc: 'Vintage-style sticker pack with retro typography designs.',
  },
  'TOY-RC-003': {
    name: 'Aether RC Drone',
    category: 'Toys',
    price: 19900,
    stock: 10,
    desc: 'HD camera RC drone with 20-minute flight time and GPS hold.',
  },
  'WAT-RETRO-004': {
    name: 'Retro Quartz Watch',
    category: 'Watches',
    price: 6500,
    stock: 20,
    desc: 'Retro-styled quartz wristwatch with leather strap.',
  },
};

const dirs = fs
  .readdirSync(imagesRoot)
  .filter((d) => fs.statSync(path.join(imagesRoot, d)).isDirectory());

const products = dirs.map((dir) => {
  const m = META[dir];
  if (!m) throw new Error('Missing metadata for ' + dir);
  const files = fs
    .readdirSync(path.join(imagesRoot, dir))
    .filter((f) => f.toLowerCase().endsWith('.png'))
    .sort();
  const slug = m.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    name: m.name,
    slug,
    category: m.category,
    price: m.price / 100,
    stock: m.stock,
    description: m.desc,
    images: files.map((f) => `/images/${dir}/${f}`),
  };
});

console.log('Folders found:', products.length);
fs.writeFileSync(outFile, JSON.stringify({ products }, null, 2));
console.log('Wrote', outFile);
