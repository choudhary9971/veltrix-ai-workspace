"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/errors";
import type { Task, TaskUser } from "@/types/task";

type TaskStatus = Task["status"];
type TaskPriority = Task["priority"];

type UpdateTaskPayload = {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string | null;
  dueDate?: string | null;
};

type Props = {
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (
    id: string,
    payload: UpdateTaskPayload
  ) => Promise<void>;
  assignees?: TaskUser[];
};

const statuses: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "COMPLETED",
];

const priorities: TaskPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

export default function EditTaskModal({
  task,
  open,
  onOpenChange,
  onUpdate,
  assignees = [],
}: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] =
    useState("");
  const [status, setStatus] =
    useState<TaskStatus>("TODO");
  const [priority, setPriority] =
    useState<TaskPriority>("MEDIUM");
  const [assigneeId, setAssigneeId] =
    useState("");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] =
    useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!task) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTitle(task.title);
    setDescription(task.description ?? "");
    setStatus(task.status);
    setPriority(task.priority);
    setAssigneeId(task.assigneeId ?? "");
    setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : "");
    setError("");
  }, [task]);

  async function handleSubmit(
    event: FormEvent,
  ) {
    event.preventDefault();

    if (!task) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onUpdate(task.id, {
        title,
        description:
          description.trim() || undefined,
        status,
        priority,
        assigneeId: assigneeId || null,
        dueDate: dueDate || null,
      });
      onOpenChange(false);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Could not update task",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-w-lg bg-white text-black">
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          )}

          <label className="block text-sm font-medium text-zinc-700">
            Title
            <input
              value={title}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-2 text-black outline-none transition placeholder:text-zinc-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              required
            />
          </label>

          <label className="block text-sm font-medium text-zinc-700">
            Description
            <Textarea
              value={description}
              onChange={(event) =>
                setDescription(
                  event.target.value,
                )
              }
              className="mt-2 border-zinc-200 bg-white text-black focus-visible:ring-violet-200"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-zinc-700">
              Status
              <select
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target
                      .value as TaskStatus,
                  )
                }
                className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              >
                {statuses.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-zinc-700">
              Priority
              <select
                value={priority}
                onChange={(event) =>
                  setPriority(
                    event.target
                      .value as TaskPriority,
                  )
                }
                className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              >
                {priorities.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-zinc-700">
              Assignee
              <select
                value={assigneeId}
                onChange={(event) =>
                  setAssigneeId(event.target.value)
                }
                className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              >
                <option value="">Unassigned</option>
                {assignees.map((assignee) => (
                  <option
                    key={assignee.id}
                    value={assignee.id}
                  >
                    {assignee.name ?? assignee.email}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-zinc-700">
              Due date
              <input
                type="date"
                value={dueDate}
                onChange={(event) =>
                  setDueDate(event.target.value)
                }
                className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-black outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </label>
          </div>

          <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0">
            <button
              type="submit"
              disabled={loading || !task}
              className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
