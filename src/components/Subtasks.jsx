import React, { useState } from "react";

export default function Subtasks({ subtasks, onAdd, onToggle, onDelete }) {
  const [draft, setDraft] = useState("");
  const doneCount = subtasks.filter((s) => s.done).length;

  return (
    <div className="stm-subcard">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <div className="fw-bold">Subtasks</div>
        <div className="stm-muted small fw-bold">
          {doneCount}/{subtasks.length} completed
        </div>
      </div>

      <div className="d-flex gap-2 mb-3">
        <input
          className="form-control stm-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a subtask (e.g., Write introduction)"
        />
        <button
          className="btn stm-btn-primary"
          onClick={() => {
            onAdd(draft);
            setDraft("");
          }}
        >
          Add
        </button>
      </div>

      {subtasks.length === 0 ? (
        <div className="stm-muted small">No subtasks yet.</div>
      ) : (
        <div className="d-grid gap-2">
          {subtasks.map((st) => (
            <div key={st.id} className="d-flex align-items-center justify-content-between gap-2">
              <label className="d-flex align-items-center gap-2 flex-grow-1 m-0">
                <input type="checkbox" checked={!!st.done} onChange={() => onToggle(st.id)} />
                <span className={st.done ? "text-decoration-line-through stm-muted" : ""}>
                  {st.title}
                </span>
              </label>

              <button className="btn btn-sm stm-btn-danger" onClick={() => onDelete(st.id)}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}