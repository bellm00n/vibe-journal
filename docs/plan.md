# Implementation Plan

The app is divided into 4 self-sufficient features. Each feature can be developed and tested independently.

---

## Feature 0: Project Setup

**Goal:** Initialize the development environment with all necessary tooling and dependencies.

### Scope
- Initialize Vite project with React + TypeScript template
- Install dependencies:
  - `zustand` (state management)
- Configure CSS Modules (built-in with Vite)
- Set up project structure:
  ```
  src/
    components/
    store/
    types/
    styles/
    App.tsx
    main.tsx
  ```
- Basic App shell with global styles
- Verify hot reload works

### Testable Outcomes
- [x] `npm run dev` starts development server
- [x] TypeScript compilation works without errors
- [x] CSS Modules scoping works correctly
- [x] Zustand store can be created and accessed

---

## Feature 1: Core Bullet Structure & Basic Navigation

**Goal:** Establish the foundation - create, edit, delete bullets with basic keyboard navigation.

### Scope
- Bullet data model (id, content, children, etc.)
- Zustand store setup
- Render flat list of bullets (no nesting yet)
- Create new bullet (Enter)
- Delete bullet (CMD + Backspace)
- Navigate between bullets (Up/Down arrows)
- Auto-focus on new/navigated bullet
- localStorage persistence

### Testable Outcomes
- [x] Can create a new bullet by pressing Enter
- [x] Can delete a bullet with CMD + Backspace
- [x] Can navigate up/down between bullets
- [x] Data persists after page refresh

---

## Feature 2: Nesting & Hierarchy

**Goal:** Enable infinite nesting with indentation and collapse/expand functionality.

### Scope
- Update data model for parent-child relationships
- Recursive BulletList component
- Indent bullet (Tab) - nest under previous sibling
- Outdent bullet (Shift + Tab) - move to parent level
- Visual indentation (10px per level)
- Collapse nested bullets (CMD + Up)
- Expand nested bullets (CMD + Down)
- Collapse/expand toggle indicator

### Testable Outcomes
- [x] Can indent a bullet under its previous sibling
- [x] Can outdent a bullet to parent level
- [x] Nested bullets display with proper indentation
- [x] Can collapse/expand bullets with children
- [x] Collapsed state persists after refresh

---

## Feature 3: Zoom (Focus Mode) & Breadcrumb

**Goal:** Allow users to focus on a specific bullet, hiding everything else, with navigation back.

### Scope
- Zoom state in store (currently focused bullet ID)
- Zoom in on bullet (CMD + ])
- Zoom out to parent (CMD + [)
- When zoomed: only show focused bullet and its descendants
- Breadcrumb component showing path from root
- Click breadcrumb item to zoom to that level

### Testable Outcomes
- [x] CMD + ] zooms into current bullet
- [x] CMD + [ zooms out to parent level
- [x] When zoomed, only focused bullet's tree is visible
- [x] Breadcrumb shows correct path
- [x] Clicking breadcrumb navigates to that level
- [x] Zoom state persists after refresh

---

## Feature 4: Text Formatting, Completion & Undo/Redo

**Goal:** Rich text editing capabilities and task completion with history management.

### Scope
- Rich text editor component (contentEditable or similar)
- Bold text (CMD + B)
- Italic text (CMD + I)
- Mark bullet as completed (CMD + Enter)
- Completed bullet styling (strikethrough + dimmed)
- Undo/Redo history stack
- Undo (CMD + Z)
- Redo (CMD + Shift + Z)

### Testable Outcomes
- [x] Can bold selected text with CMD + B
- [x] Can italicize selected text with CMD + I
- [x] Can mark bullet as completed with CMD + Enter
- [x] Completed bullets show strikethrough and dimmed style
- [x] Can undo last action with CMD + Z
- [x] Can redo with CMD + Shift + Z
- [x] Formatting persists after refresh

---

## Feature 5: Dracula Theme

**Goal:** Apply the Dracula color palette across the UI.

### Scope
- Replace hardcoded UI colors with Dracula palette variables
- Set global color-scheme to dark
- Update active/focus states to Dracula accents

### Testable Outcomes
- [x] App uses Dracula palette for backgrounds, text, and accents

---

## Recommended Implementation Order

1. **Feature 1** → Foundation required for everything else
2. **Feature 2** → Core outliner functionality
3. **Feature 3** → Enhances navigation for deep hierarchies
4. **Feature 4** → Polish and advanced editing features

Each feature builds upon the previous, but can be tested in isolation with mock data if needed.
