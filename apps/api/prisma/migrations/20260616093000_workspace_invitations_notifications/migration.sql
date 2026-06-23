CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED');

CREATE TYPE "NotificationType" AS ENUM ('Task', 'Message', 'Mention', 'System');

ALTER TABLE "workspaces" ADD COLUMN "ownerId" TEXT;

INSERT INTO "workspaces" ("id", "name", "ownerId", "createdAt", "updatedAt")
SELECT
    concat('personal-workspace-', "id"),
    concat(COALESCE(NULLIF("name", ''), "email"), ' Workspace'),
    "id",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "User"
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "workspace_members" ("id", "role", "createdAt", "updatedAt", "workspaceId", "userId")
SELECT
    concat('personal-member-', "id"),
    'OWNER'::"WorkspaceRole",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    concat('personal-workspace-', "id"),
    "id"
FROM "User"
ON CONFLICT DO NOTHING;

UPDATE "workspaces" AS workspace
SET "ownerId" = owner_member."userId"
FROM (
    SELECT DISTINCT ON ("workspaceId") "workspaceId", "userId"
    FROM "workspace_members"
    WHERE "role" = 'OWNER'::"WorkspaceRole"
    ORDER BY "workspaceId", "createdAt" ASC
) AS owner_member
WHERE workspace."id" = owner_member."workspaceId"
  AND workspace."ownerId" IS NULL;

UPDATE "workspaces" AS workspace
SET "ownerId" = fallback_user."id"
FROM (
    SELECT "id"
    FROM "User"
    ORDER BY "createdAt" ASC
    LIMIT 1
) AS fallback_user
WHERE workspace."ownerId" IS NULL;

UPDATE "tasks"
SET "workspaceId" = concat('personal-workspace-', "creatorId")
WHERE "creatorId" IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM "workspaces"
    WHERE "id" = concat('personal-workspace-', "tasks"."creatorId")
  );

UPDATE "tasks"
SET "assigneeId" = NULL
WHERE "assigneeId" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM "workspace_members"
    WHERE "workspace_members"."workspaceId" = "tasks"."workspaceId"
      AND "workspace_members"."userId" = "tasks"."assigneeId"
  );

DELETE FROM "workspace_members" AS member
USING "workspaces" AS workspace
WHERE member."workspaceId" = workspace."id"
  AND workspace."id" = 'legacy-workspace'
  AND member."userId" <> workspace."ownerId";

ALTER TABLE "workspaces" ALTER COLUMN "ownerId" SET NOT NULL;

CREATE TABLE "workspace_invitations" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "WorkspaceRole" NOT NULL DEFAULT 'MEMBER',
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "acceptedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "invitedUserId" TEXT NOT NULL,

    CONSTRAINT "workspace_invitations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "recipientId" TEXT,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "workspaces_ownerId_idx" ON "workspaces"("ownerId");
CREATE INDEX "workspace_invitations_workspaceId_idx" ON "workspace_invitations"("workspaceId");
CREATE INDEX "workspace_invitations_invitedUserId_idx" ON "workspace_invitations"("invitedUserId");
CREATE INDEX "workspace_invitations_workspaceId_email_status_idx" ON "workspace_invitations"("workspaceId", "email", "status");
CREATE INDEX "notifications_workspaceId_idx" ON "notifications"("workspaceId");
CREATE INDEX "notifications_recipientId_idx" ON "notifications"("recipientId");
CREATE INDEX "notifications_workspaceId_recipientId_read_idx" ON "notifications"("workspaceId", "recipientId", "read");

ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_invitedUserId_fkey" FOREIGN KEY ("invitedUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
