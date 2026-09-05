-- CreateEnum
CREATE TYPE "WorkType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE', 'INTERNSHIP');

-- AlterTable
ALTER TABLE "CandidateProfile" ADD COLUMN     "workTypes" "WorkType"[] DEFAULT ARRAY['FULL_TIME']::"WorkType"[];

-- AlterTable
ALTER TABLE "Role" ADD COLUMN     "workType" "WorkType" NOT NULL DEFAULT 'FULL_TIME';
