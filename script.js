(() => {
  const STORAGE_KEYS = {
    tasks: "falsePromises_tasks",
    habits: "falsePromises_habits",
    theme: "falsePromises_theme",
    activeTab: "falsePromises_activeTab",
    noteIndex: "falsePromises_noteIndex"
  };

  const DAY_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

  const TASK_PLACEHOLDERS = [
    "Promise to do this today...",
    "Add something you'll move to tomorrow...",
    "Type a brave little lie...",
    "One more ambitious daydream..."
  ];

  const HABIT_PLACEHOLDERS = [
    "Definitely going to the gym...",
    "Drink water like a houseplant...",
    "Read 10 pages before scrolling...",
    "New habit you'll totally keep..."
  ];

  const FIELD_NOTES = [
    "Starting Monday is still technically an option.",
    "Adding 'make to-do list' does not count as progress.",
    "Tomorrow-you is already drafting a complaint letter.",
    "Procrastination is just optimistic scheduling.",
    "If you close the tab, the tasks legally stop existing.",
    "Two coffees counts as a morning routine."
  ];

  const currentDateEl = document.getElementById("current-date");
  const liveClockEl = document.getElementById("live-clock");
  const counterEl = document.getElementById("completion-counter");
  const progressFillEl = document.getElementById("progress-fill");
  const progressPctEl = document.getElementById("progress-pct");
  const statusMessageEl = document.getElementById("status-message");
  const pigeonSvgEl = document.getElementById("pigeon-svg");
  const pigeonWrapEl = document.getElementById("pigeon-wrap");
  const themeBtn = document.getElementById("theme-btn");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const exportBtn = document.getElementById("export-btn");
  const importBtn = document.getElementById("import-btn");
  const importFileInput = document.getElementById("import-file");
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  const tabTodoBtn = document.getElementById("tab-todo");
  const tabHabitsBtn = document.getElementById("tab-habits");
  const tabIndicator = document.getElementById("tab-indicator");
  const panelTodo = document.getElementById("panel-todo");
  const panelHabits = document.getElementById("panel-habits");

  const taskForm = document.getElementById("task-form");
  const taskInput = document.getElementById("task-input");
  const taskListEl = document.getElementById("task-list");
  const taskEmptyEl = document.getElementById("task-empty");

  const habitForm = document.getElementById("habit-form");
  const habitInput = document.getElementById("habit-input");
  const habitHeaderEl = document.getElementById("habit-header");
  const habitListEl = document.getElementById("habit-list");
  const habitEmptyEl = document.getElementById("habit-empty");
  const weekRangeEl = document.getElementById("week-range");

  const unkeptCountEl = document.getElementById("unkept-count");
  const delusionLevelEl = document.getElementById("delusion-level");
  const sysNoteEl = document.getElementById("sys-note");
  const noteBtn = document.getElementById("note-btn");

  let tasks = loadJSON(STORAGE_KEYS.tasks, []);
  let habits = loadJSON(STORAGE_KEYS.habits, []);
  let theme = loadJSON(STORAGE_KEYS.theme, "light");
  let activeTab = loadJSON(STORAGE_KEYS.activeTab, "todo");
  let noteIndex = loadJSON(STORAGE_KEYS.noteIndex, 0) % FIELD_NOTES.length;

  let lastAddedTaskId = null;
  let lastAddedHabitId = null;
  let lastStampedCell = null;
  let lastCelebratedHabitId = null;

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function padIndex(i) {
    return String(i + 1).padStart(2, "0");
  }

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getCurrentWeekDates() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayIndex = (today.getDay() + 6) % 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - dayIndex);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        label: DAY_LABELS[i],
        iso: toISODate(d),
        date: d,
        isToday: i === dayIndex
      };
    });
  }

  function formatShortDate(date) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric"
    }).toUpperCase();
  }

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    liveClockEl.textContent = `${hh}:${mm}:${ss}`;
  }

  function applyTheme() {
    const isDark = theme === "dark";
    if (isDark) {
      document.documentElement.setAttribute("data-theme", "dark");
      themeBtn.textContent = "LIGHTS ON";
      themeBtn.setAttribute("aria-pressed", "true");
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#181715");
    } else {
      document.documentElement.removeAttribute("data-theme");
      themeBtn.textContent = "LIGHTS OFF";
      themeBtn.setAttribute("aria-pressed", "false");
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#FAF6EE");
    }
  }

  function showToast(message, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle("is-error", isError);
    toastEl.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 3200);
  }

  function exportBackup() {
    const payload = {
      app: "falsePromises",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        tasks,
        habits,
        theme,
        activeTab,
        noteIndex
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `falsePromises-backup-${toISODate(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup saved. Evidence secured.");
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          !parsed ||
          typeof parsed !== "object" ||
          parsed.app !== "falsePromises" ||
          !parsed.data ||
          typeof parsed.data !== "object" ||
          !Array.isArray(parsed.data.tasks) ||
          !Array.isArray(parsed.data.habits)
        ) {
          showToast("Invalid backup file. Existing data untouched.", true);
          return;
        }

        tasks = parsed.data.tasks;
        habits = parsed.data.habits;
        theme = parsed.data.theme === "dark" ? "dark" : "light";
        activeTab = parsed.data.activeTab === "habits" ? "habits" : "todo";
        noteIndex = Number.isInteger(parsed.data.noteIndex)
          ? Math.abs(parsed.data.noteIndex) % FIELD_NOTES.length
          : 0;

        saveJSON(STORAGE_KEYS.tasks, tasks);
        saveJSON(STORAGE_KEYS.habits, habits);
        saveJSON(STORAGE_KEYS.theme, theme);
        saveJSON(STORAGE_KEYS.activeTab, activeTab);
        saveJSON(STORAGE_KEYS.noteIndex, noteIndex);

        applyTheme();
        applyTab();
        renderSysNote();
        renderTasks();
        renderHabits();
        showToast("Restored. Your excuses are back.");
      } catch {
        showToast("Invalid backup file. Existing data untouched.", true);
      } finally {
        importFileInput.value = "";
      }
    };
    reader.onerror = () => {
      importFileInput.value = "";
      showToast("Could not read file. Existing data untouched.", true);
    };
    reader.readAsText(file);
  }

  function applyTab() {
    const isTodo = activeTab !== "habits";
    tabIndicator.classList.toggle("is-habits", !isTodo);
    tabTodoBtn.classList.toggle("is-active", isTodo);
    tabTodoBtn.setAttribute("aria-selected", String(isTodo));
    panelTodo.classList.toggle("is-hidden", !isTodo);
    panelTodo.hidden = !isTodo;

    tabHabitsBtn.classList.toggle("is-active", !isTodo);
    tabHabitsBtn.setAttribute("aria-selected", String(!isTodo));
    panelHabits.classList.toggle("is-hidden", isTodo);
    panelHabits.hidden = isTodo;
  }

  function renderPigeon(pct, total) {
    const mood = total === 0 || pct === 0 ? "idle" : pct < 100 ? "hope" : "cool";

    const eyes =
      mood === "cool"
        ? `<rect x="26" y="21" width="10" height="6" rx="1.5" fill="var(--ink)" />
           <rect x="38" y="21" width="10" height="6" rx="1.5" fill="var(--ink)" />
           <path d="M36 24 H38" />`
        : mood === "hope"
          ? `<circle cx="33" cy="24" r="2.2" fill="var(--ink)" />
             <path d="M29 19 L36 20" stroke-width="2" />`
          : `<circle cx="33" cy="24" r="2.4" fill="var(--ink)" />
             <path d="M28 20 H38" stroke-width="2" />`;

    const extraProp =
      mood === "idle"
        ? `<rect x="58" y="42" width="14" height="16" rx="3" fill="var(--bg)" />
           <path d="M72 46 C77 46 77 54 72 54" />
           <path d="M62 37 C61 33 65 32 64 28 M68 37 C67 33 71 32 70 28" stroke-width="1.8" />`
        : mood === "cool"
          ? `<path d="M62 20 L66 12 L70 20 M59 16 H73" stroke="var(--accent-red)" stroke-width="2.2" />
             <path d="M12 22 L15 16 L18 22" stroke="var(--accent-yellow)" stroke-width="2.2" />`
          : `<path d="M58 24 C62 18 68 18 70 24" stroke="var(--accent-blue)" stroke-width="2.2" />`;

    pigeonWrapEl.setAttribute(
      "data-tip",
      mood === "cool"
        ? "Suspiciously competent today."
        : mood === "hope"
          ? "Cautiously optimistic. Don't ruin it."
          : "He also hasn't started his taxes."
    );

    pigeonSvgEl.innerHTML = `
      <ellipse cx="38" cy="48" rx="20" ry="16" fill="var(--bg-card)" />
      <circle cx="34" cy="25" r="12" fill="var(--bg-card)" />
      <path d="M22 25 L13 28 L22 31 Z" fill="var(--accent-yellow)" />
      ${eyes}
      <path d="M31 37 L35 37 L37 49 L33 54 L29 49 Z" fill="var(--accent-red)" />
      <path d="M31 63 V70 M31 70 H26 M45 63 V70 M45 70 H50" />
      <path d="M40 45 C48 42 54 46 54 52" />
      ${extraProp}
    `;
  }

  function renderSysNote() {
    sysNoteEl.textContent = FIELD_NOTES[noteIndex];
  }

  function getStatusMessage(pct, total) {
    if (total === 0 || pct === 0) return "OPTIMISM: HIGH. EVIDENCE: NONE.";
    if (pct < 50) return "TECHNICALLY PROGRESS.";
    if (pct < 100) return "WHO ARE YOU AND WHAT DID YOU DO WITH THE REAL YOU?";
    return "SUSPICIOUS. CHECKING FOR CHEATING.";
  }

  function getDelusionLevel(pct, total) {
    if (total === 0 || pct < 35) return "HIGH";
    if (pct < 80) return "MODERATE";
    return "LOW";
  }

  function renderTelemetryAndHeader() {
    const today = new Date();
    currentDateEl.textContent = today.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric"
    }).toUpperCase();

    const total = tasks.length;
    const kept = tasks.filter((t) => t.done).length;
    const unkept = total - kept;
    const pct = total === 0 ? 0 : Math.round((kept / total) * 100);

    counterEl.textContent = `${kept}/${total} KEPT`;
    progressFillEl.style.width = `${pct}%`;
    progressPctEl.textContent = `${pct}%`;

    statusMessageEl.textContent = getStatusMessage(pct, total);
    unkeptCountEl.textContent = String(unkept);
    delusionLevelEl.textContent = getDelusionLevel(pct, total);
    renderPigeon(pct, total);
  }

  function spawnSparkles(targetEl) {
    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ["var(--accent-red)", "var(--accent-yellow)", "var(--accent-blue)", "var(--ink)"];

    for (let i = 0; i < 8; i += 1) {
      const spark = document.createElement("span");
      spark.className = "sparkle";
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const dist = 24 + Math.random() * 20;
      spark.style.left = `${cx - 4}px`;
      spark.style.top = `${cy - 4}px`;
      spark.style.backgroundColor = colors[i % colors.length];
      spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      document.body.appendChild(spark);
      setTimeout(() => spark.remove(), 560);
    }
  }

  function renderTasks() {
    taskListEl.innerHTML = "";
    const hasTasks = tasks.length > 0;
    taskListEl.classList.toggle("is-hidden", !hasTasks);
    taskEmptyEl.classList.toggle("is-hidden", hasTasks);

    tasks.forEach((task, index) => {
      const li = document.createElement("li");
      li.className = task.done ? "task-item is-done" : "task-item";
      if (task.id === lastAddedTaskId) {
        li.classList.add("is-new");
      }

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "task-toggle";
      toggleBtn.setAttribute("aria-pressed", String(task.done));

      const mainWrap = document.createElement("span");
      mainWrap.className = "task-main";

      const checkBox = document.createElement("span");
      checkBox.className = "task-check";
      checkBox.textContent = task.done ? "✓" : "";

      const indexSpan = document.createElement("span");
      indexSpan.className = "item-index";
      indexSpan.textContent = padIndex(index);

      const textWrap = document.createElement("span");
      textWrap.className = "task-text-wrap";
      textWrap.textContent = task.text;

      mainWrap.append(checkBox, indexSpan, textWrap);

      const stamp = document.createElement("span");
      stamp.className = "kept-stamp";
      stamp.textContent = "KEPT!";

      toggleBtn.append(mainWrap, stamp);
      toggleBtn.addEventListener("click", () => {
        const willBeDone = !task.done;
        if (willBeDone) spawnSparkles(checkBox);
        toggleTask(task.id);
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.setAttribute("aria-label", `Delete promise: ${task.text}`);
      deleteBtn.textContent = "×";
      deleteBtn.addEventListener("click", () => {
        li.classList.add("is-removing");
        setTimeout(() => deleteTask(task.id), 250);
      });

      li.append(toggleBtn, deleteBtn);
      taskListEl.appendChild(li);
    });

    lastAddedTaskId = null;
    renderTelemetryAndHeader();
  }

  function calculateStreak(completions) {
    if (!completions) return 0;
    const today = new Date();
    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let streak = 0;

    if (!completions[toISODate(cursor)]) {
      cursor.setDate(cursor.getDate() - 1);
    }

    while (completions[toISODate(cursor)]) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return streak;
  }

  function renderHabits() {
    const week = getCurrentWeekDates();
    weekRangeEl.textContent = `${formatShortDate(week[0].date)} – ${formatShortDate(week[6].date)}`;

    habitHeaderEl.innerHTML = "";
    const idxHead = document.createElement("span");
    idxHead.textContent = "#";
    habitHeaderEl.appendChild(idxHead);

    const nameHead = document.createElement("span");
    nameHead.textContent = "HABIT";
    habitHeaderEl.appendChild(nameHead);

    week.forEach((day) => {
      const span = document.createElement("span");
      span.className = day.isToday ? "day-label is-today" : "day-label";
      span.textContent = day.label;
      habitHeaderEl.appendChild(span);
    });

    const streakHead = document.createElement("span");
    streakHead.className = "streak-label";
    streakHead.textContent = "STREAK";
    habitHeaderEl.appendChild(streakHead);
    habitHeaderEl.appendChild(document.createElement("span"));

    habitListEl.innerHTML = "";
    const hasHabits = habits.length > 0;
    habitHeaderEl.classList.toggle("is-hidden", !hasHabits);
    habitListEl.classList.toggle("is-hidden", !hasHabits);
    habitEmptyEl.classList.toggle("is-hidden", hasHabits);

    habits.forEach((habit, index) => {
      const row = document.createElement("div");
      row.className = "habit-row habit-row-item";
      if (habit.id === lastAddedHabitId) {
        row.classList.add("is-new");
      }

      const indexEl = document.createElement("span");
      indexEl.className = "item-index";
      indexEl.textContent = padIndex(index);
      row.appendChild(indexEl);

      const nameEl = document.createElement("span");
      nameEl.className = "habit-name";
      nameEl.textContent = habit.name;
      row.appendChild(nameEl);

      week.forEach((day) => {
        const checked = Boolean(habit.days && habit.days[day.iso]);
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = checked ? "day-cell is-checked" : "day-cell";
        if (lastStampedCell === `${habit.id}:${day.iso}`) {
          cell.classList.add("is-stamped");
        }
        cell.setAttribute("aria-pressed", String(checked));
        cell.setAttribute("aria-label", `${habit.name} on ${day.label} (${day.iso})`);
        cell.textContent = checked ? "✓" : "";
        cell.addEventListener("click", () => toggleHabitDay(habit.id, day.iso));
        row.appendChild(cell);
      });

      const streak = calculateStreak(habit.days);
      const streakEl = document.createElement("span");
      streakEl.className = "streak-count";
      if (streak >= 3) streakEl.classList.add("is-hot");
      if (habit.id === lastCelebratedHabitId && streak >= 3) {
        streakEl.classList.add("is-celebrate");
      }
      streakEl.textContent = `${streak}D`;
      row.appendChild(streakEl);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "habit-delete";
      deleteBtn.setAttribute("aria-label", `Delete habit: ${habit.name}`);
      deleteBtn.textContent = "×";
      deleteBtn.addEventListener("click", () => {
        row.classList.add("is-removing");
        setTimeout(() => deleteHabit(habit.id), 250);
      });
      row.appendChild(deleteBtn);

      habitListEl.appendChild(row);
    });

    lastAddedHabitId = null;
    lastStampedCell = null;
    lastCelebratedHabitId = null;
  }

  function addTask(text) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    lastAddedTaskId = id;
    tasks.push({ id, text, done: false });
    saveJSON(STORAGE_KEYS.tasks, tasks);
    renderTasks();
  }

  function toggleTask(id) {
    tasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    saveJSON(STORAGE_KEYS.tasks, tasks);
    renderTasks();
  }

  function deleteTask(id) {
    tasks = tasks.filter((t) => t.id !== id);
    saveJSON(STORAGE_KEYS.tasks, tasks);
    renderTasks();
  }

  function addHabit(name) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    lastAddedHabitId = id;
    habits.push({ id, name, days: {} });
    saveJSON(STORAGE_KEYS.habits, habits);
    renderHabits();
  }

  function toggleHabitDay(id, isoDate) {
    lastStampedCell = `${id}:${isoDate}`;
    habits = habits.map((habit) => {
      if (habit.id !== id) return habit;
      const days = { ...(habit.days || {}) };
      if (days[isoDate]) {
        delete days[isoDate];
      } else {
        days[isoDate] = true;
      }
      if (calculateStreak(days) >= 3) {
        lastCelebratedHabitId = id;
      }
      return { ...habit, days };
    });
    saveJSON(STORAGE_KEYS.habits, habits);
    renderHabits();
  }

  function deleteHabit(id) {
    habits = habits.filter((h) => h.id !== id);
    saveJSON(STORAGE_KEYS.habits, habits);
    renderHabits();
  }

  themeBtn.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    saveJSON(STORAGE_KEYS.theme, theme);
    applyTheme();
  });

  tabTodoBtn.addEventListener("click", () => {
    activeTab = "todo";
    saveJSON(STORAGE_KEYS.activeTab, activeTab);
    applyTab();
  });

  tabHabitsBtn.addEventListener("click", () => {
    activeTab = "habits";
    saveJSON(STORAGE_KEYS.activeTab, activeTab);
    applyTab();
  });

  noteBtn.addEventListener("click", () => {
    noteIndex = (noteIndex + 1) % FIELD_NOTES.length;
    saveJSON(STORAGE_KEYS.noteIndex, noteIndex);
    renderSysNote();
  });

  exportBtn.addEventListener("click", exportBackup);
  importBtn.addEventListener("click", () => importFileInput.click());
  importFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    handleImportFile(file);
  });

  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;
    addTask(text);
    taskInput.value = "";
    taskInput.focus();
  });

  habitForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = habitInput.value.trim();
    if (!name) return;
    addHabit(name);
    habitInput.value = "";
    habitInput.focus();
  });

  taskInput.placeholder = TASK_PLACEHOLDERS[Math.floor(Math.random() * TASK_PLACEHOLDERS.length)];
  habitInput.placeholder = HABIT_PLACEHOLDERS[Math.floor(Math.random() * HABIT_PLACEHOLDERS.length)];

  applyTheme();
  applyTab();
  renderSysNote();
  renderTasks();
  renderHabits();
  updateClock();
  setInterval(updateClock, 1000);
})();
