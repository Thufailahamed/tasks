import prisma from '../db/prisma';
import { wsService } from './websocket.service';

const CHECK_INTERVAL_MS = 60 * 60 * 1000; // hourly

function startOfDay(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfTomorrow(): Date {
  const x = new Date();
  x.setDate(x.getDate() + 1);
  x.setHours(23, 59, 59, 999);
  return x;
}

async function checkApproachingDeadlines(): Promise<void> {
  const now = startOfDay();
  const horizon = endOfTomorrow();

  try {
    const tasks = await prisma.task.findMany({
      where: {
        dueDate: { gte: now, lte: horizon },
        status: { not: 'Completed' },
        assigneeId: { not: null },
      },
      select: { id: true, title: true, dueDate: true, assigneeId: true },
    });

    for (const task of tasks) {
      if (!task.assigneeId) continue;

      const marker = `task #${task.id}`;
      const alreadySent = await prisma.notification.findFirst({
        where: {
          userId: task.assigneeId,
          type: 'Deadline',
          message: { contains: marker },
          createdAt: { gte: now },
        },
      });

      if (alreadySent) continue;

      const dueLabel = task.dueDate
        ? task.dueDate.toLocaleDateString(undefined, { dateStyle: 'medium' })
        : 'soon';

      await wsService.createAndSendNotification(
        task.assigneeId,
        `Deadline approaching for ${marker}: "${task.title}" (due ${dueLabel})`,
        'Deadline'
      );
    }

    if (tasks.length > 0) {
      console.log(`[Deadline] Checked ${tasks.length} task(s) with due dates in the next 48h`);
    }
  } catch (error) {
    console.error('[Deadline] Failed to check approaching deadlines:', error);
  }
}

export function startDeadlineScheduler(): void {
  checkApproachingDeadlines();
  setInterval(checkApproachingDeadlines, CHECK_INTERVAL_MS);
  console.log('[Deadline] Scheduler started (hourly checks for tasks due within ~48h)');
}
