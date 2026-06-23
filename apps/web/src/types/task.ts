export interface TaskUser {
  id: string;
  name?: string | null;
  email: string;
  avatar?: string | null;
}

export interface Task {
  id: string;

  title: string;

  description?: string;

  status:
    | 'TODO'
    | 'IN_PROGRESS'
    | 'REVIEW'
    | 'COMPLETED';

  priority:
    | 'LOW'
    | 'MEDIUM'
    | 'HIGH'
    | 'URGENT';

  createdAt: string;

  updatedAt: string;

  dueDate?: string | null;

  workspaceId: string;

  creatorId: string;

  assigneeId?: string | null;

  creator?: TaskUser;

  assignee?: TaskUser | null;
}
