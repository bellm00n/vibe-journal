import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Bullet, BulletId } from "../types";
import { findBulletPath, getBulletAtPath } from "../utils/bulletTree";

type SelectionDirection = "up" | "down";

type FlattenedBullet = {
  id: BulletId;
  depth: number;
};

type HistorySnapshot = {
  bullets: Bullet[];
  selectedId: BulletId | null;
  zoomedId: BulletId | null;
};

type AppState = {
  appName: string;
  bullets: Bullet[];
  selectedId: BulletId | null;
  zoomedId: BulletId | null;
  history: {
    past: HistorySnapshot[];
    future: HistorySnapshot[];
  };
  setSelectedId: (id: BulletId) => void;
  zoomIn: (id: BulletId) => void;
  zoomOut: () => void;
  zoomTo: (id: BulletId | null) => void;
  updateBulletContent: (id: BulletId, content: string) => void;
  toggleBulletCompleted: (id: BulletId) => void;
  createBulletAfter: (id?: BulletId) => void;
  deleteBullet: (id: BulletId) => void;
  moveSelection: (direction: SelectionDirection) => void;
  indentBullet: (id: BulletId) => void;
  outdentBullet: (id: BulletId) => void;
  collapseBullet: (id: BulletId) => void;
  expandBullet: (id: BulletId) => void;
  toggleBulletCollapsed: (id: BulletId) => void;
  undo: () => void;
  redo: () => void;
};

const MAX_HISTORY = 100;

const createBulletId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
};

const createBullet = (content = ""): Bullet => ({
  id: createBulletId(),
  content,
  children: [],
  isCollapsed: false,
  isCompleted: false,
});

const normalizeBullets = (bullets: Bullet[]): Bullet[] =>
  bullets.map((bullet) => ({
    ...bullet,
    content: bullet.content ?? "",
    children: bullet.children ? normalizeBullets(bullet.children) : [],
    isCollapsed: bullet.isCollapsed ?? false,
    isCompleted: bullet.isCompleted ?? false,
  }));

const updateBulletAtPath = (
  bullets: Bullet[],
  path: number[],
  updater: (bullet: Bullet) => Bullet
): Bullet[] => {
  if (path.length === 0) {
    return bullets;
  }
  const index = path[0];
  return bullets.map((bullet, currentIndex) => {
    if (currentIndex !== index) {
      return bullet;
    }
    if (path.length === 1) {
      return updater(bullet);
    }
    return {
      ...bullet,
      children: updateBulletAtPath(bullet.children, path.slice(1), updater),
    };
  });
};

const insertAfterPath = (
  bullets: Bullet[],
  path: number[],
  newBullet: Bullet
): Bullet[] => {
  if (path.length === 0) {
    return bullets;
  }
  const index = path[0];
  if (path.length === 1) {
    const nextBullets = [...bullets];
    if (index < 0 || index >= nextBullets.length) {
      nextBullets.push(newBullet);
      return nextBullets;
    }
    nextBullets.splice(index + 1, 0, newBullet);
    return nextBullets;
  }
  return bullets.map((bullet, currentIndex) => {
    if (currentIndex !== index) {
      return bullet;
    }
    return {
      ...bullet,
      children: insertAfterPath(bullet.children, path.slice(1), newBullet),
    };
  });
};

const appendChildAtPath = (
  bullets: Bullet[],
  path: number[],
  childBullet: Bullet
): Bullet[] => {
  if (path.length === 0) {
    return bullets;
  }
  const index = path[0];
  return bullets.map((bullet, currentIndex) => {
    if (currentIndex !== index) {
      return bullet;
    }
    if (path.length === 1) {
      return {
        ...bullet,
        isCollapsed: false,
        children: [...bullet.children, childBullet],
      };
    }
    return {
      ...bullet,
      children: appendChildAtPath(bullet.children, path.slice(1), childBullet),
    };
  });
};

const removeBulletAtPath = (
  bullets: Bullet[],
  path: number[]
): { nextBullets: Bullet[]; removedBullet: Bullet } | null => {
  if (path.length === 0) {
    return null;
  }
  const index = path[0];
  if (index < 0 || index >= bullets.length) {
    return null;
  }
  if (path.length === 1) {
    const removedBullet = bullets[index];
    const nextBullets = bullets.filter((_, currentIndex) => currentIndex !== index);
    return { nextBullets, removedBullet };
  }
  const target = bullets[index];
  const result = removeBulletAtPath(target.children, path.slice(1));
  if (!result) {
    return null;
  }
  const updatedBullet = { ...target, children: result.nextBullets };
  const nextBullets = bullets.map((bullet, currentIndex) =>
    currentIndex === index ? updatedBullet : bullet
  );
  return { nextBullets, removedBullet: result.removedBullet };
};

