import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Bullet, BulletId } from "../types";

type SelectionDirection = "up" | "down";

type FlattenedBullet = {
  id: BulletId;
  depth: number;
};

type AppState = {
  appName: string;
  bullets: Bullet[];
  selectedId: BulletId | null;
  setSelectedId: (id: BulletId) => void;
  updateBulletContent: (id: BulletId, content: string) => void;
  createBulletAfter: (id?: BulletId) => void;
  deleteBullet: (id: BulletId) => void;
  moveSelection: (direction: SelectionDirection) => void;
  indentBullet: (id: BulletId) => void;
  outdentBullet: (id: BulletId) => void;
  collapseBullet: (id: BulletId) => void;
  expandBullet: (id: BulletId) => void;
  toggleBulletCollapsed: (id: BulletId) => void;
};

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
});

const normalizeBullets = (bullets: Bullet[]): Bullet[] =>
  bullets.map((bullet) => ({
    ...bullet,
    children: bullet.children ? normalizeBullets(bullet.children) : [],
    isCollapsed: bullet.isCollapsed ?? false,
  }));

const findBulletPath = (
  bullets: Bullet[],
  id: BulletId,
  path: number[] = []
): number[] | null => {
  for (let index = 0; index < bullets.length; index += 1) {
    const bullet = bullets[index];
    if (bullet.id === id) {
      return [...path, index];
    }
    const childPath = findBulletPath(bullet.children, id, [...path, index]);
    if (childPath) {
      return childPath;
    }
  }
  return null;
};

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

const resolveSelection = (bullets: Bullet[], selectedId: BulletId | null) => {
  if (bullets.length === 0) {
    const fallback = createBullet();
    return { bullets: [fallback], selectedId: fallback.id };
  }
  if (!selectedId || !findBulletPath(bullets, selectedId)) {
    const visible = flattenVisibleBullets(bullets);
    return { bullets, selectedId: visible.length > 0 ? visible[0].id : bullets[0].id };
  }
  return { bullets, selectedId };
};

const initialBullet = createBullet();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      appName: "Outliner",
      bullets: [initialBullet],
      selectedId: initialBullet.id,
      setSelectedId: (selectedId) => set({ selectedId }),
      updateBulletContent: (id, content) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          return {
            bullets: updateBulletAtPath(state.bullets, path, (bullet) => ({
              ...bullet,
              content,
            })),
          };
        }),
      createBulletAfter: (id) =>
        set((state) => {
          const newBullet = createBullet();
          if (state.bullets.length === 0) {
            return { bullets: [newBullet], selectedId: newBullet.id };
          }
          if (!id) {
            return {
              bullets: [...state.bullets, newBullet],
              selectedId: newBullet.id,
            };
          }
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return {
              bullets: [...state.bullets, newBullet],
              selectedId: newBullet.id,
            };
          }
          return {
            bullets: insertAfterPath(state.bullets, path, newBullet),
            selectedId: newBullet.id,
          };
        }),
      deleteBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          const visible = flattenVisibleBullets(state.bullets);
          const currentIndex = visible.findIndex((item) => item.id === id);
          const removal = removeBulletAtPath(state.bullets, path);
          if (!removal) {
            return state;
          }
          if (removal.nextBullets.length === 0) {
            const fallback = createBullet();
            return { bullets: [fallback], selectedId: fallback.id };
          }
          const nextVisible = flattenVisibleBullets(removal.nextBullets);
          if (nextVisible.length === 0) {
            const fallback = createBullet();
            return { bullets: [fallback], selectedId: fallback.id };
          }
          const nextIndex =
            currentIndex === -1
              ? 0
              : Math.min(currentIndex, nextVisible.length - 1);
          return {
            bullets: removal.nextBullets,
            selectedId: nextVisible[nextIndex].id,
          };
        }),
      moveSelection: (direction) =>
        set((state) => {
          const visible = flattenVisibleBullets(state.bullets);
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
          return {
            bullets: appendChildAtPath(
              removal.nextBullets,
              prevSiblingPath,
              removal.removedBullet
            ),
          };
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
          return {
            bullets: insertAfterPath(
              removal.nextBullets,
              parentPath,
              removal.removedBullet
            ),
          };
        }),
      collapseBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          return {
            bullets: updateBulletAtPath(state.bullets, path, (bullet) =>
              bullet.children.length > 0
                ? { ...bullet, isCollapsed: true }
                : bullet
            ),
          };
        }),
      expandBullet: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          return {
            bullets: updateBulletAtPath(state.bullets, path, (bullet) =>
              bullet.children.length > 0
                ? { ...bullet, isCollapsed: false }
                : bullet
            ),
          };
        }),
      toggleBulletCollapsed: (id) =>
        set((state) => {
          const path = findBulletPath(state.bullets, id);
          if (!path) {
            return state;
          }
          return {
            bullets: updateBulletAtPath(state.bullets, path, (bullet) =>
              bullet.children.length > 0
                ? { ...bullet, isCollapsed: !bullet.isCollapsed }
                : bullet
            ),
          };
        }),
    }),
    {
      name: "outliner-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        bullets: state.bullets,
        selectedId: state.selectedId,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return;
        }
        const normalizedBullets = normalizeBullets(state.bullets);
        const resolved = resolveSelection(normalizedBullets, state.selectedId);
        state.bullets = resolved.bullets;
        state.selectedId = resolved.selectedId;
      },
    }
  )
);
