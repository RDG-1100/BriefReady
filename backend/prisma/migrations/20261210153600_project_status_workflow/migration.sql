BEGIN;

UPDATE "Project" AS project
SET "status" = 'BRIEFED'
WHERE EXISTS (
  SELECT 1
  FROM "Brief" AS brief
  WHERE brief."projectId" = project."id"
);

ALTER TABLE "Project"
  ALTER COLUMN "status" DROP DEFAULT;

CREATE TYPE "ProjectStatus_new" AS ENUM ('ANALYSIS_PENDING', 'ANALYSED');

ALTER TABLE "Project"
  ALTER COLUMN "status" TYPE "ProjectStatus_new"
  USING CASE
    WHEN "status"::text = 'BRIEFED' THEN 'ANALYSED'::"ProjectStatus_new"
    ELSE 'ANALYSIS_PENDING'::"ProjectStatus_new"
  END;

DROP TYPE "ProjectStatus";

ALTER TYPE "ProjectStatus_new" RENAME TO "ProjectStatus";

ALTER TABLE "Project"
  ALTER COLUMN "status" SET DEFAULT 'ANALYSIS_PENDING';

COMMIT;
