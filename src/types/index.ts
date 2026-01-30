export type BulletId = string;

export type Bullet = {
  id: BulletId;
  content: string;
  children: Bullet[];
  isCollapsed: boolean;
  isCompleted: boolean;
};
