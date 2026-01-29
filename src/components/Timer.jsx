import React from "react";
import Card from "./Card.jsx";

export default function Timer({
  tasks,
  timerMode,
  secondsLeft,
  running,
  focusMinutes,
  breakMinutes,
  timerTaskId,
  setTimerTaskId,
  onToggle,
  onReset,
  onSwitchMode,
  onUpdateSettings,
}) {
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="row g-3">
      <div className="col-lg-7">
        <Card title="Pomodoro timer">
          <div className="d-flex gap-2 flex-wrap mb-2">
            <button
              className={`btn btn-sm ${timerMode === "focus" ? "stm-btn-primary" : "stm-btn-ghost"}`}
              onClick={() => onSwitchMode("focus")}
            >
              Focus
            </button>
            <button
              className={`btn btn-sm ${timerMode === "break" ? "stm-btn-primary" : "stm-btn-ghost"}`}
              onClick={() => onSwitchMode("break")}
            >
              Break
            </button>
          </div>

          <div className="stm-timer">
            {mm}:{ss}
          </div>

          <div className="d-flex gap-2 flex-wrap">
            <button className="btn stm-btn-primary" onClick={onToggle}>
              {running ? "Pause" : "Start"}
            </button>
            <button className="btn stm-btn-ghost" onClick={onReset}>
              Reset
            </button>
          </div>

          <div className="mt-3">
            <div className="fw-bold mb-1">Link to a task (optional)</div>
            <select
              value={timerTaskId}
              onChange={(e) => setTimerTaskId(e.target.value)}
              className="form-select stm-select"
            >
              <option value="">No task</option>
              {tasks
                .filter((t) => !t.completed)
                .slice()
                .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </select>
            <div className="stm-muted small mt-2">
              Focus sessions are logged automatically when the timer completes.
            </div>
          </div>
        </Card>
      </div>

      <div className="col-lg-5">
        <Card title="Timer settings">
          <div className="d-grid gap-2">
            <div>
              <label className="form-label stm-muted fw-bold mb-1">Focus minutes</label>
              <input
                type="number"
                min={10}
                max={90}
                value={focusMinutes}
                onChange={(e) => onUpdateSettings({ pomodoroFocus: Number(e.target.value) })}
                className="form-control stm-input"
              />
            </div>

            <div>
              <label className="form-label stm-muted fw-bold mb-1">Break minutes</label>
              <input
                type="number"
                min={3}
                max={30}
                value={breakMinutes}
                onChange={(e) => onUpdateSettings({ pomodoroBreak: Number(e.target.value) })}
                className="form-control stm-input"
              />
            </div>

            <div className="stm-muted small">
              Tip: later you can add a long break every 4 focus sessions.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}