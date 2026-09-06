-- AlterTable
ALTER TABLE "CandidateProfile" ADD COLUMN     "linkedinUrl" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "username" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

