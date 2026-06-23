"use client";

import { useDraggable } from "@dnd-kit/core";
import {
  CalendarDays,
  GripVertical,
  Pencil,
  Trash2,
  UserCircle,
} from "lucide-react";

import type { Task } from "@/types/task";

interface Props {
  task: Task;

  draggable?: boolean;

  dragOverlay?: boolean;

  onDelete: (id: string) => void;

  onEdit: (task: Task) => void;
}

export default function TaskCard({
  task,
  draggable = false,
  dragOverlay = false,
  onDelete,
  onEdit,
}: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    isDragging,
  } = useDraggable({
    id: task.id,
    disabled: !draggable,
    data: {
      status: task.status,
    },
  });

  const priorityColors = {
    LOW: "bg-zinc-100 text-zinc-700 ring-zinc-200",

    MEDIUM:
      "bg-violet-50 text-violet-700 ring-violet-200",

    HIGH:
      "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200",

    URGENT:
      "bg-red-50 text-red-700 ring-red-200",
  };

  const statusColors = {
    TODO: "bg-zinc-100 text-zinc-700 ring-zinc-200",

    IN_PROGRESS:
      "bg-violet-50 text-violet-700 ring-violet-200",

    REVIEW:
      "bg-yellow-50 text-yellow-700 ring-yellow-200",

    COMPLETED:
      "bg-emerald-50 text-emerald-700 ring-emerald-200",
  };
  const assigneeLabel =
    task.assignee?.name?.trim() ||
    task.assignee?.email ||
    "Unassigned";
  const dueDateLabel = task.dueDate
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
      }).format(new Date(task.dueDate))
    : null;

  return (
    <article
      ref={setNodeRef}
      {...(draggable ? listeners : {})}
      {...(draggable ? attributes : {})}
      className={`touch-none rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm backdrop-blur-xl transition hover:border-violet-200 hover:shadow-md ${
        isDragging
          ? "cursor-grabbing opacity-40 ring-2 ring-violet-300"
          : draggable
            ? "cursor-grab active:cursor-grabbing"
            : ""
      } ${
        dragOverlay
          ? "rotate-1 opacity-95 shadow-2xl shadow-violet-600/20 ring-2 ring-violet-300"
          : ""
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-2">
          {draggable && (
            <div
              aria-hidden="true"
              className="mt-0.5 rounded-lg p-1 text-zinc-400"
            >
              <GripVertical className="h-4 w-4" />
            </div>
          )}

          <div className="min-w-0">
            <h3 className="line-clamp-2 text-base font-semibold leading-6 text-black">
              {task.title}
            </h3>

            {task.description && (
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-500">
                {task.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Edit task"
            onPointerDown={(event) =>
              event.stopPropagation()
            }
            onClick={() =>
              onEdit(task)
            }
            className="rounded-xl p-2 text-zinc-500 transition hover:bg-violet-50 hover:text-violet-700"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label="Delete task"
            onPointerDown={(event) =>
              event.stopPropagation()
            }
            onClick={() =>
              onDelete(task.id)
            }
            className="rounded-md p-2 text-red-500 transition hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Badges */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
            priorityColors[
              task.priority
            ]
          }`}
        >
          {task.priority}
        </span>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
            statusColors[
              task.status
            ]
          }`}
        >
          {task.status}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-500">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <UserCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{assigneeLabel}</span>
        </span>

        {dueDateLabel && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {dueDateLabel}
          </span>
        )}
      </div>
    </article>
  );
}
