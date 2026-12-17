CREATE TABLE "SiteBrandSettings" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "name" TEXT NOT NULL DEFAULT 'EatCode',
    "logoData" TEXT,
    "faviconData" TEXT,
    "pageTitle" TEXT NOT NULL DEFAULT 'EatCode | Learn Data Structures, Algorithms & Coding',
    "description" TEXT NOT NULL DEFAULT 'Learn data structures, algorithms and programming through structured guides, explanations and coding practice.',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteBrandSettings_pkey" PRIMARY KEY ("id")
);
