-- CreateEnum
CREATE TYPE "TaskColumn" AS ENUM ('todo', 'doing', 'done');

-- CreateEnum
CREATE TYPE "TaskState" AS ENUM ('ready', 'in_progress', 'blocked', 'waiting_response', 'waiting_definition', 'waiting_dependency', 'paused', 'completed', 'overdue');

-- CreateEnum
CREATE TYPE "TaskPriority" AS ENUM ('low', 'medium', 'high');

-- CreateTable
CREATE TABLE "tasks" (
    "id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "column" "TaskColumn" NOT NULL,
    "state" "TaskState" NOT NULL,
    "priority" "TaskPriority",
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "estimated_minutes" INTEGER,
    "due_date" TEXT NOT NULL,
    "completed_at" TIMESTAMP(3),
    "overdue_since" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tasks_client_id_idx" ON "tasks"("client_id");

-- CreateIndex
CREATE INDEX "tasks_client_id_column_idx" ON "tasks"("client_id", "column");