const flattenVisibleBullets = (
  bullets: Bullet[],
  depth = 0,
  acc: FlattenedBullet[] = []
) => {
  bullets.forEach((bullet) => {
    acc.push({ id: bullet.id, depth });
    if (!bullet.isCollapsed && bullet.children.length > 0) {
      flattenVisibleBullets(bullet.children, depth + 1, acc);
    }
  });
  return acc;
};

const resolveZoomedId = (bullets: Bullet[], zoomedId: BulletId | null) => {
  if (!zoomedId) {
    return null;
  }
  return findBulletPath(bullets, zoomedId) ? zoomedId : null;
};

const getZoomedRootBullets = (
  bullets: Bullet[],
  zoomedId: BulletId | null
) => {
  if (!zoomedId) {
    return bullets;
  }
  const path = findBulletPath(bullets, zoomedId);
  if (!path) {
    return bullets;
  }
  const zoomedBullet = getBulletAtPath(bullets, path);
  return zoomedBullet ? [zoomedBullet] : bullets;
};

const getVisibleFlattened = (
  bullets: Bullet[],
  zoomedId: BulletId | null
) => flattenVisibleBullets(getZoomedRootBullets(bullets, zoomedId));

const ensureSelectionVisible = (
  bullets: Bullet[],
  selectedId: BulletId | null,
  zoomedId: BulletId | null
) => {
  const resolvedZoomedId = resolveZoomedId(bullets, zoomedId);
  if (!selectedId) {
    return resolvedZoomedId;
  }
  const visible = getVisibleFlattened(bullets, resolvedZoomedId);
  if (visible.some((item) => item.id === selectedId)) {
    return resolvedZoomedId;
  }
  const selectedPath = findBulletPath(bullets, selectedId);
  if (!selectedPath) {
    return resolvedZoomedId;
  }
  if (selectedPath.length === 1) {
    return null;
  }
  const parent = getBulletAtPath(bullets, selectedPath.slice(0, -1));
  return parent ? parent.id : null;
};

const resolveSelection = (
  bullets: Bullet[],
  selectedId: BulletId | null,
  zoomedId: BulletId | null
) => {
  if (bullets.length === 0) {
    const fallback = createBullet();
    return { bullets: [fallback], selectedId: fallback.id, zoomedId: null };
  }
  const resolvedZoomedId = resolveZoomedId(bullets, zoomedId);
  const visible = getVisibleFlattened(bullets, resolvedZoomedId);
  if (!selectedId || !visible.some((item) => item.id === selectedId)) {
    return {
      bullets,
      selectedId: visible.length > 0 ? visible[0].id : bullets[0].id,
      zoomedId: resolvedZoomedId,
    };
  }
  return { bullets, selectedId, zoomedId: resolvedZoomedId };
};

const snapshotState = (state: {
  bullets: Bullet[];
  selectedId: BulletId | null;
  zoomedId: BulletId | null;
}): HistorySnapshot => ({
  bullets: state.bullets,
  selectedId: state.selectedId,
  zoomedId: state.zoomedId,
});

const pushHistory = (
  state: AppState,
  next: HistorySnapshot
): Partial<AppState> => {
  const past = [...state.history.past, snapshotState(state)];
  if (past.length > MAX_HISTORY) {
    past.shift();
  }
  return {
    bullets: next.bullets,
    selectedId: next.selectedId,
    zoomedId: next.zoomedId,
    history: { past, future: [] },
  };
};

