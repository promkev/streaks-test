import { Task, StreakData, UserStats } from '../types';

/**
 * Checks if a task is considered active based on its properties
 * A task is active if isActive is true and it was created within the last 24 hours
 * or if it has been completed today
 */
export function isActiveTask(task: Task, now: Date = new Date()): boolean {
  if (!task.isActive) {
    return false;
  }

  const createdAt = new Date(task.createdAt);
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Task is active if created in the last 24 hours or completed today
  if (createdAt >= twentyFourHoursAgo) {
    return true;
  }

  if (task.completed && task.completedAt) {
    const completedAt = new Date(task.completedAt);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return completedAt >= startOfToday;
  }

  return false;
}

/**
 * Calculates various streak metrics for habit tracking
 */
export function calculateStreak(
  tasks: Task[],
  now: Date = new Date()
): StreakData {
  if (!tasks || tasks.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
      totalCompletions: 0,
    };
  }

  // Filter completed tasks and sort by completion date (newest first)
  const completedTasks = tasks
    .filter((task) => task.completed && task.completedAt)
    .sort((a, b) => {
      const dateA = new Date(a.completedAt!).getTime();
      const dateB = new Date(b.completedAt!).getTime();
      return dateB - dateA;
    });

  if (completedTasks.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
      totalCompletions: 0,
    };
  }

  const totalCompletions = completedTasks.length;
  const lastCompletedDate = completedTasks[0].completedAt || null;

  // Calculate current streak
  let currentStreak = 0;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let checkDate = new Date(startOfToday);

  // Check if completed today or yesterday to start the streak
  const mostRecentCompletion = new Date(completedTasks[0].completedAt!);
  const mostRecentDate = new Date(
    mostRecentCompletion.getFullYear(),
    mostRecentCompletion.getMonth(),
    mostRecentCompletion.getDate()
  );

  const daysSinceLastCompletion = Math.floor(
    (startOfToday.getTime() - mostRecentDate.getTime()) / (24 * 60 * 60 * 1000)
  );

  // If more than 1 day has passed, streak is broken
  if (daysSinceLastCompletion > 1) {
    currentStreak = 0;
  } else {
    // Count consecutive days
    for (let i = 0; i < completedTasks.length; i++) {
      const completionDate = new Date(completedTasks[i].completedAt!);
      const completionDay = new Date(
        completionDate.getFullYear(),
        completionDate.getMonth(),
        completionDate.getDate()
      );

      const expectedDay = new Date(checkDate);
      expectedDay.setDate(expectedDay.getDate() - i);

      if (completionDay.getTime() === expectedDay.getTime()) {
        currentStreak++;
      } else if (i === 0 && completionDay.getTime() === checkDate.getTime()) {
        // Completed today counts
        currentStreak++;
      } else {
        break;
      }
    }
  }

  // Calculate longest streak
  let longestStreak = 0;
  let tempStreak = 0;
  let previousDate: Date | null = null;

  for (const task of completedTasks) {
    const completionDate = new Date(task.completedAt!);
    const completionDay = new Date(
      completionDate.getFullYear(),
      completionDate.getMonth(),
      completionDate.getDate()
    );

    if (previousDate === null) {
      tempStreak = 1;
    } else {
      const daysDiff = Math.floor(
        (previousDate.getTime() - completionDay.getTime()) / (24 * 60 * 60 * 1000)
      );

      if (daysDiff === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }

    if (tempStreak > longestStreak) {
      longestStreak = tempStreak;
    }

    previousDate = completionDay;
  }

  // Ensure we count today if completed
  if (daysSinceLastCompletion === 0 && currentStreak === 0) {
    currentStreak = 1;
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    lastCompletedDate,
    totalCompletions,
  };
}

/**
 * Gets the number of tasks completed today
 */
export function getTasksCompletedToday(tasks: Task[], now: Date = new Date()): number {
  if (!tasks || tasks.length === 0) {
    return 0;
  }

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000 - 1);

  return tasks.filter((task) => {
    if (!task.completed || !task.completedAt) {
      return false;
    }

    const completedAt = new Date(task.completedAt);
    return completedAt >= startOfToday && completedAt <= endOfToday;
  }).length;
}

/**
 * Calculates the completion rate as a percentage
 */
export function getCompletionRate(tasks: Task[]): number {
  if (!tasks || tasks.length === 0) {
    return 0;
  }

  const completedCount = tasks.filter((task) => task.completed).length;
  return Math.round((completedCount / tasks.length) * 100);
}

/**
 * Gets user statistics including completion metrics
 */
export function getUserStats(tasks: Task[], now: Date = new Date()): UserStats {
  if (!tasks || tasks.length === 0) {
    return {
      totalTasks: 0,
      completedTasks: 0,
      activeTasks: 0,
      completionRate: 0,
    };
  }

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const activeTasks = tasks.filter((task) => isActiveTask(task, now)).length;
  const completionRate = getCompletionRate(tasks);

  return {
    totalTasks,
    completedTasks,
    activeTasks,
    completionRate,
  };
}

/**
 * Resets a task's streak if it hasn't been completed in the specified days
 */
export function shouldResetStreak(task: Task, daysThreshold: number = 1, now: Date = new Date()): boolean {
  if (!task.completed || !task.completedAt) {
    return true;
  }

  const completedAt = new Date(task.completedAt);
  const daysSinceCompletion = Math.floor(
    (now.getTime() - completedAt.getTime()) / (24 * 60 * 60 * 1000)
  );

  return daysSinceCompletion > daysThreshold;
}

/**
 * Formats streak data for display
 */
export function formatStreakData(streakData: StreakData): string {
  if (streakData.currentStreak === 0 && streakData.totalCompletions === 0) {
    return 'No streaks yet. Complete your first task!';
  }

  const parts: string[] = [];

  if (streakData.currentStreak > 0) {
    parts.push(`Current streak: ${streakData.currentStreak} day${streakData.currentStreak !== 1 ? 's' : ''}`);
  }

  if (streakData.longestStreak > 0) {
    parts.push(`Longest streak: ${streakData.longestStreak} day${streakData.longestStreak !== 1 ? 's' : ''}`);
  }

  parts.push(`Total completions: ${streakData.totalCompletions}`);

  return parts.join(' | ');
}
