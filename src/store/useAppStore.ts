import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Bullet, BulletId } from "../types";

type SelectionDirection = "up" | "down";

type AppState = {
  appName: string;
  bullets: Bullet[];
  selectedId: BulletId | null;
  setSelectedId: (id: BulletId) => void;
  updateBulletContent: (id: BulletId, content: string) => void;
  createBulletAfter: (id?: BulletId) => void;
  deleteBullet: (id: BulletId) => void;
  moveSelection: (direction: SelectionDirection) => void;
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
});

const resolveSelection = (bullets: Bullet[], selectedId: BulletId | null) => {
  if (bullets.length === 0) {
    const fallback = createBullet();
    return { bullets: [fallback], selectedId: fallback.id };
  }
  if (!selectedId || !bullets.some((bullet) => bullet.id === selectedId)) {
    return { bullets, selectedId: bullets[0].id };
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
        set((state) => ({
          bullets: state.bullets.map((bullet) =>
            bullet.id === id ? { ...bullet, content } : bullet
          ),
        })),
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
          const index = state.bullets.findIndex((bullet) => bullet.id === id);
          if (index === -1) {
            return {
              bullets: [...state.bullets, newBullet],
              selectedId: newBullet.id,
            };
          }
          const nextBullets = [...state.bullets];
          nextBullets.splice(index + 1, 0, newBullet);
          return { bullets: nextBullets, selectedId: newBullet.id };
        }),
      deleteBullet: (id) =>
        set((state) => {
          const index = state.bullets.findIndex((bullet) => bullet.id === id);
          if (index === -1) {
            return state;
          }
          const nextBullets = state.bullets.filter(
            (bullet) => bullet.id !== id
          );
          if (nextBullets.length === 0) {
            const fallback = createBullet();
            return { bullets: [fallback], selectedId: fallback.id };
          }
          const nextIndex = Math.min(index, nextBullets.length - 1);
          return {
            bullets: nextBullets,
            selectedId: nextBullets[nextIndex].id,
          };
        }),
      moveSelection: (direction) =>
        set((state) => {
          if (!state.selectedId) {
            return state;
          }
          const index = state.bullets.findIndex(
            (bullet) => bullet.id === state.selectedId
          );
          if (index === -1) {
            return state;
          }
          const delta = direction === "up" ? -1 : 1;
          const nextIndex = Math.min(
            state.bullets.length - 1,
            Math.max(0, index + delta)
          );
          if (nextIndex === index) {
            return state;
          }
          return { selectedId: state.bullets[nextIndex].id };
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
        const resolved = resolveSelection(state.bullets, state.selectedId);
        state.bullets = resolved.bullets;
        state.selectedId = resolved.selectedId;
      },
    }
  )
);
