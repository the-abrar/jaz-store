const fs = require('fs');
const path = require('path');

const seedFile = path.join(__dirname, '..', 'api', 'prisma', 'products.seed.json');
const imagesRoot = path.join(__dirname, '..', 'web', 'public', 'images');

const data = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
const folders = fs
  .readdirSync(imagesRoot)
  .filter((d) => fs.statSync(path.join(imagesRoot, d)).isDirectory());

function folderPrefix(folder) {
  return folder.split('-').slice(0, 2).join('-');
}

const unmatchedFiles = [];
const productsWithNoImages = [];

for (const product of data.products) {
  const prefix = product.sku.split('-').slice(0, 2).join('-');
  const folder = folders.find((f) => folderPrefix(f) === prefix);
  if (!folder) {
    productsWithNoImages.push(product.sku);
    product.images = [];
    continue;
  }
  const files = fs
    .readdirSync(path.join(imagesRoot, folder))
    .filter((f) => f.toLowerCase().endsWith('.png'))
    .sort()
    .map((f) => `/images/${folder}/${f}`);
  product.images = files;
}

const matchedFolderPrefixes = new Set(
  data.products.map((p) => p.sku.split('-').slice(0, 2).join('-')),
);
for (const folder of folders) {
  if (!matchedFolderPrefixes.has(folderPrefix(folder))) {
    unmatchedFiles.push(folder);
  }
}

fs.writeFileSync(seedFile, JSON.stringify(data, null, 2));
console.log('Updated products.seed.json');

if (productsWithNoImages.length) {
  console.log('\nPRODUCTS WITH NO IMAGES:');
  productsWithNoImages.forEach((s) => console.log('  - ' + s));
} else {
  console.log('\nAll products have images.');
}

if (unmatchedFiles.length) {
  console.log('\nUNMATCHED IMAGE FOLDERS:');
  unmatchedFiles.forEach((f) => console.log('  - ' + f));
} else {
  console.log('\nAll image folders matched to a product.');
}
