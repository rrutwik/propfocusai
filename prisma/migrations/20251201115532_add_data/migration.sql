/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `builder` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,builderId]` on the table `project` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,projectId]` on the table `tower` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[number,towerId]` on the table `unit` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "job_log" ADD COLUMN     "data" JSONB;

-- CreateIndex
CREATE UNIQUE INDEX "builder_name_key" ON "builder"("name");

-- CreateIndex
CREATE UNIQUE INDEX "project_name_builderId_key" ON "project"("name", "builderId");

-- CreateIndex
CREATE UNIQUE INDEX "tower_name_projectId_key" ON "tower"("name", "projectId");

-- CreateIndex
CREATE UNIQUE INDEX "unit_number_towerId_key" ON "unit"("number", "towerId");
