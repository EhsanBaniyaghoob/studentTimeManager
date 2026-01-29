import React, { useEffect, useState } from "react";
import { priorityBadge } from "../lib/utils.js";
import { fmtDateTime } from "../lib/date.js";
import Subtasks from "./Subtasks.jsx";

export default function TaskEditor({
  task,
  planned,
  left,
  onToggle,
  onDelete,
  onSave,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}) {
  const [open, setOpen] = useState(false);
  const badge = priorityBadge(task.priority);

  const [edit, setEdit] = useState({
    title: task.title,
    module: task.module,
    priority: task.priority,
    estMinutes: Number(task.estMinutes ?? 60),
    dueAt: new Date(task.dueAt).toISOString().slice(0, 16),
  });

  useEffect(() => {
    setEdit({
      title: task.title,
      module: task.module,
      priority: task.priority,
      estMinutes: Number(task.estMinutes ?? 60),
      dueAt: new Date(task.dueAt).toISOString().slice(0, 16),
    });
  }, [task.title, task.module, task.priority, task.estMinutes, task.dueAt]);

  const subtasks = task.subtasks ?? [];
  const doneCount = subtasks.filter((s) => s.done).length;

  return (
    <div className="stm-taskedit">
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
        <div>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <div className={`fw-bold ${task.completed ? "text-decoration-line-through" : ""}`}>
              {task.title}
            </div>

            <span className={`badge ${badge.cls}`}>{badge.label}</span>

            {task.module ? <span className="badge stm-badge-module">{task.module}</span> : null}

            <span className="badge stm-badge-mins">{Number(task.estMinutes ?? 60)}m</span>
            <span className="badge stm-badge-mins">{planned}m planned</span>
            <span className="badge stm-badge-mins">{left}m left</span>
            <span className="badge stm-badge-mins">{doneCount}/{subtasks.length} subtasks</span>
          </div>

          <div className="stm-muted small">Due {fmtDateTime(task.dueAt)}</div>
        </div>

        <div className="d-flex gap-2">
          <button className="btn btn-sm stm-btn-ghost" onClick={onToggle}>
            {task.completed ? "Mark active" : "Complete"}
          </button>

          <button className="btn btn-sm stm-btn-ghost" onClick={() => setOpen((o) => !o)}>
            {open ? "Close" : "Edit"}
          </button>

          <button className="btn btn-sm stm-btn-danger" onClick={onDelete}>
            Delete
          </button>
        </div>
      </div>

      {open ? (
        <div className="mt-3 d-grid gap-3">
          <div className="row g-2">
            <div className="col-md-6">
              <label className="form-label stm-muted fw-bold mb-1">Title</label>
              <input
                value={edit.title}
                onChange={(e) => setEdit((x) => ({ ...x, title: e.target.value }))}
                className="form-control stm-input"
              />
            </div>

            <div className="col-md-6">
              <label className="form-label stm-muted fw-bold mb-1">Module</label>
              <input
                value={edit.module}
                onChange={(e) => setEdit((x) => ({ ...x, module: e.target.value }))}
                className="form-control stm-input"
              />
            </div>
          </div>

          <div className="row g-2">
            <div className="col-md-4">
              <label className="form-label stm-muted fw-bold mb-1">Priority</label>
              <select
                value={edit.priority}
                onChange={(e) => setEdit((x) => ({ ...x, priority: e.target.value }))}
                className="form-select stm-select"
              >
                <option value="low">Low</option>
                <option value="med">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label stm-muted fw-bold mb-1">Due date/time</label>
              <input
                type="datetime-local"
                value={edit.dueAt}
                onChange={(e) => setEdit((x) => ({ ...x, dueAt: e.target.value }))}
                className="form-control stm-input"
              />
            </div>

            <div className="col-md-4">
              <label className="form-label stm-muted fw-bold mb-1">Estimated minutes</label>
              <input
                type="number"
                min={10}
                step={5}
                value={edit.estMinutes}
                onChange={(e) => setEdit((x) => ({ ...x, estMinutes: Number(e.target.value) }))}
                className="form-control stm-input"
              />
            </div>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            <button
              className="btn stm-btn-primary"
              onClick={() => {
                onSave({
                  title: edit.title,
                  module: edit.module,
                  priority: edit.priority,
                  estMinutes: Number(edit.estMinutes || 60),
                  dueAt: new Date(edit.dueAt).toISOString(),
                });
                setOpen(false);
              }}
            >
              Save changes
            </button>

            <button
              className="btn stm-btn-ghost"
              onClick={() => {
                setEdit({
                  title: task.title,
                  module: task.module,
                  priority: task.priority,
                  estMinutes: Number(task.estMinutes ?? 60),
                  dueAt: new Date(task.dueAt).toISOString().slice(0, 16),
                });
                setOpen(false);
              }}
            >
              Cancel
            </button>
          </div>

          <Subtasks
            subtasks={subtasks}
            onAdd={onAddSubtask}
            onToggle={onToggleSubtask}
            onDelete={onDeleteSubtask}
          />
        </div>
      ) : null}
    </div>
  );
}