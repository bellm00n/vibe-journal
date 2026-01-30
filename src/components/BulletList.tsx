import { useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import styles from "./BulletList.module.css";
import { useAppStore } from "../store/useAppStore";
import type { Bullet, BulletId } from "../types";
import { findBulletById } from "../utils/bulletTree";

const BulletList = () => {
  const bullets = useAppStore((state) => state.bullets);
  const selectedId = useAppStore((state) => state.selectedId);
  const zoomedId = useAppStore((state) => state.zoomedId);
  const setSelectedId = useAppStore((state) => state.setSelectedId);
  const zoomIn = useAppStore((state) => state.zoomIn);
  const zoomOut = useAppStore((state) => state.zoomOut);
  const updateBulletContent = useAppStore((state) => state.updateBulletContent);
  const createBulletAfter = useAppStore((state) => state.createBulletAfter);
  const deleteBullet = useAppStore((state) => state.deleteBullet);
  const moveSelection = useAppStore((state) => state.moveSelection);
  const indentBullet = useAppStore((state) => state.indentBullet);
  const outdentBullet = useAppStore((state) => state.outdentBullet);
  const collapseBullet = useAppStore((state) => state.collapseBullet);
  const expandBullet = useAppStore((state) => state.expandBullet);
  const toggleBulletCollapsed = useAppStore(
    (state) => state.toggleBulletCollapsed
  );

  const visibleBullets = useMemo(() => {
    if (!zoomedId) {
      return bullets;
    }
    const zoomedBullet = findBulletById(bullets, zoomedId);
    return zoomedBullet ? [zoomedBullet] : bullets;
  }, [bullets, zoomedId]);

  const inputRefs = useRef(new Map<BulletId, HTMLInputElement | null>());
  const showRootPlaceholder = !zoomedId;

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    const input = inputRefs.current.get(selectedId);
    if (!input || document.activeElement === input) {
      return;
    }
    input.focus();
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }, [visibleBullets, selectedId]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>, id: BulletId) => {
    if (event.key === "Enter") {
      event.preventDefault();
      createBulletAfter(id);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      if (event.shiftKey) {
        outdentBullet(id);
      } else {
        indentBullet(id);
      }
      return;
    }

    if (event.metaKey && event.key === "Backspace") {
      event.preventDefault();
      deleteBullet(id);
      return;
    }

    if (event.metaKey && event.key === "]") {
      event.preventDefault();
      zoomIn(id);
      return;
    }

    if (event.metaKey && event.key === "[") {
      event.preventDefault();
      zoomOut();
      return;
    }

    if (event.metaKey && event.key === "ArrowUp") {
      event.preventDefault();
      collapseBullet(id);
      return;
    }

    if (event.metaKey && event.key === "ArrowDown") {
      event.preventDefault();
      expandBullet(id);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSelection("up");
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSelection("down");
    }
  };

  const renderBullets = (items: Bullet[], depth: number, isRoot = false) => (
    <div className={isRoot ? styles.list : styles.children}>
      {items.map((bullet, index) => {
        const hasChildren = bullet.children.length > 0;
        return (
          <div key={bullet.id} className={styles.item}>
            <div
              className={styles.row}
              data-active={bullet.id === selectedId}
              style={{ marginLeft: depth * 10 }}
            >
              {hasChildren ? (
                <button
                  type="button"
                  className={styles.toggle}
                  data-collapsed={bullet.isCollapsed}
                  aria-label={
                    bullet.isCollapsed ? "Expand bullet" : "Collapse bullet"
                  }
                  onClick={() => {
                    setSelectedId(bullet.id);
                    toggleBulletCollapsed(bullet.id);
                  }}
                />
              ) : (
                <span className={styles.toggleSpacer} aria-hidden="true" />
              )}
              <span className={styles.marker} />
              <input
                ref={(node) => {
                  if (node) {
                    inputRefs.current.set(bullet.id, node);
                  } else {
                    inputRefs.current.delete(bullet.id);
                  }
                }}
                className={styles.input}
                value={bullet.content}
                placeholder={
                  isRoot && index === 0 && showRootPlaceholder
                    ? "Start typing your first bullet"
                    : ""
                }
                onChange={(event) =>
                  updateBulletContent(bullet.id, event.target.value)
                }
                onFocus={() => setSelectedId(bullet.id)}
                onKeyDown={(event) => handleKeyDown(event, bullet.id)}
              />
            </div>
            {!bullet.isCollapsed && hasChildren
              ? renderBullets(bullet.children, depth + 1)
              : null}
          </div>
        );
      })}
    </div>
  );

  return renderBullets(visibleBullets, 0, true);
};

export default BulletList;
