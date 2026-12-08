# Orbito (Mini Task Manager)

A simple task manager web app built with plain HTML, CSS and JavaScript. No backend and no libraries. All data is saved in the browser's LocalStorage, so tasks stay after you refresh the page.

## Features

Required:
- Dashboard with total, completed and in-progress counts
- Add a task: title, description, priority (Low / Medium / High), status (Pending / In Progress / Completed), due date
- Edit a task, delete a task (with a confirmation window), change status, mark complete with a checkbox
- Search by task name, filter by status, filter by priority
- Clear empty-state message
- Responsive design (mobile and desktop)
- Data saved in LocalStorage

Extras I added:
- A different layout: sidebar plus a 3-column board (Pending / In Progress / Completed)
- Drag and drop cards between columns to change their status
- Mouse effects: glow and dotted trail that follow the cursor, cards that tilt toward the mouse, magnetic button
- Animations: cards pop in, count-up numbers, animated progress ring, confetti on complete, slide-out delete (all off for users who prefer reduced motion)
- Dark neon theme and light theme (remembered)
- Sort by newest, due date, priority or title
- Overdue tasks highlighted and counted
- Keyboard shortcuts: `N` new task, `/` search, `Esc` close a window
- Form validation and small toast messages

## How to run

No install needed. Open `index.html` in any modern browser (double click). 

## Project structure

```
orbito-task-manager/
  index.html      page structure
  style.css       all the styling (light + dark + mobile)
  storage.js      save and load from LocalStorage
  app.js          app logic (render, add, edit, delete, search, filter, sort, drag and drop)
  effects.js      mouse effects (glow, trail, tilt, magnetic button)
  README.md
```

## Note on AI use

I used an AI assistant to help me build and structure this project. I read the code, I understand each part, and I can explain it. The AI helped mainly with the first version of the code and the layout.
