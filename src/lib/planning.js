// src/lib/planning.js
import { prioScore, subKey, dayKeyFromISO } from "./utils.js";

/**
 * Auto-plan that NEVER overbooks.
 * - Plans subtasks when available (unfinished subtasks), otherwise plans the task.
 * - Uses remaining capacity each day; if week is full, leaves work unplanned (no overbooking).
 * - Creates plan entries: { id, dayIso, minutes, targetType, taskId, subtaskId? }
 */
export function autoPlanWeekSplitSubtasks({ uid, tasks, weekDays, settings, existingPlans }) {
  // remaining capacity per day
  const remaining = new Map(
    weekDays.map((dayIso) => {
      const key = dayKeyFromISO(dayIso);
      return [dayIso, settings.dailyCapacity?.[key] ?? 120];
    })
  );

  // subtract already planned minutes (in this week)
  for (const p of existingPlans) {
    if (!remaining.has(p.dayIso)) continue;
    remaining.set(p.dayIso, Math.max(0, (remaining.get(p.dayIso) ?? 0) - Number(p.minutes || 0)));
  }

  // planned minutes per task + per subtask (this week)
  const plannedTask = new Map();
  const plannedSub = new Map();

  for (const p of existingPlans) {
    plannedTask.set(p.taskId, (plannedTask.get(p.taskId) ?? 0) + Number(p.minutes || 0));
    if (p.targetType === "subtask") {
      const k = subKey(p.taskId, p.subtaskId);
      plannedSub.set(k, (plannedSub.get(k) ?? 0) + Number(p.minutes || 0));
    }
  }

  // Build “plan targets”
  // If task has unfinished subtasks => plan subtasks, else plan task.
  const targets = [];

  for (const t of tasks) {
    if (t.completed) continue;

    const est = Number(t.estMinutes ?? 60);
    const planned = plannedTask.get(t.id) ?? 0;
    const taskRemaining = Math.max(0, est - planned);
    if (taskRemaining <= 0) continue;

    const unfinished = (t.subtasks ?? []).filter((s) => !s.done);

    if (unfinished.length > 0) {
      // Allocate remaining time evenly across unfinished subtasks
      const per = Math.max(5, Math.floor(taskRemaining / unfinished.length));

      for (const st of unfinished) {
        const k = subKey(t.id, st.id);
        const stPlanned = plannedSub.get(k) ?? 0;
        const stRemaining = Math.max(0, per - stPlanned);
        if (stRemaining > 0) {
          targets.push({
            targetType: "subtask",
            taskId: t.id,
            subtaskId: st.id,
            dueAt: t.dueAt,
            priority: t.priority,
            remaining: stRemaining,
          });
        }
      }
    } else {
      targets.push({
        targetType: "task",
        taskId: t.id,
        dueAt: t.dueAt,
        priority: t.priority,
        remaining: taskRemaining,
      });
    }
  }

  // Sort by due date then priority
  targets.sort((a, b) => {
    const dueA = new Date(a.dueAt).getTime();
    const dueB = new Date(b.dueAt).getTime();
    if (dueA !== dueB) return dueA - dueB;
    return prioScore(b.priority) - prioScore(a.priority);
  });

  const newPlans = [];

  // Allocate without ever exceeding capacity (no remainder dump)
  for (const target of targets) {
    let minutesLeft = Number(target.remaining || 0);

    for (const dayIso of weekDays) {
      if (minutesLeft <= 0) break;

      const free = remaining.get(dayIso) ?? 0;
      if (free <= 0) continue;

      const alloc = Math.min(free, minutesLeft);

      newPlans.push({
        id: uid(),
        dayIso,
        minutes: alloc,
        targetType: target.targetType,
        taskId: target.taskId,
        subtaskId: target.subtaskId,
      });

      remaining.set(dayIso, free - alloc);
      minutesLeft -= alloc;
    }

    // IMPORTANT: if minutesLeft > 0, we DO NOTHING.
    // That means we ran out of capacity this week and we refuse to overbook.
  }

  return newPlans;
}