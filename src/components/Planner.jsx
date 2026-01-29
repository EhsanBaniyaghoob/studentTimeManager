// src/components/Planner.jsx
import React, { useMemo, useState } from "react";
import Card from "./Card.jsx";
import { dayKeyFromISO, getSubtaskTitle } from "../lib/utils.js";
import { prettyDay, fmtDateTime } from "../lib/date.js";
import { autoPlanWeekSplitSubtasks } from "../lib/planning.js";

export default function Planner({ uid, weekDays, tasks, plans, setPlans, plannedMaps, settings, setSettings }) {
  const activeTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);

  const plansThisWeek = useMemo(() => {
    const set = new Set(weekDays);
    return plans.filter((p) => set.has(p.dayIso));
  }, [plans, weekDays]);

  const plansByDay = useMemo(() => {
    const map = new Map(weekDays.map((d) => [d, []]));
    for (const p of plansThisWeek) map.get(p.dayIso)?.push(p);
    for (const d of weekDays) map.get(d)?.sort((a, b) => (b.minutes || 0) - (a.minutes || 0));
    return map;
  }, [plansThisWeek, weekDays]);

  const usedByDay = useMemo(() => {
    const used = new Map(weekDays.map((d) => [d, 0]));
    for (const p of plansThisWeek) used.set(p.dayIso, (used.get(p.dayIso) ?? 0) + Number(p.minutes || 0));
    return used;
  }, [plansThisWeek, weekDays]);

  const capacityByDay = useMemo(() => {
    const cap = new Map();
    for (const d of weekDays) {
      const key = dayKeyFromISO(d);
      cap.set(d, settings.dailyCapacity?.[key] ?? 120);
    }
    return cap;
  }, [weekDays, settings.dailyCapacity]);

  // Manual assignment
  const [assignTaskId, setAssignTaskId] = useState("");
  const [assignSubtaskId, setAssignSubtaskId] = useState("");
  const [assignDay, setAssignDay] = useState(weekDays[0] || "");
  const [assignMinutes, setAssignMinutes] = useState(30);

  const selectedTask = useMemo(() => tasks.find((t) => t.id === assignTaskId), [tasks, assignTaskId]);
  const selectableSubtasks = useMemo(() => (selectedTask?.subtasks ?? []).filter((s) => !s.done), [selectedTask]);

  // tasks with remaining time
  const assignableTasks = useMemo(() => {
    return activeTasks
      .slice()
      .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt))
      .map((t) => {
        const est = Number(t.estMinutes ?? 60);
        const planned = plannedMaps.taskMap.get(t.id) ?? 0;
        return { t, left: Math.max(0, est - planned) };
      })
      .filter((x) => x.left > 0);
  }, [activeTasks, plannedMaps.taskMap]);

  // free minutes on selected day
  const dayFree = useMemo(() => {
    const cap = capacityByDay.get(assignDay) ?? 0;
    const used = usedByDay.get(assignDay) ?? 0;
    return Math.max(0, cap - used);
  }, [assignDay, capacityByDay, usedByDay]);

  function addPlan(taskId, dayIso, minutes) {
    const requested = Math.max(5, Math.round(Number(minutes || 0)));
    if (!taskId || !dayIso || requested <= 0) return;

    // 1) cap by day availability (no overbooking)
    const cap = capacityByDay.get(dayIso) ?? 0;
    const used = usedByDay.get(dayIso) ?? 0;
    const free = Math.max(0, cap - used);

    if (free <= 0) {
      alert("No free minutes left for that day. Increase capacity or pick another day.");
      return;
    }

    // 2) cap by task minutes left
    const task = tasks.find((t) => t.id === taskId);
    const est = Number(task?.estMinutes ?? 60);
    const planned = plannedMaps.taskMap.get(taskId) ?? 0;
    const taskLeft = Math.max(0, est - planned);

    if (taskLeft <= 0) {
      alert("This task is already fully planned.");
      return;
    }

    // 3) final minutes cannot exceed either free or taskLeft
    const mins = Math.min(requested, free, taskLeft);

    const unfinishedSubs = (task?.subtasks ?? []).filter((s) => !s.done);

    if (unfinishedSubs.length > 0) {
      if (!assignSubtaskId) return alert("Select a subtask to plan.");
      setPlans((prev) => [
        ...prev,
        { id: uid(), dayIso, minutes: mins, targetType: "subtask", taskId, subtaskId: assignSubtaskId },
      ]);
    } else {
      setPlans((prev) => [
        ...prev,
        { id: uid(), dayIso, minutes: mins, targetType: "task", taskId },
      ]);
    }

    if (mins < requested) {
      alert(`Only ${mins} minutes were added due to availability or remaining task time.`);
    }
  }

  function removePlan(planId) {
    setPlans((prev) => prev.filter((p) => p.id !== planId));
  }

  function clearWeekPlans() {
    if (!confirm("Clear all planned blocks for this week?")) return;
    const weekSet = new Set(weekDays);
    setPlans((prev) => prev.filter((p) => !weekSet.has(p.dayIso)));
  }

  return (
    <div className="row g-3">
      <div className="col-lg-6">
        <Card
          title="Planning tools"
          action={
            <div className="d-flex gap-2 flex-wrap">
              <button
                className="btn btn-sm stm-btn-primary"
                onClick={() => {
                  const newPlans = autoPlanWeekSplitSubtasks({
                    uid,
                    tasks,
                    weekDays,
                    settings,
                    existingPlans: plansThisWeek,
                  });

                  // If nothing got planned, tell the user why
                  if (newPlans.length === 0) {
                    alert("Nothing to plan. Either everything is planned, or there is no free capacity this week.");
                    return;
                  }

                  setPlans((prev) => [...prev, ...newPlans]);
                }}
              >
                Auto-plan this week
              </button>

              <button className="btn btn-sm stm-btn-ghost" onClick={clearWeekPlans}>
                Clear week
              </button>
            </div>
          }
        >
          <div className="stm-subcard mb-3">
            <div className="fw-bold mb-2">Daily capacity (minutes)</div>

            <div className="row g-2">
              {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((k) => (
                <div className="col-6 col-md-3 col-lg-4" key={k}>
                  <label className="form-label stm-muted fw-bold mb-1 text-uppercase">{k}</label>
                  <input
                    type="number"
                    min={0}
                    step={15}
                    value={settings.dailyCapacity?.[k] ?? 0}
                    onChange={(e) => {
                      const v = Math.max(0, Number(e.target.value));
                      setSettings((s) => ({
                        ...s,
                        dailyCapacity: { ...s.dailyCapacity, [k]: v },
                      }));
                    }}
                    className="form-control stm-input"
                  />
                </div>
              ))}
            </div>

            <div className="stm-muted small mt-2">
              Planning will never exceed your capacity.
            </div>
          </div>

          <div className="stm-subcard">
            <div className="fw-bold mb-2">Manual assignment (no overbooking)</div>

            {assignableTasks.length === 0 ? (
              <div className="stm-muted small">All tasks are fully planned, or you have no active tasks.</div>
            ) : (
              <>
                <div className="row g-2">
                  <div className="col-12">
                    <label className="form-label stm-muted fw-bold mb-1">Task</label>
                    <select
                      value={assignTaskId}
                      onChange={(e) => {
                        setAssignTaskId(e.target.value);
                        setAssignSubtaskId("");
                      }}
                      className="form-select stm-select"
                    >
                      <option value="">Select task…</option>
                      {assignableTasks.map(({ t, left }) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({left}m left)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTask && selectableSubtasks.length > 0 ? (
                    <div className="col-12">
                      <label className="form-label stm-muted fw-bold mb-1">Subtask</label>
                      <select
                        value={assignSubtaskId}
                        onChange={(e) => setAssignSubtaskId(e.target.value)}
                        className="form-select stm-select"
                      >
                        <option value="">Select subtask…</option>
                        {selectableSubtasks.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.title}
                          </option>
                        ))}
                      </select>
                      <div className="stm-muted small mt-1">
                        This task has subtasks — planning tracks time per section.
                      </div>
                    </div>
                  ) : null}

                  <div className="col-6">
                    <label className="form-label stm-muted fw-bold mb-1">Day</label>
                    <select
                      value={assignDay}
                      onChange={(e) => setAssignDay(e.target.value)}
                      className="form-select stm-select"
                    >
                      {weekDays.map((d) => (
                        <option key={d} value={d}>
                          {prettyDay(d)}
                        </option>
                      ))}
                    </select>
                    <div className="stm-muted small mt-1">Free: {dayFree} min</div>
                  </div>

                  <div className="col-6">
                    <label className="form-label stm-muted fw-bold mb-1">Minutes</label>
                    <input
                      type="number"
                      min={5}
                      step={5}
                      value={assignMinutes}
                      onChange={(e) => setAssignMinutes(Number(e.target.value))}
                      className="form-control stm-input"
                    />
                  </div>
                </div>

                <div className="d-flex gap-2 flex-wrap mt-2">
                  <button
                    className="btn stm-btn-primary"
                    onClick={() => {
                      if (!assignTaskId) return alert("Choose a task first.");
                      addPlan(assignTaskId, assignDay, assignMinutes);
                    }}
                  >
                    Add block
                  </button>

                  <button
                    className="btn stm-btn-ghost"
                    onClick={() => {
                      setAssignTaskId("");
                      setAssignSubtaskId("");
                    }}
                  >
                    Clear selection
                  </button>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      <div className="col-lg-6">
        <Card title="This week plan">
          <div className="d-grid gap-2">
            {weekDays.map((d) => {
              const used = usedByDay.get(d) ?? 0;
              const cap = capacityByDay.get(d) ?? 0;
              const pct = cap <= 0 ? 0 : Math.min(100, Math.round((used / cap) * 100));

              return (
                <div key={d} className="stm-subcard">
                  <div className="d-flex justify-content-between align-items-baseline gap-2">
                    <div className="fw-bold">{prettyDay(d)}</div>
                    <div className="stm-muted small fw-bold">
                      {used} / {cap} min ({pct}%)
                    </div>
                  </div>

                  <div className="progress stm-progress mt-2 mb-3">
                    <div className="progress-bar stm-progress-bar" style={{ width: `${pct}%` }} />
                  </div>

                  {plansByDay.get(d)?.length === 0 ? (
                    <div className="stm-muted small">No blocks planned.</div>
                  ) : (
                    <div className="d-grid gap-2">
                      {plansByDay.get(d).map((p) => {
                        const t = tasks.find((x) => x.id === p.taskId);
                        if (!t || t.completed) return null;

                        const title =
                          p.targetType === "subtask"
                            ? `${t.title} — ${getSubtaskTitle(t, p.subtaskId)}`
                            : t.title;

                        return (
                          <div key={p.id} className="stm-taskrow">
                            <div className="flex-grow-1">
                              <div className="d-flex flex-wrap gap-2 align-items-center">
                                <div className="fw-bold">{title}</div>
                                {t.module ? <span className="badge stm-badge-module">{t.module}</span> : null}
                                <span className="badge stm-badge-mins">{p.minutes}m</span>
                                <span className="badge stm-badge-mins">
                                  {p.targetType === "subtask" ? "Subtask" : "Task"}
                                </span>
                              </div>

                              <div className="stm-muted small">Due {fmtDateTime(t.dueAt)}</div>
                            </div>

                            <button className="btn btn-sm stm-btn-ghost" onClick={() => removePlan(p.id)}>
                              Remove
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}