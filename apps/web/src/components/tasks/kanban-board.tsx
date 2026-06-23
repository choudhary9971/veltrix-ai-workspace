"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  useEffect,
  useState,
} from "react";
import { Plus } from "lucide-react";

import api from "@/lib/axios";

import type { Task, TaskUser } from "@/types/task";

import KanbanColumn from "./kanban-column";
import TaskCard from "./task-card";
import CreateTaskModal from "./create-task-modal";
import EditTaskModal from "./edit-task-modal";

type CreateTaskPayload = {
  title: string;
  description?: string;
  status: Task["status"];
  priority: Task["priority"];
  assigneeId?: string;
  dueDate?: string;
};

type UpdateTaskPayload = Partial<
  Omit<CreateTaskPayload, "assigneeId" | "dueDate">
> & {
  assigneeId?: string | null;
  dueDate?: string | null;
};
type TaskStatus = Task["status"];

type Props = {
  createTaskRequest?: number;
  showCreateButton?: boolean;
};

const columns: Array<{
  title: string;
  status: TaskStatus;
}> = [
  {
    title: "Todo",
    status: "TODO",
  },
  {
    title: "In Progress",
    status: "IN_PROGRESS",
  },
  {
    title: "Review",
    status: "REVIEW",
  },
  {
    title: "Completed",
    status: "COMPLETED",
  },
];

const statuses = columns.map(
  (column) => column.status,
);

function isTaskStatus(
  value: unknown,
): value is TaskStatus {
  return statuses.includes(value as TaskStatus);
}

function placeTaskAtTopOfStatus(
  tasks: Task[],
  taskId: string,
  status: TaskStatus,
  replacement?: Task,
) {
  const movingTask = tasks.find(
    (task) => task.id === taskId,
  );

  if (!movingTask) {
    return tasks;
  }

  const nextTask = {
    ...movingTask,
    ...replacement,
    status,
  };
  const remainingTasks = tasks.filter(
    (task) => task.id !== taskId,
  );
  const targetIndex =
    remainingTasks.findIndex(
      (task) => task.status === status,
    );

  if (targetIndex === -1) {
    return [nextTask, ...remainingTasks];
  }

  return [
    ...remainingTasks.slice(0, targetIndex),
    nextTask,
    ...remainingTasks.slice(targetIndex),
  ];
}

export default function KanbanBoard({
  createTaskRequest = 0,
  showCreateButton = true,
}: Props) {
  const [tasks, setTasks] =
    useState<Task[]>([]);
  const [assignees, setAssignees] =
    useState<TaskUser[]>([]);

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
  const [
    activeTask,
    setActiveTask,
  ] = useState<Task | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  );

  async function fetchTasks() {
    try {
      setError("");
      const response =
        await api.get("/tasks");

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

  async function fetchAssignees() {
    try {
      const response = await api.get<TaskUser[]>("/users/workspace-members");

      setAssignees(response.data);
    } catch (error) {
      console.error(error);
    }
  }

  async function createTask(
    payload: CreateTaskPayload,
  ) {
    await api.post<Task>("/tasks", payload);
    await fetchTasks();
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

  function handleDragStart(
    event: DragStartEvent,
  ) {
    const task = tasks.find(
      (item) =>
        item.id === String(event.active.id),
    );

    setActiveTask(task ?? null);
  }

  async function moveTaskToStatus(
    taskId: string,
    status: TaskStatus,
  ) {
    const task = tasks.find(
      (item) => item.id === taskId,
    );

    if (!task || task.status === status) {
      return;
    }

    const previousTasks = tasks;

    setError("");
    setTasks((prev) =>
      placeTaskAtTopOfStatus(
        prev,
        taskId,
        status,
      ),
    );

    try {
      const response = await api.patch<Task>(
        `/tasks/${taskId}`,
        {
          status,
        },
      );

      setTasks((prev) =>
        placeTaskAtTopOfStatus(
          prev,
          taskId,
          status,
          response.data,
        ),
      );
    } catch (error) {
      console.error(error);
      setTasks(previousTasks);
      setError(
        "Could not move task. Your board was restored."
      );
    }
  }

  function handleDragEnd(
    event: DragEndEvent,
  ) {
    const { active, over } = event;

    setActiveTask(null);

    if (!over || !isTaskStatus(over.id)) {
      return;
    }

    void moveTaskToStatus(
      String(active.id),
      over.id,
    );
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTasks();
    void fetchAssignees();
  }, []);

  useEffect(() => {
    if (!createTaskRequest) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCreateModalOpen(true);
  }, [createTaskRequest]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/60 bg-white/70 py-16 text-center text-sm text-zinc-500 shadow-lg shadow-violet-950/5 backdrop-blur-2xl">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
            {error}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">
            {tasks.length} total tasks across
            the active workspace
          </p>
        )}

        {showCreateButton && (
          <button
            type="button"
            onClick={() =>
              setCreateModalOpen(true)
            }
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Create task
          </button>
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() =>
          setActiveTask(null)
        }
      >
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <div className="grid min-w-[960px] grid-cols-4 gap-4 xl:min-w-0">
            {columns.map((column) => (
              <KanbanColumn
                key={column.status}
                title={column.title}
                status={column.status}
                tasks={tasks.filter(
                  (task) =>
                    task.status === column.status,
                )}
                onDelete={deleteTask}
                onEdit={editTask}
              />
            ))}
          </div>
        </div>

        <DragOverlay
          adjustScale={false}
          dropAnimation={null}
        >
          {activeTask ? (
            <div className="w-[260px]">
              <TaskCard
                task={activeTask}
                dragOverlay
                onDelete={deleteTask}
                onEdit={editTask}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <CreateTaskModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onCreate={createTask}
        assignees={assignees}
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
        assignees={assignees}
      />
    </div>
  );
}
