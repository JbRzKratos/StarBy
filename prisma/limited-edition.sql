BEGIN;

-- CreateTable
CREATE TABLE "LimitedEdition" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "title" TEXT NOT NULL DEFAULT '',
    "tagline" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "coverImage" TEXT,
    "galleryImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "designId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LimitedEdition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LimitedEditionStock" (
    "id" TEXT NOT NULL,
    "editionId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "size" TEXT NOT NULL DEFAULT '',
    "listed" BOOLEAN NOT NULL DEFAULT true,
    "capacity" INTEGER NOT NULL,
    "available" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "LimitedEditionStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LimitedEditionReservation" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "stockId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "checkAfter" TIMESTAMP(3) NOT NULL,
    "issuedAt" TIMESTAMP(3),
    "releasedAt" TIMESTAMP(3),

    CONSTRAINT "LimitedEditionReservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LimitedEdition_slug_key" ON "LimitedEdition"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "LimitedEdition_productId_key" ON "LimitedEdition"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "LimitedEditionStock_editionId_variantId_size_key" ON "LimitedEditionStock"("editionId", "variantId", "size");

-- CreateIndex
CREATE INDEX "LimitedEditionReservation_checkAfter_releasedAt_idx" ON "LimitedEditionReservation"("checkAfter", "releasedAt");

-- CreateIndex
CREATE INDEX "LimitedEditionReservation_stockId_idx" ON "LimitedEditionReservation"("stockId");

-- CreateIndex
CREATE UNIQUE INDEX "LimitedEditionReservation_orderId_stockId_key" ON "LimitedEditionReservation"("orderId", "stockId");

-- AddForeignKey
ALTER TABLE "LimitedEdition" ADD CONSTRAINT "LimitedEdition_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LimitedEditionStock" ADD CONSTRAINT "LimitedEditionStock_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "LimitedEdition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LimitedEditionStock" ADD CONSTRAINT "LimitedEditionStock_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LimitedEditionReservation" ADD CONSTRAINT "LimitedEditionReservation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LimitedEditionReservation" ADD CONSTRAINT "LimitedEditionReservation_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "LimitedEditionStock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
