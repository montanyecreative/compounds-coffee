-- Brews record where they were brewed
CREATE TYPE "BrewLocation" AS ENUM ('home', 'roaster');
ALTER TABLE "CoffeeBrew" ADD COLUMN "brewLocation" "BrewLocation" NOT NULL DEFAULT 'home';

-- Give existing brews a slug made from their name, numbering repeats
UPDATE "CoffeeBrew" b
SET "slug" = s.base || CASE WHEN s.n > 1 THEN '-' || s.n ELSE '' END
FROM (
    SELECT "id", base, row_number() OVER (PARTITION BY base ORDER BY "createdAt") AS n
    FROM (
        SELECT "id", "createdAt", trim(BOTH '-' FROM regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g')) AS base
        FROM "CoffeeBrew"
        WHERE "slug" IS NULL
    ) names
) s
WHERE b."id" = s."id";
DROP INDEX "CoffeeBrew_slug_idx";
CREATE UNIQUE INDEX "CoffeeBrew_slug_key" ON "CoffeeBrew"("slug");

-- Test and production roasters become one list. Former test rows came from the Excel upload, so they stay managed by it.
ALTER TABLE "Roaster"
    ADD COLUMN "address" TEXT,
    ADD COLUMN "googlePlaceId" TEXT,
    ADD COLUMN "uploadKey" TEXT,
    ADD COLUMN "editedByHand" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Roaster" SET "uploadKey" = lower(trim("shopName")) WHERE "isTest";
DROP INDEX "Roaster_isTest_shopName_idx";
ALTER TABLE "Roaster" DROP COLUMN "isTest";
CREATE INDEX "Roaster_shopName_idx" ON "Roaster"("shopName");
