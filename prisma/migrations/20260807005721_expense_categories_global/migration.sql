-- Categoria de despesa deixa de pertencer a uma filial (ver comentário no
-- model `ExpenseCategory` em schema.prisma): a mesma "Material" vale em
-- qualquer unidade, e não deve ser recriada a cada filial nova.

-- Dedup: antes de tornar `name` globalmente único, funde categorias que já
-- existem em mais de uma filial com o mesmo nome (sem diferenciar
-- maiúsculas). Sobrevive a categoria de sistema mais antiga; despesas que
-- apontavam para as duplicatas são repontadas para a sobrevivente antes de
-- apagá-las, para não deixar despesa órfã (RN-131).
WITH ranked AS (
  SELECT id, lower(name) AS norm_name,
         row_number() OVER (
           PARTITION BY lower(name)
           ORDER BY "isSystem" DESC, "createdAt" ASC
         ) AS rn
  FROM "expense_categories"
),
survivors AS (
  SELECT norm_name, id AS survivor_id FROM ranked WHERE rn = 1
),
dupes AS (
  SELECT r.id AS dupe_id, s.survivor_id
  FROM ranked r
  JOIN survivors s ON s.norm_name = r.norm_name
  WHERE r.rn > 1
)
UPDATE "expenses" e
SET "categoryId" = d.survivor_id
FROM dupes d
WHERE e."categoryId" = d.dupe_id;

WITH ranked AS (
  SELECT id, lower(name) AS norm_name,
         row_number() OVER (
           PARTITION BY lower(name)
           ORDER BY "isSystem" DESC, "createdAt" ASC
         ) AS rn
  FROM "expense_categories"
)
DELETE FROM "expense_categories" ec
USING ranked r
WHERE ec.id = r.id AND r.rn > 1;

-- DropForeignKey
ALTER TABLE "expense_categories" DROP CONSTRAINT "expense_categories_branchId_fkey";

-- DropIndex
DROP INDEX "expense_categories_branchId_active_idx";

-- DropIndex
DROP INDEX "expense_categories_branchId_name_key";

-- AlterTable
ALTER TABLE "expense_categories" DROP COLUMN "branchId";

-- CreateIndex
CREATE INDEX "expense_categories_active_idx" ON "expense_categories"("active");

-- CreateIndex
CREATE UNIQUE INDEX "expense_categories_name_key" ON "expense_categories"("name");
