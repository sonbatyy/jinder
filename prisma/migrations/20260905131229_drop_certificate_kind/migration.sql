-- AlterEnum
BEGIN;
CREATE TYPE "DocumentKind_new" AS ENUM ('CV', 'PHOTO');
ALTER TABLE "CandidateDocument" ALTER COLUMN "kind" TYPE "DocumentKind_new" USING ("kind"::text::"DocumentKind_new");
ALTER TYPE "DocumentKind" RENAME TO "DocumentKind_old";
ALTER TYPE "DocumentKind_new" RENAME TO "DocumentKind";
DROP TYPE "public"."DocumentKind_old";
COMMIT;

