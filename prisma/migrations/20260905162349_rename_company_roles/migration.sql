-- Rename the company role tiers to describe the job, not the permission level.
-- Values are remapped in place so existing memberships keep their access.
ALTER TYPE "CompanyRole" RENAME VALUE 'ADMIN' TO 'HIRING_LEAD';
ALTER TYPE "CompanyRole" RENAME VALUE 'RECRUITER' TO 'HIRING_MANAGER';
ALTER TYPE "CompanyRole" RENAME VALUE 'VIEWER' TO 'OBSERVER';

ALTER TABLE "CompanyMember" ALTER COLUMN "role" SET DEFAULT 'HIRING_MANAGER';
