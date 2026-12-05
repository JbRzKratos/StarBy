import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '../../public/admin');
const indexHtmlPath = path.join(outDir, 'index.html');

const STATIC_ADMIN_ROUTES = [
  'orders',
  'bulk-orders',
  'contact',
  'magazines',
  'magazine-builder',
  'wall-builder',
  'products',
  'products/new',
  'categories',
  'customers',
  'coupons',
  'limited-edition',
  'analytics',
  'staff',
  'settings',
];

if (!fs.existsSync(indexHtmlPath)) {
  console.error(`Missing built admin entry at ${indexHtmlPath}`);
  process.exit(1);
}

const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

for (const route of STATIC_ADMIN_ROUTES) {
  const targetDir = path.join(outDir, route);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), indexHtml, 'utf8');
}

console.log(`Generated ${STATIC_ADMIN_ROUTES.length} static SPA route fallbacks in ${outDir}`);
