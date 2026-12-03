-- CreateTable
CREATE TABLE "Advisor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Advisor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Advisor_name_key" ON "Advisor"("name");

-- 2 contoh dosen pembimbing. Diisi di sini, bukan di seed, supaya juga ada di database test.
INSERT INTO "Advisor" ("id", "name") VALUES
  (gen_random_uuid()::text, 'Dr. Elena Marquez'),
  (gen_random_uuid()::text, 'Prof. Budi Santoso');