const initialBullet = createBullet();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      appName: "Outliner",
      bullets: [initialBullet],
      selectedId: initialBullet.id,
      zoomedId: null,
      history: { past: [], future: [] },
      setSelectedId: (selectedId) => set({ selectedId }),
      zoomIn: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          return { zoomedId: id, selectedId: id };
        }),
      zoomOut: () =>
        set((state) => {
          if (!state.zoomedId) {
            return state;
          }
          const path = findBulletPath(state.bullets, state.zoomedId);
          if (!path) {
            return { zoomedId: null };
          }
          if (path.length === 1) {
            return { zoomedId: null };
          }
          const parent = getBulletAtPath(state.bullets, path.slice(0, -1));
          if (!parent) {
            return { zoomedId: null };
          }
          return { zoomedId: parent.id, selectedId: parent.id };
        }),
      zoomTo: (id) =>
        set((state) => {
          if (!id) {
            return { zoomedId: null };
          }
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          return { zoomedId: id, selectedId: id };
        }),
      updateBulletContent: (id, content) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const current = getBulletAtPath(state.bullets, path);
          if (!current || current.content === content) {
            return state;
          }
          const nextBullets = updateBulletAtPath(
            state.bullets,
            path,
            (bullet) => ({
              ...bullet,
              content,
            })
          );
          return {
            ...pushHistory(state, {
              bullets: nextBullets,
              selectedId: state.selectedId,
              zoomedId: state.zoomedId,
            }),
          };
        }),
      toggleBulletCompleted: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const current = getBulletAtPath(state.bullets, path);
          if (!current) {
            return state;
          }
          const nextBullets = updateBulletAtPath(
            state.bullets,
            path,
            (bullet) => ({
              ...bullet,
              isCompleted: !bullet.isCompleted,
            })
          );
          return {
            ...pushHistory(state, {
              bullets: nextBullets,
              selectedId: state.selectedId,
              zoomedId: state.zoomedId,
            }),
          };
        }),
      createBulletAfter: (id) =>
        set((state) => {
          const newBullet = createBullet();
          if (state.bullets.length === 0) {
            return pushHistory(state, {
              bullets: [newBullet],
              selectedId: newBullet.id,
              zoomedId: null,
            });
          }
          if (!id) {
            const nextBullets = [...state.bullets, newBullet];
            const nextZoomedId = ensureSelectionVisible(
              nextBullets,
              newBullet.id,
              state.zoomedId
            );
            return pushHistory(state, {
              bullets: nextBullets,
              selectedId: newBullet.id,
              zoomedId: nextZoomedId,
            });
          }
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            const nextBullets = [...state.bullets, newBullet];
            const nextZoomedId = ensureSelectionVisible(
              nextBullets,
              newBullet.id,
              state.zoomedId
            );
            return pushHistory(state, {
              bullets: nextBullets,
              selectedId: newBullet.id,
              zoomedId: nextZoomedId,
            });
          }
          const nextBullets = insertAfterPath(state.bullets, path, newBullet);
          const nextZoomedId = ensureSelectionVisible(
            nextBullets,
            newBullet.id,
            state.zoomedId
          );
          return pushHistory(state, {
            bullets: nextBullets,
            selectedId: newBullet.id,
            zoomedId: nextZoomedId,
          });
        }),
      deleteBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const visible = getVisibleFlattened(state.bullets, state.zoomedId);
          const currentIndex = visible.findIndex((item) => item.id === id);
          const removal = removeBulletAtPath(state.bullets, path);
          if (!removal) {
            return state;
          }
          if (removal.nextBullets.length === 0) {
            const fallback = createBullet();
            return pushHistory(state, {
              bullets: [fallback],
              selectedId: fallback.id,
              zoomedId: null,
            });
          }
          const nextZoomedId = resolveZoomedId(
            removal.nextBullets,
            state.zoomedId
          );
          const nextVisible = getVisibleFlattened(
            removal.nextBullets,
            nextZoomedId
          );
          if (nextVisible.length === 0) {
            const fallback = createBullet();
            return pushHistory(state, {
              bullets: [fallback],
              selectedId: fallback.id,
              zoomedId: null,
            });
          }
          const nextIndex =
            currentIndex === -1
              ? 0
              : Math.min(currentIndex, nextVisible.length - 1);
          return pushHistory(state, {
            bullets: removal.nextBullets,
            selectedId: nextVisible[nextIndex].id,
            zoomedId: nextZoomedId,
          });
        }),
      moveSelection: (direction) =>
        set((state) => {
          const visible = getVisibleFlattened(state.bullets, state.zoomedId);
          if (visible.length === 0) {
            return state;
          }
          if (!state.selectedId) {
            return { selectedId: visible[0].id };
          }
          const index = visible.findIndex(
            (bullet) => bullet.id === state.selectedId
          );
          if (index === -1) {
            return { selectedId: visible[0].id };
          }
          const delta = direction === "up" ? -1 : 1;
          const nextIndex = Math.min(
            visible.length - 1,
            Math.max(0, index + delta)
          );
          if (nextIndex === index) {
            return state;
          }
          return { selectedId: visible[nextIndex].id };
        }),
      indentBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const index = path[path.length - 1];
          if (index === 0) {
            return state;
          }
          const prevSiblingPath = [...path.slice(0, -1), index - 1];
          const removal = removeBulletAtPath(state.bullets, path);
          if (!removal) {
            return state;
          }
          const nextBullets = appendChildAtPath(
            removal.nextBullets,
            prevSiblingPath,
            removal.removedBullet
          );
          return pushHistory(state, {
            bullets: nextBullets,
            selectedId: state.selectedId,
            zoomedId: state.zoomedId,
          });
        }),
      outdentBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path || path.length === 1) {
            return state;
          }
          const parentPath = path.slice(0, -1);
          const removal = removeBulletAtPath(state.bullets, path);
          if (!removal) {
            return state;
          }
          const nextBullets = insertAfterPath(
            removal.nextBullets,
            parentPath,
            removal.removedBullet
          );
          const nextZoomedId = ensureSelectionVisible(
            nextBullets,
            state.selectedId,
            state.zoomedId
          );
          return pushHistory(state, {
            bullets: nextBullets,
            selectedId: state.selectedId,
            zoomedId: nextZoomedId,
          });
        }),
      collapseBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const current = getBulletAtPath(state.bullets, path);
          if (!current || current.children.length === 0 || current.isCollapsed) {
            return state;
          }
          const nextBullets = updateBulletAtPath(
            state.bullets,
            path,
            (bullet) => ({ ...bullet, isCollapsed: true })
          );
          return pushHistory(state, {
            bullets: nextBullets,
            selectedId: state.selectedId,
            zoomedId: state.zoomedId,
          });
        }),
      expandBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const current = getBulletAtPath(state.bullets, path);
          if (!current || current.children.length === 0 || !current.isCollapsed) {
            return state;
          }
          const nextBullets = updateBulletAtPath(
            state.bullets,
            path,
            (bullet) => ({ ...bullet, isCollapsed: false })
          );
          return pushHistory(state, {
            bullets: nextBullets,
            selectedId: state.selectedId,
            zoomedId: state.zoomedId,
          });
        }),
      toggleBulletCollapsed: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const current = getBulletAtPath(state.bullets, path);
          if (!current || current.children.length === 0) {
            return state;
          }
          const nextBullets = updateBulletAtPath(
            state.bullets,
            path,
            (bullet) => ({
              ...bullet,
              isCollapsed: !bullet.isCollapsed,
            })
          );
          return pushHistory(state, {
            bullets: nextBullets,
            selectedId: state.selectedId,
            zoomedId: state.zoomedId,
          });
        }),
      undo: () =>
        set((state) => {
          if (state.history.past.length === 0) {
            return state;
          }
          const previous = state.history.past[state.history.past.length - 1];
          const nextPast = state.history.past.slice(0, -1);
          const nextFuture = [snapshotState(state), ...state.history.future];
          const resolved = resolveSelection(
            previous.bullets,
            previous.selectedId,
            previous.zoomedId
          );
          return {
            bullets: resolved.bullets,
            selectedId: resolved.selectedId,
            zoomedId: resolved.zoomedId,
            history: { past: nextPast, future: nextFuture },
          };
        }),
      redo: () =>
        set((state) => {
          if (state.history.future.length === 0) {
            return state;
          }
          const next = state.history.future[0];
          const nextFuture = state.history.future.slice(1);
          const nextPast = [...state.history.past, snapshotState(state)];
          const resolved = resolveSelection(
            next.bullets,
            next.selectedId,
            next.zoomedId
          );
          return {
            bullets: resolved.bullets,
            selectedId: resolved.selectedId,
            zoomedId: resolved.zoomedId,
            history: { past: nextPast, future: nextFuture },
          };
        }),
    }),
    {
      name: "outliner-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        bullets: state.bullets,
        selectedId: state.selectedId,
        zoomedId: state.zoomedId,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return;
        }
        const normalizedBullets = normalizeBullets(state.bullets);
        const resolved = resolveSelection(
          normalizedBullets,
          state.selectedId,
          state.zoomedId
        );
        state.bullets = resolved.bullets;
        state.selectedId = resolved.selectedId;
        state.zoomedId = resolved.zoomedId;
        state.history = { past: [], future: [] };
      },
    }
  )
);
