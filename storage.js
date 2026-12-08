// storage.js
// This file only talks to LocalStorage (the browser's small database).
// Keeping it separate makes app.js easier to read.

const STORAGE_KEY = "miniTaskManager.tasks";

// Read all tasks. If nothing is saved yet (or the data is broken) return an empty list.
function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
}

// Save the whole list. LocalStorage only stores text, so we use JSON.stringify.
function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
