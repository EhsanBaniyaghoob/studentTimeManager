import React, { useMemo, useState } from "react";
import Card from "./Card.jsx";
import TaskEditor from "./TaskEditor.jsx";
import { prioScore } from "../lib/utils.js";

export default function Tasks({
  tasks,
  addTask,
  updateTask,
  deleteTask,
  plannedMaps,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}) {
  const [draft, setDraft] = useState({
    title: "",
    module: "",
    priority: "med",
    estMinutes: 60,
    dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
  });

  // search/filter/sort
  const [query, setQuery] = useState("");
  const [filterModule, setFilterModule] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("active");
  const [sortBy, setSortBy] = useState("due");

  const modules = useMemo(() => {
    const set = new Set(tasks.map((t) => (t.module || "").trim()).filter(Boolean));
    return ["all", ...Array.from(set).sort()];
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        const q = query.trim().toLowerCase();
        if (q) {
          const hay = `${t.title} ${t.module}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (filterModule !== "all" && (t.module || "") !== filterModule) return false;
        if (filterPriority !== "all" && t.priority !== filterPriority) return false;
        if (filterStatus === "active" && t.completed) return false;
        if (filterStatus === "completed" && !t.completed) return false;
        return true;
      })
      .slice()
      .sort((a, b) => {
        if (sortBy === "due") return new Date(a.dueAt) - new Date(b.dueAt);
        if (sortBy === "priority") return prioScore(b.priority) - prioScore(a.priority);
        return 0;
      });
  }, [tasks, query, filterModule, filterPriority, filterStatus, sortBy]);

  return (
    <div className="row g-3">
      <div className="col-lg-5">
        <Card title="Add a task">
          <div className="d-grid gap-2">
            <div>
              <label className="form-label stm-muted fw-bold mb-1">Title</label>
              <input
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="e.g., Complete report"
                className="form-control stm-input"
              />
            </div>

            <div>
              <label className="form-label stm-muted fw-bold mb-1">Module</label>
              <input
                value={draft.module}
                onChange={(e) => setDraft((d) => ({ ...d, module: e.target.value }))}
                placeholder="e.g., Software Architecture"
                className="form-control stm-input"
              />
            </div>

            <div className="row g-2">
              <div className="col-6">
                <label className="form-label stm-muted fw-bold mb-1">Priority</label>
                <select
                  value={draft.priority}
                  onChange={(e) => setDraft((d) => ({ ...d, priority: e.target.value }))}
                  className="form-select stm-select"
                >
                  <option value="low">Low</option>
                  <option value="med">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="col-6">
                <label className="form-label stm-muted fw-bold mb-1">Due date/time</label>
                <input
                  type="datetime-local"
                  value={draft.dueAt}
                  onChange={(e) => setDraft((d) => ({ ...d, dueAt: e.target.value }))}
                  className="form-control stm-input"
                />
              </div>
            </div>

            <div>
              <label className="form-label stm-muted fw-bold mb-1">Estimated minutes</label>
              <input
                type="number"
                min={10}
                step={5}
                value={draft.estMinutes}
                onChange={(e) => setDraft((d) => ({ ...d, estMinutes: e.target.value }))}
                className="form-control stm-input"
              />
            </div>

            <button
              className="btn stm-btn-primary"
              onClick={() => {
                if (!draft.title.trim()) return alert("Please enter a task title.");
                addTask({
                  title: draft.title.trim(),
                  module: draft.module.trim(),
                  priority: draft.priority,
                  estMinutes: Number(draft.estMinutes || 60),
                  dueAt: new Date(draft.dueAt).toISOString(),
                  subtasks: [],
                });
                setDraft((d) => ({ ...d, title: "", module: "" }));
              }}
            >
              Add task
            </button>

            <div className="stm-muted small">
              Tip: if a task has subtasks, you’ll plan *subtasks* in Planner.
            </div>
          </div>
        </Card>
      </div>

      <div className="col-lg-7">
        <Card title={`All tasks (${filteredTasks.length})`}>
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks…"
                className="form-control stm-input"
              />
            </div>

            <div className="col-md-2">
              <select value={filterModule} onChange={(e) => setFilterModule(e.target.value)} className="form-select stm-select">
                {modules.map((m) => (
                  <option key={m} value={m}>
                    {m === "all" ? "All modules" : m}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-2">
              <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="form-select stm-select">
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="med">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="col-md-2">
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="form-select stm-select">
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="all">All</option>
              </select>
            </div>

            <div className="col-md-2">
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="form-select stm-select">
                <option value="due">Sort: Due</option>
                <option value="priority">Sort: Priority</option>
              </select>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="stm-muted">No tasks match your filters.</div>
          ) : (
            <div className="d-grid gap-2">
              {filteredTasks.map((t) => {
                const planned = plannedMaps.taskMap.get(t.id) ?? 0;
                const est = Number(t.estMinutes ?? 60);
                const left = Math.max(0, est - planned);

                return (
                  <TaskEditor
                    key={t.id}
                    task={t}
                    planned={planned}
                    left={left}
                    onToggle={() => updateTask(t.id, { completed: !t.completed })}
                    onDelete={() => deleteTask(t.id)}
                    onSave={(patch) => updateTask(t.id, patch)}
                    onAddSubtask={(title) => onAddSubtask(t.id, title)}
                    onToggleSubtask={(subId) => onToggleSubtask(t.id, subId)}
                    onDeleteSubtask={(subId) => onDeleteSubtask(t.id, subId)}
                  />
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}