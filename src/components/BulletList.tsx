import { useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import styles from "./BulletList.module.css";
import { useAppStore } from "../store/useAppStore";
import type { Bullet, BulletId } from "../types";
import { findBulletById } from "../utils/bulletTree";

const placeCaretAtEnd = (element: HTMLElement) => {
  element.focus();
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  const selection = window.getSelection();
  if (!selection) {
    return;
  }
  selection.removeAllRanges();
  selection.addRange(range);
};

const readEditorContent = (element: HTMLDivElement) => {
  const text = element.textContent ?? "";
  if (text.trim() === "") {
    element.innerHTML = "";
    return "";
  }
  return element.innerHTML;
};

type BulletRowProps = {
  bullet: Bullet;
  depth: number;
  index: number;
  isRoot: boolean;
  selectedId: BulletId | null;
  showRootPlaceholder: boolean;
  registerRef: (id: BulletId, node: HTMLDivElement | null) => void;
  setSelectedId: (id: BulletId) => void;
  updateBulletContent: (id: BulletId, content: string) => void;
  handleKeyDown: (event: KeyboardEvent<HTMLDivElement>, id: BulletId) => void;
  toggleBulletCollapsed: (id: BulletId) => void;
};

const BulletRow = ({
  bullet,
  depth,
  index,
  isRoot,
  selectedId,
  showRootPlaceholder,
  registerRef,
  setSelectedId,
  updateBulletContent,
  handleKeyDown,
  toggleBulletCollapsed,
}: BulletRowProps) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const placeholder =
    isRoot && index === 0 && showRootPlaceholder
      ? "Start typing your first bullet"
      : "";
  const hasChildren = bullet.children.length > 0;

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    const nextHtml = bullet.content || "";
    if (editor.innerHTML !== nextHtml) {
      editor.innerHTML = nextHtml;
    }
  }, [bullet.content]);

  return (
    <div
      className={styles.row}
      data-active={bullet.id === selectedId}
      data-completed={bullet.isCompleted}
      style={{ marginLeft: depth * 10 }}
    >
      {hasChildren ? (
        <button
          type="button"
          className={styles.toggle}
          data-collapsed={bullet.isCollapsed}
          aria-label={bullet.isCollapsed ? "Expand bullet" : "Collapse bullet"}
          onClick={() => {
            setSelectedId(bullet.id);
            toggleBulletCollapsed(bullet.id);
          }}
        />
      ) : (
        <span className={styles.toggleSpacer} aria-hidden="true" />
      )}
      <span className={styles.marker} />
      <div
        ref={(node) => {
          editorRef.current = node;
          registerRef(bullet.id, node);
        }}
        className={styles.editor}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="false"
        data-placeholder={placeholder}
        spellCheck
        onFocus={() => setSelectedId(bullet.id)}
        onInput={(event) =>
          updateBulletContent(bullet.id, readEditorContent(event.currentTarget))
        }
        onKeyDown={(event) => handleKeyDown(event, bullet.id)}
      />
    </div>
  );
};

const BulletList = () => {
  const bullets = useAppStore((state) => state.bullets);
  const selectedId = useAppStore((state) => state.selectedId);
  const zoomedId = useAppStore((state) => state.zoomedId);
  const setSelectedId = useAppStore((state) => state.setSelectedId);
  const zoomIn = useAppStore((state) => state.zoomIn);
  const zoomOut = useAppStore((state) => state.zoomOut);
  const updateBulletContent = useAppStore((state) => state.updateBulletContent);
  const toggleBulletCompleted = useAppStore(
    (state) => state.toggleBulletCompleted
  );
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
  const undo = useAppStore((state) => state.undo);
  const redo = useAppStore((state) => state.redo);

  const visibleBullets = useMemo(() => {
    if (!zoomedId) {
      return bullets;
    }
    const zoomedBullet = findBulletById(bullets, zoomedId);
    return zoomedBullet ? [zoomedBullet] : bullets;
  }, [bullets, zoomedId]);

  const editorRefs = useRef(new Map<BulletId, HTMLDivElement | null>());
  const showRootPlaceholder = !zoomedId;

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    const editor = editorRefs.current.get(selectedId);
    if (!editor || document.activeElement === editor) {
      return;
    }
    placeCaretAtEnd(editor);
  }, [visibleBullets, selectedId]);

  const registerRef = (id: BulletId, node: HTMLDivElement | null) => {
    if (node) {
      editorRefs.current.set(id, node);
    } else {
      editorRefs.current.delete(id);
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    id: BulletId
  ) => {
    const key = event.key;
    const lowerKey = key.toLowerCase();
    const isModifier = event.metaKey || event.ctrlKey;

    if (isModifier && lowerKey === "enter") {
      event.preventDefault();
      toggleBulletCompleted(id);
      return;
    }

    if (isModifier && lowerKey === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        redo();
      } else {
        undo();
      }
      return;
    }

    if (isModifier && lowerKey === "b") {
      event.preventDefault();
      document.execCommand("bold");
      updateBulletContent(id, readEditorContent(event.currentTarget));
      return;
    }

    if (isModifier && lowerKey === "i") {
      event.preventDefault();
      document.execCommand("italic");
      updateBulletContent(id, readEditorContent(event.currentTarget));
      return;
    }

    if (key === "Enter") {
      event.preventDefault();
      createBulletAfter(id);
      return;
    }

    if (key === "Tab") {
      event.preventDefault();
      if (event.shiftKey) {
        outdentBullet(id);
      } else {
        indentBullet(id);
      }
      return;
    }

    if (isModifier && key === "Backspace") {
      event.preventDefault();
      deleteBullet(id);
      return;
    }

    if (isModifier && key === "]") {
      event.preventDefault();
      zoomIn(id);
      return;
    }

    if (isModifier && key === "[") {
      event.preventDefault();
      zoomOut();
      return;
    }

    if (isModifier && key === "ArrowUp") {
      event.preventDefault();
      collapseBullet(id);
      return;
    }

    if (isModifier && key === "ArrowDown") {
      event.preventDefault();
      expandBullet(id);
      return;
    }

    if (key === "ArrowUp") {
      event.preventDefault();
      moveSelection("up");
      return;
    }

    if (key === "ArrowDown") {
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
            <BulletRow
              bullet={bullet}
              depth={depth}
              index={index}
              isRoot={isRoot}
              selectedId={selectedId}
              showRootPlaceholder={showRootPlaceholder}
              registerRef={registerRef}
              setSelectedId={setSelectedId}
              updateBulletContent={updateBulletContent}
              handleKeyDown={handleKeyDown}
              toggleBulletCollapsed={toggleBulletCollapsed}
            />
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
