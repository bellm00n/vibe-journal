import type { Bullet, BulletId } from "../types";

export const findBulletPath = (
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

export const getBulletAtPath = (
  bullets: Bullet[],
  path: number[]
): Bullet | null => {
  let current: Bullet | null = null;
  let currentList = bullets;
  for (const index of path) {
    if (index < 0 || index >= currentList.length) {
      return null;
    }
    current = currentList[index];
    currentList = current.children;
  }
  return current;
};

export const findBulletById = (
  bullets: Bullet[],
  id: BulletId
): Bullet | null => {
  const path = findBulletPath(bullets, id);
  if (!path) {
    return null;
  }
  return getBulletAtPath(bullets, path);
};

export const buildBulletTrail = (
  bullets: Bullet[],
  id: BulletId
): Bullet[] | null => {
  const path = findBulletPath(bullets, id);
  if (!path) {
    return null;
  }
  const trail: Bullet[] = [];
  let currentList = bullets;
  for (const index of path) {
    const bullet = currentList[index];
    if (!bullet) {
      return null;
    }
    trail.push(bullet);
    currentList = bullet.children;
  }
  return trail;
};
