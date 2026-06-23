"use client";

import {
  useEffect,
  useState,
} from "react";

import api from "@/lib/axios";

import TaskCard from "./task-card";
import CreateTaskModal from "./create-task-modal";
import EditTaskModal from "./edit-task-modal";

import { Task } from "@/types/task";

type CreateTaskPayload = {
  title: string;
  description?: string;
  status: Task["status"];
  priority: Task["priority"];
};

type UpdateTaskPayload = Partial<CreateTaskPayload>;

export default function TaskList() {
  const [tasks, setTasks] =
    useState<Task[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [
    createModalOpen,
    setCreateModalOpen,
  ] = useState(false);

  const [
    editingTask,
    setEditingTask,
  ] = useState<Task | null>(null);

  async function fetchTasks() {
    try {
      setError("");
      const response =
        await api.get<Task[]>("/tasks");

      setTasks(response.data);
    } catch (error) {
      console.error(error);
      setError(
        "Could not load tasks. Login again if your session expired."
      );
    } finally {
      setLoading(false);
    }
  }

  async function createTask(
    payload: CreateTaskPayload,
  ) {
    const response = await api.post<Task>(
      "/tasks",
      payload,
    );

    setTasks((prev) => [
      response.data,
      ...prev,
    ]);
  }

  async function updateTask(
    id: string,
    payload: UpdateTaskPayload,
  ) {
    const response = await api.patch<Task>(
      `/tasks/${id}`,
      payload,
    );

    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? response.data : task,
      ),
    );
  }

  async function deleteTask(
    id: string,
  ) {
    try {
      await api.delete(`/tasks/${id}`);

      setTasks((prev) =>
        prev.filter(
          (task) => task.id !== id
        )
      );
    } catch (error) {
      console.error(error);
      setError("Could not delete task.");
    }
  }

  function editTask(task: Task) {
    setEditingTask(task);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTasks();
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/60 bg-white/70 py-16 text-center text-sm text-zinc-500 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
        Loading tasks...
      </div>
    );
  }

  const actions = (
    <div className="mb-4 flex justify-end">
      <button
        type="button"
        onClick={() =>
          setCreateModalOpen(true)
        }
        className="rounded-2xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
      >
        Create Task
      </button>
    </div>
  );

  if (!tasks.length) {
    return (
      <div>
        {actions}

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
            {error}
          </div>
        )}

        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-10 text-center shadow-sm backdrop-blur-xl sm:p-14">
          <h3 className="text-lg font-semibold">
            No tasks found
          </h3>

          <p className="mt-2 text-sm text-zinc-500">
            Create your first task to get
            started.
          </p>
        </div>

        <CreateTaskModal
          open={createModalOpen}
          onOpenChange={setCreateModalOpen}
          onCreate={createTask}
        />
      </div>
    );
  }

  return (
    <div>
      {actions}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onDelete={deleteTask}
            onEdit={editTask}
          />
        ))}
      </div>

      <CreateTaskModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onCreate={createTask}
      />

      <EditTaskModal
        task={editingTask}
        open={Boolean(editingTask)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingTask(null);
          }
        }}
        onUpdate={updateTask}
      />
    </div>
  );
}
