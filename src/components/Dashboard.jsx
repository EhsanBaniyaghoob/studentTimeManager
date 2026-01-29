import React from "react";
import Card from "./Card.jsx";
import TaskRow from "./TaskRow.jsx";
import { fmtDateTime } from "../lib/date.js";
import { prettyMs } from "../lib/utils.js";

export default function Dashboard({
  todayPlanned,
  upcomingTasks,
  nextDeadline,
  onGoPlanner,
  onGoTasks,
  onStartTimer,
}) {
  return (
    <div className="row g-3">
      <div className="col-lg-7">
        <Card
          title="Today plan"
          action={
            <button className="btn btn-link p-0 stm-link" onClick={onGoPlanner}>
              Open planner →
            </button>
          }
        >
          {todayPlanned.length === 0 ? (
            <div className="stm-muted">
              No planned study blocks today. Use Planner to assign minutes.
            </div>
          ) : (
            <div className="d-grid gap-2">
              {todayPlanned.map(({ plan, task }) => (
                <div key={plan.id} className="stm-taskrow">
                  <div className="flex-grow-1">
                    <div className="d-flex flex-wrap gap-2 align-items-center">
                      <div className="fw-bold">{task.title}</div>
                      {task.module ? (
                        <span className="badge stm-badge-module">{task.module}</span>
                      ) : null}
                      <span className="badge stm-badge-mins">{plan.minutes}m today</span>
                    </div>
                    <div className="stm-muted small">Due {fmtDateTime(task.dueAt)}</div>
                  </div>

                  <button
                    className="btn btn-sm stm-btn-ghost"
                    onClick={() => onStartTimer(task.id)}
                  >
                    Start
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="mt-3" />

        <Card
          title="Upcoming deadlines"
          action={
            <button className="btn btn-link p-0 stm-link" onClick={onGoTasks}>
              Manage tasks →
            </button>
          }
        >
          {upcomingTasks.length === 0 ? (
            <div className="stm-muted">No upcoming tasks. Add a task to get started.</div>
          ) : (
            <div className="d-grid gap-2">
              {upcomingTasks.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="col-lg-5">
        <Card title="Next deadline">
          {!nextDeadline ? (
            <div className="stm-muted">No deadlines yet.</div>
          ) : (
            <>
              <div className="fw-bold">{nextDeadline.task.title}</div>
              <div className="stm-muted mt-1">Due {fmtDateTime(nextDeadline.task.dueAt)}</div>

              <div className="stm-subcard mt-3">
                <div className="stm-muted fw-bold small">Time remaining</div>
                <div className="fw-bold fs-4">{prettyMs(nextDeadline.ms)}</div>
              </div>
            </>
          )}
        </Card>

        <div className="mt-3" />

        <Card title="Quick tips">
          <ul className="stm-muted mb-0">
            <li>Split big tasks across multiple days in Planner.</li>
            <li>Plan subtasks (sections) for reports and assignments.</li>
            <li>Use Pomodoro to log study time.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}