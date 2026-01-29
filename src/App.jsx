// src/App.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";

import TopNav from "./components/TopNav.jsx";
import HeaderCard from "./components/HeaderCard.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Tasks from "./components/Tasks.jsx";
import Planner from "./components/Planner.jsx";
import Timer from "./components/Timer.jsx";
import Stats from "./components/Stats.jsx";

import { uid } from "./lib/utils.js";
import { addDays, startOfWeek, toISODate } from "./lib/date.js";
import { loadState, saveState } from "./lib/storage.js";

const LS_KEY = "stm_v3";

/**
 * App orchestrator
 * - owns global state: tasks, plans, sessions, settings, timer
 * - passes props to feature components
 */
export default function App() {
  const [tab, setTab] = useState("dashboard"); // dashboard | tasks | planner | timer | stats

  const [tasks, setTasks] = useState([]);
  // plan shape:
  // { id, dayIso, minutes, targetType: "task"|"subtask", taskId, subtaskId? }
  const [plans, setPlans] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [settings, setSettings] = useState({
    pomodoroFocus: 25,
    pomodoroBreak: 5,
    weeklyGoalMinutes: 8 * 60,
    dailyCapacity: { mon: 120, tue: 120, wed: 120, thu: 120, fri: 120, sat: 90, sun: 90 },
  });

  // Timer state
  const [timerMode, setTimerMode] = useState("focus"); // focus | break
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(settings.pomodoroFocus * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerTaskId, setTimerTaskId] = useState("");
  const intervalRef = useRef(null);

  // ---- Load state ----
  useEffect(() => {
    const s = loadState(LS_KEY);
    if (s) {
      setTasks((s.tasks ?? []).map(normalizeTask));
      setPlans(s.plans ?? []);
      setSessions(s.sessions ?? []);
      setSettings((prev) => ({ ...prev, ...(s.settings ?? {}) }));
      return;
    }

    // seed
    const now = new Date();
    const seedTasks = [
      {
        id: uid(),
        title: "Prepare tutorial questions",
        module: "Advanced Software Development",
        priority: "med",
        estMinutes: 60,
        dueAt: new Date(addDays(now, 2)).toISOString(),
        completed: false,
        subtasks: [
          { id: uid(), title: "Review last week notes", done: true },
          { id: uid(), title: "Draft 5 questions", done: false },
        ],
      },
      {
        id: uid(),
        title: "Complete report",
        module: "Software Architecture",
        priority: "high",
        estMinutes: 120,
        dueAt: new Date(addDays(now, 4)).toISOString(),
        completed: false,
        subtasks: [
          { id: uid(), title: "Introduction", done: false },
          { id: uid(), title: "Literature review", done: false },
          { id: uid(), title: "Methodology", done: false },
          { id: uid(), title: "Conclusion", done: false },
        ],
      },
      {
        id: uid(),
        title: "Review lecture notes",
        module: "Agile Development",
        priority: "low",
        estMinutes: 45,
        dueAt: new Date(addDays(now, 1)).toISOString(),
        completed: false,
        subtasks: [],
      },
    ];

    setTasks(seedTasks);

    // seed a simple split plan example
    const ws = startOfWeek(now);
    const mon = toISODate(addDays(ws, 0));
    const sat = toISODate(addDays(ws, 5));

    setPlans([
      {
        id: uid(),
        taskId: seedTasks[1].id,
        subtaskId: seedTasks[1].subtasks[0].id,
        targetType: "subtask",
        dayIso: sat,
        minutes: 30,
      },
      {
        id: uid(),
        taskId: seedTasks[1].id,
        subtaskId: seedTasks[1].subtasks[1].id,
        targetType: "subtask",
        dayIso: mon,
        minutes: 30,
      },
    ]);
  }, []);

  // ---- Persist state ----
  useEffect(() => {
    saveState(LS_KEY, { tasks, plans, sessions, settings });
  }, [tasks, plans, sessions, settings]);

  // ---- Week ----
  const weekStart = useMemo(() => startOfWeek(new Date()), []);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => toISODate(addDays(weekStart, i))),
    [weekStart]
  );

  const todayISO = toISODate(new Date());

  // ---- Planned maps (task totals + subtask totals) ----
  const plannedMaps = useMemo(() => {
    const taskMap = new Map();
    const subMap = new Map();

    for (const p of plans) {
      const mins = Number(p.minutes || 0);

      taskMap.set(p.taskId, (taskMap.get(p.taskId) ?? 0) + mins);

      if (p.targetType === "subtask") {
        const key = `${p.taskId}:${p.subtaskId}`;
        subMap.set(key, (subMap.get(key) ?? 0) + mins);
      }
    }

    return { taskMap, subMap };
  }, [plans]);

  // ---- Dashboard derived ----
  const todayPlanned = useMemo(() => {
    const blocks = plans
      .filter((p) => p.dayIso === todayISO)
      .slice()
      .sort((a, b) => (b.minutes || 0) - (a.minutes || 0));

    return blocks
      .map((p) => ({ plan: p, task: tasks.find((t) => t.id === p.taskId) }))
      .filter((x) => x.task && !x.task.completed);
  }, [plans, todayISO, tasks]);

  const upcomingTasks = useMemo(() => {
    const now = Date.now();
    return tasks
      .filter((t) => !t.completed)
      .filter((t) => new Date(t.dueAt).getTime() >= now - 365 * 24 * 60 * 60 * 1000)
      .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt))
      .slice(0, 5);
  }, [tasks]);

  const nextDeadline = useMemo(() => {
    const next = upcomingTasks[0];
    if (!next) return null;
    return { task: next, ms: new Date(next.dueAt).getTime() - Date.now() };
  }, [upcomingTasks]);

  // ---- Sessions aggregation ----
  const weekSessionsMinutes = useMemo(() => {
    const start = new Date(weekStart).getTime();
    const end = addDays(weekStart, 7).getTime();
    return sessions
      .filter((s) => {
        const t = new Date(s.startedAt).getTime();
        return t >= start && t < end;
      })
      .reduce((sum, s) => sum + (s.minutes || 0), 0);
  }, [sessions, weekStart]);

  const goalPct = Math.min(
    100,
    Math.round((weekSessionsMinutes / (settings.weeklyGoalMinutes || 1)) * 100)
  );

  // ---- Timer lifecycle ----
  useEffect(() => {
    if (!timerRunning) {
      const secs =
        (timerMode === "focus" ? settings.pomodoroFocus : settings.pomodoroBreak) * 60;
      setTimerSecondsLeft(secs);
    }
  }, [settings.pomodoroFocus, settings.pomodoroBreak, timerMode, timerRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    intervalRef.current = setInterval(() => setTimerSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, [timerRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    if (timerSecondsLeft > 0) return;

    setTimerRunning(false);

    if (timerMode === "focus") {
      const minutes = settings.pomodoroFocus;
      setSessions((prev) => [
        {
          id: uid(),
          taskId: timerTaskId || undefined,
          minutes,
          startedAt: new Date(Date.now() - minutes * 60 * 1000).toISOString(),
        },
        ...prev,
      ]);
    }

    setTimerMode((m) => (m === "focus" ? "break" : "focus"));
  }, [timerSecondsLeft, timerRunning, timerMode, settings.pomodoroFocus, timerTaskId]);

  // ---- Task CRUD ----
  function addTask(task) {
    setTasks((prev) => [normalizeTask({ ...task, id: uid(), completed: false }), ...prev]);
  }

  function updateTask(id, patch) {
    setTasks((prev) => prev.map((t) => (t.id === id ? normalizeTask({ ...t, ...patch }) : t)));
  }

  function deleteTask(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setPlans((prev) => prev.filter((p) => p.taskId !== id));
  }

  // ---- Subtasks CRUD (functional) ----
  function addSubtask(taskId, title) {
    const clean = (title || "").trim();
    if (!clean) return;
    setTasks((prev) =>
      prev.map((t) =>
        t.id !== taskId
          ? t
          : { ...t, subtasks: [...(t.subtasks ?? []), { id: uid(), title: clean, done: false }] }
      )
    );
  }

  function toggleSubtask(taskId, subtaskId) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id !== taskId
          ? t
          : {
              ...t,
              subtasks: (t.subtasks ?? []).map((st) =>
                st.id === subtaskId ? { ...st, done: !st.done } : st
              ),
            }
      )
    );
  }

  function deleteSubtask(taskId, subtaskId) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id !== taskId
          ? t
          : { ...t, subtasks: (t.subtasks ?? []).filter((st) => st.id !== subtaskId) }
      )
    );
    // Remove any planned blocks targeting that subtask
    setPlans((prev) =>
      prev.filter((p) => !(p.targetType === "subtask" && p.taskId === taskId && p.subtaskId === subtaskId))
    );
  }

  function resetAll() {
    if (!confirm("Reset all data? This will delete tasks, plans & sessions.")) return;
    setTasks([]);
    setPlans([]);
    setSessions([]);
    setSettings({
      pomodoroFocus: 25,
      pomodoroBreak: 5,
      weeklyGoalMinutes: 8 * 60,
      dailyCapacity: { mon: 120, tue: 120, wed: 120, thu: 120, fri: 120, sat: 90, sun: 90 },
    });
    localStorage.removeItem(LS_KEY);
  }

  return (
    <div className="stm-app">
      <TopNav tab={tab} setTab={setTab} />

      <div className="container py-3">
        <HeaderCard
          weekSessionsMinutes={weekSessionsMinutes}
          weeklyGoalMinutes={settings.weeklyGoalMinutes}
          goalPct={goalPct}
          settings={settings}
          setSettings={setSettings}
          resetAll={resetAll}
        />

        {tab === "dashboard" && (
          <Dashboard
            todayPlanned={todayPlanned}
            upcomingTasks={upcomingTasks}
            nextDeadline={nextDeadline}
            onGoPlanner={() => setTab("planner")}
            onGoTasks={() => setTab("tasks")}
            onStartTimer={(taskId) => {
              setTimerTaskId(taskId || "");
              setTab("timer");
            }}
          />
        )}

        {tab === "tasks" && (
          <Tasks
            tasks={tasks}
            addTask={addTask}
            updateTask={updateTask}
            deleteTask={deleteTask}
            plannedMaps={plannedMaps}
            onAddSubtask={addSubtask}
            onToggleSubtask={toggleSubtask}
            onDeleteSubtask={deleteSubtask}
          />
        )}

        {tab === "planner" && (
          <Planner
            uid={uid}
            weekDays={weekDays}
            tasks={tasks}
            plans={plans}
            setPlans={setPlans}
            plannedMaps={plannedMaps}
            settings={settings}
            setSettings={setSettings}
          />
        )}

        {tab === "timer" && (
          <Timer
            tasks={tasks}
            timerMode={timerMode}
            secondsLeft={timerSecondsLeft}
            running={timerRunning}
            focusMinutes={settings.pomodoroFocus}
            breakMinutes={settings.pomodoroBreak}
            timerTaskId={timerTaskId}
            setTimerTaskId={setTimerTaskId}
            onToggle={() => setTimerRunning((r) => !r)}
            onReset={() => {
              setTimerRunning(false);
              const secs =
                (timerMode === "focus" ? settings.pomodoroFocus : settings.pomodoroBreak) * 60;
              setTimerSecondsLeft(secs);
            }}
            onSwitchMode={(m) => {
              setTimerRunning(false);
              setTimerMode(m);
            }}
            onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
          />
        )}

        {tab === "stats" && (
          <Stats tasks={tasks} sessions={sessions} weekStart={weekStart} weekDays={weekDays} />
        )}

        <div className="py-2" />
      </div>
    </div>
  );
}

// ---- Normalizer ----
function normalizeTask(t) {
  return {
    ...t,
    estMinutes: Number(t.estMinutes ?? 60),
    subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
  };
}