"use client";

import { useDroppable } from "@dnd-kit/core";

import TaskCard from "./task-card";

import { Task } from "@/types/task";

interface Props {
  title: string;

  status: Task["status"];

  tasks: Task[];

  onDelete: (id: string) => void;

  onEdit: (task: Task) => void;
}

export default function KanbanColumn({
  title,
  status,
  tasks,
  onDelete,
  onEdit,
}: Props) {
  const { isOver, setNodeRef } =
    useDroppable({
      id: status,
    });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[560px] flex-col rounded-2xl border p-3 shadow-lg shadow-violet-950/5 backdrop-blur-2xl transition ${
        isOver
          ? "border-violet-300 bg-violet-50/80 ring-2 ring-violet-200"
          : "border-white/60 bg-white/60"
      }`}
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between px-1">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
            {title}
          </h2>

          <p className="mt-1 text-xs text-zinc-500">
            {tasks.length} tasks
          </p>
        </div>
      </div>

      {/* Tasks */}
      <div className="flex-1 space-y-3">
        {tasks.length ? (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              draggable
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-4 py-8 text-center text-sm text-zinc-500">
            No tasks
          </div>
        )}
      </div>
    </div>
  );
}
