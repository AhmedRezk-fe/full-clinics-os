-- Foundation: Tenant / Branch / User (+ Role enum).
-- This migration was MISSING (audit finding): the Slice 1 migration creates
-- tables whose FKs reference Tenant/Branch, so `prisma migrate dev` failed
-- on a fresh DB. Run order: foundation (20261204010000) -> slice 1
-- (20261204030000) -> slice 2 (20261204040000).
-- NOT verified by running `prisma migrate dev` in the sandbox:
-- `prisma generate` cannot download engines here (TLS ECONNRESET).
-- Run `npx prisma generate && npx prisma migrate dev` on a normal machine.
CREATE TYPE "Role" AS ENUM ('OWNER','ADMIN','MANAGER','RECEPTIONIST','DOCTOR','FINANCE','VIEWER');
CREATE TABLE "Tenant" ("id" TEXT NOT NULL, "slug" TEXT NOT NULL, "name" TEXT NOT NULL, "locale" TEXT NOT NULL DEFAULT 'ar-SA', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Branch" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "name" TEXT NOT NULL, "city" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Branch_pkey" PRIMARY KEY ("id"));
CREATE TABLE "User" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT, "email" TEXT NOT NULL, "name" TEXT, "role" "Role" NOT NULL DEFAULT 'VIEWER', "provider" TEXT NOT NULL DEFAULT 'email', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "User_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");
CREATE UNIQUE INDEX "User_tenantId_email_key" ON "User"("tenantId", "email");
CREATE INDEX "Branch_tenantId_idx" ON "Branch"("tenantId");
CREATE INDEX "User_tenantId_branchId_idx" ON "User"("tenantId", "branchId");
ALTER TABLE "Branch" ADD CONSTRAINT "Branch_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "User" ADD CONSTRAINT "User_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "User" ADD CONSTRAINT "User_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
