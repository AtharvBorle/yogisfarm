/**
 * One-time backfill script to sync all active YogisFarms products to NeoPace.
 *
 * Usage:
 *   npm run neopace:sync-catalog
 *   node scripts/sync-neopace-catalog.js
 */

require('dotenv').config();
const prisma = require('../src/db');
const {
  getConfig,
  buildCatalogItemFromProduct,
  upsertCatalogItems
} = require('../src/utils/neopaceCouponClient');

const BATCH_SIZE = 500;

async function main() {
  const cfg = getConfig();
  if (!cfg.enabled) {
    console.error('Missing NEOPACE_ENGINE_URL, NEOPACE_PLATFORM_SLUG, or NEOPACE_PLATFORM_KEY in .env');
    process.exit(1);
  }

  const products = await prisma.product.findMany({
    where: { status: 'active' },
    include: { category: true, variants: true },
    orderBy: { id: 'asc' }
  });

  const items = products
    .map(buildCatalogItemFromProduct)
    .filter(Boolean);

  console.log(`Found ${items.length} active product(s) to sync to NeoPace (${cfg.platformSlug}).`);

  if (items.length === 0) {
    console.log('Nothing to sync.');
    return;
  }

  if (items.length <= BATCH_SIZE) {
    const res = await upsertCatalogItems(items, { replaceAll: true });
    if (!res) {
      throw new Error('NeoPace catalog backfill call failed (see logs above).');
    }
    console.log(`Synced ${items.length} item(s) with replace_all=true.`, JSON.stringify(res));
    return;
  }

  let synced = 0;
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    const res = await upsertCatalogItems(batch, { replaceAll: false });
    if (!res) {
      throw new Error(`NeoPace catalog batch ${i}-${i + batch.length} failed.`);
    }
    synced += batch.length;
    console.log(`Synced batch ${i + 1}-${synced} of ${items.length}.`);
  }

  console.log(`Backfill complete: ${synced} item(s) synced.`);
}

main()
  .catch((err) => {
    console.error('Backfill failed:', err.message || err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
