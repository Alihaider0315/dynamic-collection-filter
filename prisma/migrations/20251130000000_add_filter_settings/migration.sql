-- CreateTable
CREATE TABLE "FilterSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "enableAvailability" BOOLEAN NOT NULL DEFAULT true,
    "enablePrice" BOOLEAN NOT NULL DEFAULT true,
    "enableVendor" BOOLEAN NOT NULL DEFAULT true,
    "enableType" BOOLEAN NOT NULL DEFAULT true,
    "enableTags" BOOLEAN NOT NULL DEFAULT true,
    "showResultCount" BOOLEAN NOT NULL DEFAULT true,
    "accentColor" TEXT NOT NULL DEFAULT '#008060',
    "maxTags" INTEGER NOT NULL DEFAULT 20,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "FilterSettings_shop_key" ON "FilterSettings"("shop");
