-- CreateTable
CREATE TABLE "Questionnaire" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "businessName" TEXT,
    "industry" TEXT,
    "description" TEXT,
    "expectedCustomerVolume" TEXT,
    "supportFeatures" TEXT NOT NULL DEFAULT '[]',
    "agentTone" TEXT,
    "brandVoiceGuidelines" TEXT,
    "integrationChannels" TEXT NOT NULL DEFAULT '[]',
    "existingSystems" TEXT,
    "generatedSystemPrompt" TEXT,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Questionnaire_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Questionnaire_organizationId_key" ON "Questionnaire"("organizationId");

-- AddForeignKey
ALTER TABLE "Questionnaire" ADD CONSTRAINT "Questionnaire_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
