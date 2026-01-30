import { useEffect, useRef } from "react";
import type { KeyboardEvent } from "react";
import styles from "./BulletList.module.css";
import { useAppStore } from "../store/useAppStore";
import type { BulletId } from "../types";

const BulletList = () => {
  const bullets = useAppStore((state) => state.bullets);
  const selectedId = useAppStore((state) => state.selectedId);
  const setSelectedId = useAppStore((state) => state.setSelectedId);
  const updateBulletContent = useAppStore((state) => state.updateBulletContent);
  const createBulletAfter = useAppStore((state) => state.createBulletAfter);
  const deleteBullet = useAppStore((state) => state.deleteBullet);
  const moveSelection = useAppStore((state) => state.moveSelection);

  const inputRefs = useRef(new Map<BulletId, HTMLInputElement | null>());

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
  }, [bullets.length, selectedId]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>, id: BulletId) => {
    if (event.key === "Enter") {
      event.preventDefault();
      createBulletAfter(id);
      return;
    }

    if (event.metaKey && event.key === "Backspace") {
      event.preventDefault();
      deleteBullet(id);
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

  return (
    <div className={styles.list}>
      {bullets.map((bullet, index) => (
        <div
          key={bullet.id}
          className={styles.row}
          data-active={bullet.id === selectedId}
        >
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
            placeholder={index === 0 ? "Start typing your first bullet" : ""}
            onChange={(event) =>
              updateBulletContent(bullet.id, event.target.value)
            }
            onFocus={() => setSelectedId(bullet.id)}
            onKeyDown={(event) => handleKeyDown(event, bullet.id)}
          />
        </div>
      ))}
    </div>
  );
};

export default BulletList;
