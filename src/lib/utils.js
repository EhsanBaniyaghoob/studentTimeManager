export const LS_KEY = "stm_v3";

export function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

export function prioScore(p) {
  if (p === "high") return 3;
  if (p === "med") return 2;
  return 1;
}

export function priorityBadge(p) {
  switch (p) {
    case "high":
      return { label: "High", cls: "stm-badge-high" };
    case "med":
      return { label: "Med", cls: "stm-badge-med" };
    default:
      return { label: "Low", cls: "stm-badge-low" };
  }
}

export function dayKeyFromISO(isoDay) {
  const d = new Date(isoDay + "T00:00:00");
  const map = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return map[d.getDay()];
}

export function subKey(taskId, subtaskId) {
  return `${taskId}:${subtaskId}`;
}

export function normalizeTask(t) {
  return {
    ...t,
    estMinutes: Number(t.estMinutes ?? 60),
    subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
  };
}

export function getTaskById(tasks, taskId) {
  return tasks.find((t) => t.id === taskId);
}

export function getSubtaskTitle(task, subtaskId) {
  const st = (task?.subtasks ?? []).find((s) => s.id === subtaskId);
  return st?.title ?? "Subtask";
}

export function computePlannedMaps(plans) {
  const taskMap = new Map();
  const subMap = new Map();

  for (const p of plans) {
    taskMap.set(p.taskId, (taskMap.get(p.taskId) ?? 0) + Number(p.minutes || 0));

    if (p.targetType === "subtask") {
      const k = subKey(p.taskId, p.subtaskId);
      subMap.set(k, (subMap.get(k) ?? 0) + Number(p.minutes || 0));
    }
  }

  return { taskMap, subMap };
}

export function prettyMs(ms) {
  if (ms <= 0) return "Due now";
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m} min`;
  return `${h}h ${m}m`;
}