import React, { useMemo } from "react";
import Card from "./Card.jsx";
import { addDays, toISODate, prettyDay } from "../lib/date.js";

export default function Stats({ tasks, sessions, weekStart, weekDays }) {
  const totalTasks = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;

  const byModule = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      const k = t.module || "Unsorted";
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [tasks]);

  const sessionsByDay = useMemo(() => {
    const map = new Map(weekDays.map((d) => [d, 0]));
    const start = new Date(weekStart).getTime();
    const end = addDays(weekStart, 7).getTime();

    for (const s of sessions) {
      const t = new Date(s.startedAt).getTime();
      if (t < start || t >= end) continue;
      const d = toISODate(new Date(s.startedAt));
      if (map.has(d)) map.set(d, (map.get(d) ?? 0) + s.minutes);
    }
    return weekDays.map((d) => ({ day: d, minutes: map.get(d) ?? 0 }));
  }, [sessions, weekDays, weekStart]);

  return (
    <div className="row g-3">
      <div className="col-lg-6">
        <Card title="Tasks overview">
          <div className="d-grid gap-1 stm-muted">
            <div>
              <b className="text-dark">Total tasks:</b> {totalTasks}
            </div>
            <div>
              <b className="text-dark">Completed:</b> {completed}
            </div>
            <div>
              <b className="text-dark">Active:</b> {totalTasks - completed}
            </div>
          </div>
        </Card>
      </div>

      <div className="col-lg-6">
        <Card title="Tasks by module">
          {byModule.length === 0 ? (
            <div className="stm-muted">No tasks.</div>
          ) : (
            <div className="d-grid gap-2">
              {byModule.map(([m, count]) => (
                <div key={m} className="d-flex justify-content-between stm-muted">
                  <span>{m}</span>
                  <b className="text-dark">{count}</b>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="col-12">
        <Card title="Study minutes this week (from Pomodoro logs)">
          <div className="d-grid gap-2">
            {sessionsByDay.map((x) => (
              <div key={x.day} className="row g-2 align-items-center">
                <div className="col-md-3 stm-muted">{prettyDay(x.day)}</div>
                <div className="col-md-7">
                  <div className="progress stm-progress">
                    <div
                      className="progress-bar stm-progress-bar"
                      style={{ width: `${Math.min(100, Math.round((x.minutes / 180) * 100))}%` }}
                    />
                  </div>
                </div>
                <div className="col-md-2 fw-bold">{x.minutes}m</div>
              </div>
            ))}
          </div>

          <div className="stm-muted small mt-2">
            Tip: add charts (Recharts) in a future version for a more visual dashboard.
          </div>
        </Card>
      </div>
    </div>
  );
}