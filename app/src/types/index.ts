export interface Task {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  isActive: boolean;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  totalCompletions: number;
}

export interface UserStats {
  totalTasks: number;
  completedTasks: number;
  activeTasks: number;
  completionRate: number;
}
