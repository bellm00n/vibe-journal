## Architecture

App is a simple single-page application.

## Technical stack 
- React
- TypeScript
- Zustand (state management)
- CSS Modules 
- Vite 

## Data storage 

- localStorage (sufficient for project scope)

## UI Components

- **BulletItem** - renders a single bullet with text, collapse toggle, and completion state
- **BulletList** - recursive component for nested bullets
- **Breadcrumb** - navigation path when zoomed into a bullet
- **Editor** - rich text input supporting bold/italic formatting

## Design specifications

- Indentation step: 10px per nesting level
- Completed bullets: strikethrough text + dimmed/grayed out appearance 