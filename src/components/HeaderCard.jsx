import React from "react";
import { minutesToHhMm } from "../lib/date.js";

export default function HeaderCard({
  weekSessionsMinutes,
  weeklyGoalMinutes,
  goalPct,
  settings,
  setSettings,
  resetAll,
}) {
  return (
    <div className="stm-card p-3 p-md-4 mb-3">
      <div className="row g-3 align-items-center">
        <div className="col-lg-6">
          <div className="fw-bold fs-5">Weekly progress</div>
          <div className="stm-muted">
            Logged {minutesToHhMm(weekSessionsMinutes)} / {minutesToHhMm(weeklyGoalMinutes)}
          </div>

          <div className="progress stm-progress mt-2">
            <div
              className="progress-bar stm-progress-bar"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        <div className="col-lg-6">
          <div className="d-flex flex-wrap justify-content-lg-end gap-2 align-items-end">
            <div style={{ minWidth: 220 }}>
              <label className="form-label stm-muted fw-bold mb-1">
                Weekly goal (minutes)
              </label>
              <input
                type="number"
                min={60}
                step={30}
                value={settings.weeklyGoalMinutes}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    weeklyGoalMinutes: Number(e.target.value),
                  }))
                }
                className="form-control stm-input"
              />
            </div>

            <div className="fw-bold stm-accent fs-5">{goalPct}%</div>

            <button className="btn stm-btn-ghost" onClick={resetAll}>
              Reset data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}