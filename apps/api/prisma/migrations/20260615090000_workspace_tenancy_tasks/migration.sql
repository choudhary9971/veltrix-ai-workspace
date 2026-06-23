CREATE TYPE "WorkspaceRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

CREATE TABLE "workspaces" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workspaces_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workspace_members" (
    "id" TEXT NOT NULL,
    "role" "WorkspaceRole" NOT NULL DEFAULT 'MEMBER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "workspace_members_pkey" PRIMARY KEY ("id")
);

INSERT INTO "workspaces" ("id", "name", "createdAt", "updatedAt")
SELECT 'legacy-workspace', 'Default Workspace', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "User")
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "workspace_members" ("id", "role", "createdAt", "updatedAt", "workspaceId", "userId")
SELECT concat('legacy-member-', "id"), 'OWNER'::"WorkspaceRole", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'legacy-workspace', "id"
FROM "User"
ON CONFLICT DO NOTHING;

ALTER TABLE "tasks"
ADD COLUMN "workspaceId" TEXT,
ADD COLUMN "creatorId" TEXT,
ADD COLUMN "assigneeId" TEXT,
ADD COLUMN "dueDate" TIMESTAMP(3);

UPDATE "tasks"
SET
    "workspaceId" = 'legacy-workspace',
    "creatorId" = "userId",
    "assigneeId" = "userId"
WHERE "workspaceId" IS NULL;

ALTER TABLE "tasks"
ALTER COLUMN "workspaceId" SET NOT NULL,
ALTER COLUMN "creatorId" SET NOT NULL;

ALTER TABLE "messages"
ADD COLUMN "workspaceId" TEXT;

UPDATE "messages"
SET "workspaceId" = 'legacy-workspace'
WHERE "workspaceId" IS NULL;

ALTER TABLE "messages"
ALTER COLUMN "workspaceId" SET NOT NULL;

CREATE UNIQUE INDEX "workspace_members_workspaceId_userId_key" ON "workspace_members"("workspaceId", "userId");
CREATE INDEX "workspace_members_userId_idx" ON "workspace_members"("userId");
CREATE INDEX "workspace_members_workspaceId_idx" ON "workspace_members"("workspaceId");

CREATE INDEX "tasks_workspaceId_idx" ON "tasks"("workspaceId");
CREATE INDEX "tasks_creatorId_idx" ON "tasks"("creatorId");
CREATE INDEX "tasks_assigneeId_idx" ON "tasks"("assigneeId");
CREATE INDEX "tasks_workspaceId_status_idx" ON "tasks"("workspaceId", "status");

CREATE INDEX "messages_workspaceId_idx" ON "messages"("workspaceId");
CREATE INDEX "messages_workspaceId_senderId_receiverId_createdAt_idx" ON "messages"("workspaceId", "senderId", "receiverId", "createdAt");

DROP INDEX "messages_senderId_receiverId_createdAt_idx";
DROP INDEX "tasks_userId_idx";

ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tasks" DROP CONSTRAINT "tasks_userId_fkey";
ALTER TABLE "tasks" DROP COLUMN "userId";

ALTER TABLE "messages" ADD CONSTRAINT "messages_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
