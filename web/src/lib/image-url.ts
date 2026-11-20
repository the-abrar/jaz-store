export function imageUrl(
  src: string | undefined | null,
  purpose: 'card' | 'gallery' = 'card',
): string {
  if (!src) return '';
  const s = String(src);
  // External URLs (e.g. Cloudinary) pass through unchanged.
  if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('//')) return s;
  const m = s.match(/^\/images\/(.+)$/);
  if (m) {
    const rel = m[1].replace(/\.png$/i, '');
    return `/images-opt/${purpose}/${rel}.webp`;
  }
  return s;
}
