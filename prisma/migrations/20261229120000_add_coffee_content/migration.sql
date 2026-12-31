-- CreateTable
CREATE TABLE "CoffeeBrew" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT,
    "region" TEXT,
    "roastLevel" TEXT,
    "process" TEXT,
    "brewMethod" TEXT,
    "brewDate" TEXT,
    "grinder" TEXT,
    "grindSetting" DOUBLE PRECISION,
    "waterTemp" DOUBLE PRECISION,
    "coffeeDose" DOUBLE PRECISION,
    "bloomYield" DOUBLE PRECISION,
    "coffeeYield" DOUBLE PRECISION,
    "bloomTime" TEXT,
    "brewTime" TEXT,
    "tastingHighlights" TEXT,
    "tastingNotes" TEXT,
    "notes" TEXT,
    "link" TEXT,
    "price" DOUBLE PRECISION,
    "priceToQualityRatio" INTEGER,
    "roasterId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoffeeBrew_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Roaster" (
    "id" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "lat" DOUBLE PRECISION,
    "lon" DOUBLE PRECISION,
    "shopWebsite" TEXT,
    "shopPhoneNumber" TEXT,
    "isTest" BOOLEAN NOT NULL DEFAULT false,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Roaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrewMethod" (
    "id" TEXT NOT NULL,
    "brewMethod" TEXT NOT NULL,
    "slug" TEXT,
    "brewTempRange" TEXT,
    "optimalCoffeeDose" DOUBLE PRECISION,
    "targetBloomYield" DOUBLE PRECISION,
    "targetBrewYield" DOUBLE PRECISION,
    "targetBloomTime" TEXT,
    "targetBrewTime" TEXT,
    "textField1" TEXT,
    "textField2" TEXT,
    "linkToProduct" TEXT,
    "iconUrl" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrewMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrewMethodTranslation" (
    "brewMethodId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "brewMethod" TEXT,
    "brewTempRange" TEXT,
    "targetBloomTime" TEXT,
    "targetBrewTime" TEXT,
    "textField1" TEXT,
    "textField2" TEXT,
    "linkToProduct" TEXT,

    CONSTRAINT "BrewMethodTranslation_pkey" PRIMARY KEY ("brewMethodId","locale")
);

-- CreateIndex
CREATE INDEX "CoffeeBrew_name_idx" ON "CoffeeBrew"("name");

-- CreateIndex
CREATE INDEX "CoffeeBrew_slug_idx" ON "CoffeeBrew"("slug");

-- CreateIndex
CREATE INDEX "CoffeeBrew_roasterId_idx" ON "CoffeeBrew"("roasterId");

-- CreateIndex
CREATE INDEX "Roaster_isTest_shopName_idx" ON "Roaster"("isTest", "shopName");

-- CreateIndex
CREATE INDEX "BrewMethod_brewMethod_idx" ON "BrewMethod"("brewMethod");

-- AddForeignKey
ALTER TABLE "CoffeeBrew" ADD CONSTRAINT "CoffeeBrew_roasterId_fkey" FOREIGN KEY ("roasterId") REFERENCES "Roaster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrewMethodTranslation" ADD CONSTRAINT "BrewMethodTranslation_brewMethodId_fkey" FOREIGN KEY ("brewMethodId") REFERENCES "BrewMethod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

