import React from "react";
import { priorityBadge } from "../lib/utils.js";
import { fmtDateTime } from "../lib/date.js";

export default function TaskRow({ task }) {
  const badge = priorityBadge(task.priority);

  return (
    <div className="stm-taskrow">
      <div className="flex-grow-1">
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <div className="fw-bold">{task.title}</div>
          <span className={`badge ${badge.cls}`}>{badge.label}</span>
          {task.module ? <span className="badge stm-badge-module">{task.module}</span> : null}
          <span className="badge stm-badge-mins">{Number(task.estMinutes ?? 60)}m</span>
        </div>
        <div className="stm-muted small">Due {fmtDateTime(task.dueAt)}</div>
      </div>
    </div>
  );
}