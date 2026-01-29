import React from "react";

export default function TopNav({ tab, setTab }) {
  const items = [
    { id: "dashboard", label: "Dashboard" },
    { id: "tasks", label: "Tasks" },
    { id: "planner", label: "Planner" },
    { id: "timer", label: "Pomodoro" },
    { id: "stats", label: "Stats" },
  ];

  return (
    <div className="stm-nav">
      <div className="container py-2 d-flex flex-wrap gap-2 align-items-center">
        <div className="fw-bold me-2">Student Time Manager</div>
        <div className="d-flex flex-wrap gap-2">
          {items.map((it) => (
            <button
              key={it.id}
              className={`btn btn-sm ${tab === it.id ? "stm-btn-primary" : "stm-btn-ghost"}`}
              onClick={() => setTab(it.id)}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}