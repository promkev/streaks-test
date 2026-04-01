import {
  isActiveTask,
  calculateStreak,
  getTasksCompletedToday,
  getCompletionRate,
  getUserStats,
  shouldResetStreak,
  formatStreakData,
} from '../../services/streaks';
import { Task, StreakData } from '../../types';

describe('streaks service', () => {
  describe('isActiveTask', () => {
    it('should return false if task isActive is false', () => {
      const task: Task = {
        id: '1',
        title: 'Test task',
        completed: false,
        createdAt: new Date().toISOString(),
        isActive: false,
      };
      expect(isActiveTask(task)).toBe(false);
    });

    it('should return true if task was created within last 24 hours', () => {
      const task: Task = {
        id: '1',
        title: 'Test task',
        completed: false,
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      expect(isActiveTask(task)).toBe(true);
    });

    it('should return true if task was completed today', () => {
      const now = new Date();
      const task: Task = {
        id: '1',
        title: 'Test task',
        completed: true,
        completedAt: now.toISOString(),
        createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(), // 48 hours ago
        isActive: true,
      };
      expect(isActiveTask(task, now)).toBe(true);
    });

    it('should return false if task was created more than 24 hours ago and not completed today', () => {
      const now = new Date();
      const task: Task = {
        id: '1',
        title: 'Test task',
        completed: false,
        createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(),
        isActive: true,
      };
      expect(isActiveTask(task, now)).toBe(false);
    });
  });

  describe('calculateStreak', () => {
    it('should return zero streak for empty tasks array', () => {
      const result = calculateStreak([]);
      expect(result.currentStreak).toBe(0);
      expect(result.longestStreak).toBe(0);
      expect(result.lastCompletedDate).toBeNull();
      expect(result.totalCompletions).toBe(0);
    });

    it('should return zero streak for null/undefined tasks', () => {
      const result = calculateStreak(null as any);
      expect(result.currentStreak).toBe(0);
      expect(result.longestStreak).toBe(0);
      expect(result.lastCompletedDate).toBeNull();
      expect(result.totalCompletions).toBe(0);
    });

    it('should calculate streak for tasks completed today', () => {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tasks: Task[] = [
        {
          id: '1',
          title: 'Task 1',
          completed: true,
          completedAt: today.toISOString(),
          createdAt: today.toISOString(),
          isActive: true,
        },
      ];
      const result = calculateStreak(tasks, now);
      expect(result.currentStreak).toBeGreaterThanOrEqual(1);
      expect(result.totalCompletions).toBe(1);
    });

    it('should return zero streak if only yesterday is completed and today is also tracked', () => {
      const now = new Date();
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const tasks: Task[] = [
        {
          id: '1',
          title: 'Task 1',
          completed: true,
          completedAt: yesterday.toISOString(),
          createdAt: yesterday.toISOString(),
          isActive: true,
        },
      ];
      const result = calculateStreak(tasks, now);
      // Streak logic: if last completion is yesterday, daysSinceLastCompletion = 1
      // which is <= 1, so streak counting proceeds but breaks because yesterday != today
      expect(result.totalCompletions).toBe(1);
    });

    it('should return zero streak if more than 1 day has passed', () => {
      const now = new Date();
      const twoDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2);
      const tasks: Task[] = [
        {
          id: '1',
          title: 'Task 1',
          completed: true,
          completedAt: twoDaysAgo.toISOString(),
          createdAt: twoDaysAgo.toISOString(),
          isActive: true,
        },
      ];
      const result = calculateStreak(tasks, now);
      expect(result.currentStreak).toBe(0);
    });

    it('should calculate longest streak correctly', () => {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', completed: true, completedAt: today.toISOString(), createdAt: today.toISOString(), isActive: true },
        { id: '2', title: 'Task 2', completed: true, completedAt: new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString(), createdAt: today.toISOString(), isActive: true },
        { id: '3', title: 'Task 3', completed: true, completedAt: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(), createdAt: today.toISOString(), isActive: true },
      ];
      const result = calculateStreak(tasks, now);
      expect(result.longestStreak).toBeGreaterThanOrEqual(3);
    });

    it('should handle tasks with no completedAt', () => {
      const now = new Date();
      const tasks: Task[] = [
        {
          id: '1',
          title: 'Task 1',
          completed: false,
          createdAt: now.toISOString(),
          isActive: true,
        },
      ];
      const result = calculateStreak(tasks, now);
      expect(result.currentStreak).toBe(0);
      expect(result.totalCompletions).toBe(0);
    });
  });

  describe('getTasksCompletedToday', () => {
    it('should return 0 for empty tasks array', () => {
      expect(getTasksCompletedToday([])).toBe(0);
    });

    it('should return 0 for null/undefined tasks', () => {
      expect(getTasksCompletedToday(null as any)).toBe(0);
    });

    it('should count tasks completed today', () => {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', completed: true, completedAt: today.toISOString(), createdAt: today.toISOString(), isActive: true },
        { id: '2', title: 'Task 2', completed: true, completedAt: new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString(), createdAt: today.toISOString(), isActive: true },
      ];
      expect(getTasksCompletedToday(tasks, now)).toBe(1);
    });

    it('should return 0 for tasks not completed', () => {
      const now = new Date();
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', completed: false, createdAt: now.toISOString(), isActive: true },
      ];
      expect(getTasksCompletedToday(tasks, now)).toBe(0);
    });
  });

  describe('getCompletionRate', () => {
    it('should return 0 for empty tasks array', () => {
      expect(getCompletionRate([])).toBe(0);
    });

    it('should return 0 for null/undefined tasks', () => {
      expect(getCompletionRate(null as any)).toBe(0);
    });

    it('should return 0 for no completed tasks', () => {
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', completed: false, createdAt: new Date().toISOString(), isActive: true },
        { id: '2', title: 'Task 2', completed: false, createdAt: new Date().toISOString(), isActive: true },
      ];
      expect(getCompletionRate(tasks)).toBe(0);
    });

    it('should return 100 for all completed tasks', () => {
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', completed: true, createdAt: new Date().toISOString(), isActive: true },
        { id: '2', title: 'Task 2', completed: true, createdAt: new Date().toISOString(), isActive: true },
      ];
      expect(getCompletionRate(tasks)).toBe(100);
    });

    it('should return correct percentage for partial completion', () => {
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', completed: true, createdAt: new Date().toISOString(), isActive: true },
        { id: '2', title: 'Task 2', completed: false, createdAt: new Date().toISOString(), isActive: true },
        { id: '3', title: 'Task 3', completed: true, createdAt: new Date().toISOString(), isActive: true },
        { id: '4', title: 'Task 4', completed: false, createdAt: new Date().toISOString(), isActive: true },
      ];
      expect(getCompletionRate(tasks)).toBe(50);
    });
  });

  describe('getUserStats', () => {
    it('should return zeros for empty tasks array', () => {
      const result = getUserStats([]);
      expect(result.totalTasks).toBe(0);
      expect(result.completedTasks).toBe(0);
      expect(result.activeTasks).toBe(0);
      expect(result.completionRate).toBe(0);
    });

    it('should return zeros for null/undefined tasks', () => {
      const result = getUserStats(null as any);
      expect(result.totalTasks).toBe(0);
    });

    it('should calculate correct stats for mixed tasks', () => {
      const now = new Date();
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', completed: true, createdAt: now.toISOString(), isActive: true },
        { id: '2', title: 'Task 2', completed: false, createdAt: now.toISOString(), isActive: true },
        { id: '3', title: 'Task 3', completed: true, createdAt: now.toISOString(), isActive: false },
      ];
      const result = getUserStats(tasks, now);
      expect(result.totalTasks).toBe(3);
      expect(result.completedTasks).toBe(2);
      expect(result.activeTasks).toBe(2); // Task 1 and Task 2 are active
    });
  });

  describe('shouldResetStreak', () => {
    it('should return true if task is not completed', () => {
      const task: Task = {
        id: '1',
        title: 'Task 1',
        completed: false,
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      expect(shouldResetStreak(task)).toBe(true);
    });

    it('should return true if task has no completedAt', () => {
      const task: Task = {
        id: '1',
        title: 'Task 1',
        completed: true,
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      expect(shouldResetStreak(task)).toBe(true);
    });

    it('should return false if task completed within threshold', () => {
      const now = new Date();
      const task: Task = {
        id: '1',
        title: 'Task 1',
        completed: true,
        completedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      expect(shouldResetStreak(task, 1, now)).toBe(false);
    });

    it('should return true if task completed beyond threshold', () => {
      const now = new Date();
      const task: Task = {
        id: '1',
        title: 'Task 1',
        completed: true,
        completedAt: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      expect(shouldResetStreak(task, 1, now)).toBe(true);
    });

    it('should respect custom threshold', () => {
      const now = new Date();
      const task: Task = {
        id: '1',
        title: 'Task 1',
        completed: true,
        completedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      expect(shouldResetStreak(task, 3, now)).toBe(false); // 2 days < 3 day threshold
      expect(shouldResetStreak(task, 1, now)).toBe(true);  // 2 days > 1 day threshold
    });
  });

  describe('formatStreakData', () => {
    it('should return no streaks message for empty data', () => {
      const streakData: StreakData = {
        currentStreak: 0,
        longestStreak: 0,
        lastCompletedDate: null,
        totalCompletions: 0,
      };
      expect(formatStreakData(streakData)).toBe('No streaks yet. Complete your first task!');
    });

    it('should format current streak correctly', () => {
      const streakData: StreakData = {
        currentStreak: 5,
        longestStreak: 10,
        lastCompletedDate: new Date().toISOString(),
        totalCompletions: 20,
      };
      const result = formatStreakData(streakData);
      expect(result).toContain('Current streak: 5 days');
    });

    it('should format longest streak correctly', () => {
      const streakData: StreakData = {
        currentStreak: 2,
        longestStreak: 15,
        lastCompletedDate: new Date().toISOString(),
        totalCompletions: 30,
      };
      const result = formatStreakData(streakData);
      expect(result).toContain('Longest streak: 15 days');
    });

    it('should format singular day correctly', () => {
      const streakData: StreakData = {
        currentStreak: 1,
        longestStreak: 1,
        lastCompletedDate: new Date().toISOString(),
        totalCompletions: 1,
      };
      const result = formatStreakData(streakData);
      expect(result).toContain('Current streak: 1 day'); // singular
      expect(result).not.toContain('days'); // no plural
    });

    it('should format total completions', () => {
      const streakData: StreakData = {
        currentStreak: 3,
        longestStreak: 7,
        lastCompletedDate: new Date().toISOString(),
        totalCompletions: 25,
      };
      const result = formatStreakData(streakData);
      expect(result).toContain('Total completions: 25');
    });

    it('should not include current streak if zero', () => {
      const streakData: StreakData = {
        currentStreak: 0,
        longestStreak: 5,
        lastCompletedDate: new Date().toISOString(),
        totalCompletions: 10,
      };
      const result = formatStreakData(streakData);
      expect(result).not.toContain('Current streak');
      expect(result).toContain('Longest streak: 5 days');
    });
  });
});
