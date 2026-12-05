import { prisma } from '../lib/prisma';
import { invalidateProductsCache } from '../lib/services/products-service';

async function updatePosterPricing() {
  console.log('🚀 Starting high-speed poster pricing and variant migration...');

  // 1. Single Posters Base Price -> 129
  const updatedProducts = await prisma.$executeRaw`
    UPDATE "Product"
    SET "basePrice" = 129
    WHERE "categorySlug" = 'posters' AND "id" != 'poster_metal_sublimation';
  `;
  console.log(`✅ Updated basePrice to 129 for all single posters (${updatedProducts} rows affected).`);

  // 2. Matte Finish Variants -> Matte Finish, 129
  const updatedMatte = await prisma.$executeRaw`
    UPDATE "ProductVariant"
    SET "name" = 'Matte Finish',
        "color" = 'Matte Finish',
        "colorHex" = '#121214',
        "price" = 129,
        "inStock" = true
    WHERE "productId" LIKE 'poster_%' AND "id" LIKE '%_matte';
  `;
  console.log(`✅ Updated Matte Finish variants to 129 (${updatedMatte} rows affected).`);

  // 3. Gloss Finish Variants -> Rename lustre to gloss, Gloss Finish, 149
  const updatedGloss = await prisma.$executeRaw`
    UPDATE "ProductVariant"
    SET "name" = 'Gloss Finish',
        "color" = 'Gloss Finish',
        "colorHex" = '#C45D3E',
        "price" = 149,
        "inStock" = true,
        "id" = REPLACE("id", '_lustre', '_gloss')
    WHERE "productId" LIKE 'poster_%' AND "id" LIKE '%_lustre';
  `;
  console.log(`✅ Updated/Converted Lustre variants to Gloss Finish at 149 (${updatedGloss} rows affected).`);

  // Also catch any existing _gloss variants if already created
  await prisma.$executeRaw`
    UPDATE "ProductVariant"
    SET "name" = 'Gloss Finish',
        "color" = 'Gloss Finish',
        "colorHex" = '#C45D3E',
        "price" = 149,
        "inStock" = true
    WHERE "productId" LIKE 'poster_%' AND "id" LIKE '%_gloss';
  `;

  // 4. Ensure each poster has strictly only these three variants: matte, gloss, and metal
  const deletedExtra = await prisma.$executeRaw`
    DELETE FROM "ProductVariant"
    WHERE "productId" LIKE 'poster_%'
      AND "productId" != 'poster_metal_sublimation'
      AND "id" NOT LIKE '%_matte'
      AND "id" NOT LIKE '%_gloss'
      AND "id" NOT LIKE '%_metal';
  `;
  console.log(`✅ Cleaned up extra non-matte/gloss/metal variants (${deletedExtra} rows deleted).`);

  // 4b. Ensure Aluminium Sublimation variants are set to 640
  const updatedMetal = await prisma.$executeRaw`
    UPDATE "ProductVariant"
    SET "name" = 'Aluminium Sublimation',
        "color" = 'Aluminium Sublimation',
        "colorHex" = '#94A3B8',
        "price" = 640,
        "inStock" = true
    WHERE "productId" LIKE 'poster_%' AND "id" LIKE '%_metal';
  `;
  console.log(`✅ Ensured Aluminium Sublimation variants are set to 640 (${updatedMetal} rows affected).`);

  // 5. Update Split Posters
  console.log('🔄 Updating split posters...');

  // A. 3-Stepped Split Poster (Cost 87 + 50 margin = 137. Gloss +20 = 157)
  await prisma.product.upsert({
    where: { id: 'prod_split_stepped_3' },
    update: {
      basePrice: 137,
      categorySlug: 'split-posters',
    },
    create: {
      id: 'prod_split_stepped_3',
      slug: 'stepped-3-split-poster',
      name: '3-Stepped Split Poster (19:11 Continuous Art)',
      tagline: 'Iconic 3-panel dynamic wave continuous composition.',
      description: 'Engineered for 19:11 aspect ratios. Middle 6×11" hero panel with dual 6×9" flanking wings creating continuous motion.',
      categorySlug: 'split-posters',
      basePrice: 137,
      customizable: true,
      featured: true,
      tags: ['split-poster', 'stepped', '3-panel', '19:11', 'bestseller'],
      sizes: ['Small (46×28cm)', 'Medium (69×42cm)', 'Large (92×56cm)'],
    },
  });
  await prisma.productVariant.deleteMany({
    where: { productId: 'prod_split_stepped_3' },
  });
  await prisma.productVariant.createMany({
    data: [
      {
        id: 'var_split_s3_matte',
        productId: 'prod_split_stepped_3',
        name: 'Matte Finish',
        color: 'Matte Finish',
        colorHex: '#121214',
        price: 137,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/3%20Split%20Poster.webp'],
        inStock: true,
        stockQuantity: 100,
      },
      {
        id: 'var_split_s3_gloss',
        productId: 'prod_split_stepped_3',
        name: 'Gloss Finish',
        color: 'Gloss Finish',
        colorHex: '#C45D3E',
        price: 157,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/3%20Split%20Poster.webp'],
        inStock: true,
        stockQuantity: 100,
      },
    ],
  });
  console.log('✅ 3-Stepped Split Poster updated (Matte ₹137, Gloss ₹157).');

  // B. 5-Stepped Split Poster (5 panels = 249 in Excel row 50. Gloss +20 = 269)
  await prisma.product.upsert({
    where: { id: 'prod_split_stepped_5' },
    update: {
      basePrice: 249,
      categorySlug: 'split-posters',
    },
    create: {
      id: 'prod_split_stepped_5',
      slug: 'stepped-5-split-poster',
      name: '5-Stepped Split Poster (44:21 Continuous Art)',
      tagline: 'Commanding 5-panel panoramic crest composition.',
      description: 'Engineered for 44:21 widescreen artworks. Stepped graduated heights ascending toward the center focal panel.',
      categorySlug: 'split-posters',
      basePrice: 249,
      customizable: true,
      featured: true,
      tags: ['split-poster', 'stepped', '5-panel', '44:21', 'featured'],
      sizes: ['Standard (110×53cm)', 'Grand (140×67cm)'],
    },
  });
  await prisma.productVariant.deleteMany({
    where: { productId: 'prod_split_stepped_5' },
  });
  await prisma.productVariant.createMany({
    data: [
      {
        id: 'var_split_s5_matte',
        productId: 'prod_split_stepped_5',
        name: 'Matte Finish',
        color: 'Matte Finish',
        colorHex: '#121214',
        price: 249,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/Fregoro_Studios_Thomas_Shelby_Peaky_Blinders_series_character_c500f4a2-4a00-482a-a9e9-d9fcfe6ceeb9.webp'],
        inStock: true,
        stockQuantity: 100,
      },
      {
        id: 'var_split_s5_gloss',
        productId: 'prod_split_stepped_5',
        name: 'Gloss Finish',
        color: 'Gloss Finish',
        colorHex: '#C45D3E',
        price: 269,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/Fregoro_Studios_Thomas_Shelby_Peaky_Blinders_series_character_c500f4a2-4a00-482a-a9e9-d9fcfe6ceeb9.webp'],
        inStock: true,
        stockQuantity: 100,
      },
    ],
  });
  console.log('✅ 5-Stepped Split Poster updated (Matte ₹249, Gloss ₹269).');

  // C. Classic Horizon Multi-Panel Split (3 SPLIT = 179 in Excel. 5 SPLIT = 249 in Excel. Gloss +20)
  await prisma.product.upsert({
    where: { id: 'prod_split_classic_triptych' },
    update: {
      basePrice: 179,
      sizePrices: {
        '3-Panel (90×42cm)': 179,
        '4-Panel (120×42cm)': 214,
        '5-Panel (150×42cm)': 249,
      },
    },
    create: {
      id: 'prod_split_classic_triptych',
      slug: 'classic-horizon-split-poster',
      name: 'Classic Horizon Multi-Panel Split (17:8 Horizon)',
      tagline: 'Pure horizontal continuous panoramic split artwork.',
      description: 'Symmetrical split panels (3, 4, or 5 panels) engineered for wide cinematic automotive and landscape prints.',
      categorySlug: 'split-posters',
      basePrice: 179,
      customizable: true,
      featured: false,
      tags: ['split-poster', 'classic', 'triptych', 'cinema', '17:8'],
      sizes: ['3-Panel (90×42cm)', '4-Panel (120×42cm)', '5-Panel (150×42cm)'],
      sizePrices: {
        '3-Panel (90×42cm)': 179,
        '4-Panel (120×42cm)': 214,
        '5-Panel (150×42cm)': 249,
      },
    },
  });
  await prisma.productVariant.deleteMany({
    where: { productId: 'prod_split_classic_triptych' },
  });
  await prisma.productVariant.createMany({
    data: [
      {
        id: 'var_split_cl_matte',
        productId: 'prod_split_classic_triptych',
        name: 'Matte Finish',
        color: 'Matte Finish',
        colorHex: '#121214',
        price: 179,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/Fregoro_Studios_Cinematic_wide_horizontal_split_poster_of_Toyota_1c1186fc-773a-4424-aa61-59fc10a6234b.webp'],
        inStock: true,
        stockQuantity: 100,
      },
      {
        id: 'var_split_cl_gloss',
        productId: 'prod_split_classic_triptych',
        name: 'Gloss Finish',
        color: 'Gloss Finish',
        colorHex: '#C45D3E',
        price: 199,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/Fregoro_Studios_Cinematic_wide_horizontal_split_poster_of_Toyota_1c1186fc-773a-4424-aa61-59fc10a6234b.webp'],
        inStock: true,
        stockQuantity: 100,
      },
    ],
  });
  console.log('✅ Classic Horizon Split Poster updated (Matte ₹179, Gloss ₹199).');

  // D. Grid Matrix Multi-Panel Split (Base 179. Gloss +20 = 199)
  await prisma.product.upsert({
    where: { id: 'prod_split_grid_matrix' },
    update: {
      basePrice: 179,
      sizePrices: {
        '2×2 Grid (60×60cm)': 179,
        '3×2 Grid (90×60cm)': 214,
        '3×3 Matrix (90×90cm)': 249,
      },
    },
    create: {
      id: 'prod_split_grid_matrix',
      slug: 'grid-matrix-split-poster',
      name: 'Grid Multi-Panel Split Poster (17:16 Mosaic)',
      tagline: 'Architectural mosaic grid split art (2×2, 3×2, 3×3).',
      description: 'Evenly spaced gallery tile composition dividing complex high-density artworks across geometric panels.',
      categorySlug: 'split-posters',
      basePrice: 179,
      customizable: true,
      featured: false,
      tags: ['split-poster', 'grid', 'mosaic', 'matrix', '17:16'],
      sizes: ['2×2 Grid (60×60cm)', '3×2 Grid (90×60cm)', '3×3 Matrix (90×90cm)'],
      sizePrices: {
        '2×2 Grid (60×60cm)': 179,
        '3×2 Grid (90×60cm)': 214,
        '3×3 Matrix (90×90cm)': 249,
      },
    },
  });
  await prisma.productVariant.deleteMany({
    where: { productId: 'prod_split_grid_matrix' },
  });
  await prisma.productVariant.createMany({
    data: [
      {
        id: 'var_split_grid_matte',
        productId: 'prod_split_grid_matrix',
        name: 'Matte Finish',
        color: 'Matte Finish',
        colorHex: '#121214',
        price: 179,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/10%20Split%20Poster.webp'],
        inStock: true,
        stockQuantity: 100,
      },
      {
        id: 'var_split_grid_gloss',
        productId: 'prod_split_grid_matrix',
        name: 'Gloss Finish',
        color: 'Gloss Finish',
        colorHex: '#C45D3E',
        price: 199,
        images: ['https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/posters/10%20Split%20Poster.webp'],
        inStock: true,
        stockQuantity: 100,
      },
    ],
  });
  console.log('✅ Grid Matrix Split Poster updated (Matte ₹179, Gloss ₹199).');

  // 6. Metal Sublimation Poster (Cost 590 + 50 profit margin = 640. Gloss +20 = 660)
  console.log('🔄 Upserting Metal Sublimation Poster...');
  await prisma.product.upsert({
    where: { id: 'poster_metal_sublimation' },
    update: {
      slug: 'metal-sublimation-hd-poster',
      name: 'Metal Sublimation HD Poster (Aluminium Sheet)',
      tagline: 'High-Definition Sublimation Print on Premium Aluminium Sheet',
      description:
        'Ultra-vibrant, scratch-resistant metal sublimation fine art print on aircraft-grade aluminium sheet. Delivers deep blacks, luminous highlights, and archival durability.',
      categorySlug: 'posters',
      basePrice: 640,
      customizable: true,
      featured: true,
      tags: ['posters', 'metal', 'sublimation', 'metal-print', 'featured', 'bestseller'],
      sizes: ['A4 (8.3" x 11.7")', 'A3 (11.7" x 16.5")', '13" x 19" (Studio)'],
    },
    create: {
      id: 'poster_metal_sublimation',
      slug: 'metal-sublimation-hd-poster',
      name: 'Metal Sublimation HD Poster (Aluminium Sheet)',
      tagline: 'High-Definition Sublimation Print on Premium Aluminium Sheet',
      description:
        'Ultra-vibrant, scratch-resistant metal sublimation fine art print on aircraft-grade aluminium sheet. Delivers deep blacks, luminous highlights, and archival durability.',
      categorySlug: 'posters',
      basePrice: 640,
      customizable: true,
      featured: true,
      tags: ['posters', 'metal', 'sublimation', 'metal-print', 'featured', 'bestseller'],
      sizes: ['A4 (8.3" x 11.7")', 'A3 (11.7" x 16.5")', '13" x 19" (Studio)'],
    },
  });

  await prisma.productVariant.deleteMany({
    where: { productId: 'poster_metal_sublimation' },
  });
  await prisma.productVariant.createMany({
    data: [
      {
        id: 'var_metal_sublimation_matte',
        productId: 'poster_metal_sublimation',
        name: 'Matte Finish',
        color: 'Matte Finish',
        colorHex: '#121214',
        price: 640,
        images: [
          'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/single-posters/cars/cars-001-c8cbbfb4/cars-001-c8cbbfb4-hero.webp',
        ],
        inStock: true,
        stockQuantity: 100,
      },
      {
        id: 'var_metal_sublimation_gloss',
        productId: 'poster_metal_sublimation',
        name: 'Gloss Finish',
        color: 'Gloss Finish',
        colorHex: '#C45D3E',
        price: 660,
        images: [
          'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev/single-posters/cars/cars-001-c8cbbfb4/cars-001-c8cbbfb4-hero.webp',
        ],
        inStock: true,
        stockQuantity: 100,
      },
    ],
  });
  console.log('✅ Metal Sublimation Poster upserted (Matte ₹640, Gloss ₹660).');

  invalidateProductsCache();
  console.log('🎉 [updatePosterPricing] Successfully completed migration in record time!');
}

updatePosterPricing()
  .catch((err) => {
    console.error('Error during poster pricing update:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
