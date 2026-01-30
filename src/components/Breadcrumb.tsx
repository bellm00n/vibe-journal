import { useMemo } from "react";
import styles from "./Breadcrumb.module.css";
import { useAppStore } from "../store/useAppStore";
import { buildBulletTrail } from "../utils/bulletTree";

const stripHtml = (value: string) => value.replace(/<[^>]*>/g, "").trim();

const Breadcrumb = () => {
  const bullets = useAppStore((state) => state.bullets);
  const zoomedId = useAppStore((state) => state.zoomedId);
  const zoomTo = useAppStore((state) => state.zoomTo);

  const trail = useMemo(() => {
    if (!zoomedId) {
      return [];
    }
    return buildBulletTrail(bullets, zoomedId) ?? [];
  }, [bullets, zoomedId]);

  return (
    <nav className={styles.breadcrumb} aria-label="Breadcrumb">
      <button
        type="button"
        className={styles.crumb}
        data-active={!zoomedId}
        onClick={() => zoomTo(null)}
      >
        All bullets
      </button>
      {trail.map((bullet) => (
        <span key={bullet.id} className={styles.segment}>
          <span className={styles.separator} aria-hidden="true">
            /
          </span>
          <button
            type="button"
            className={styles.crumb}
            data-active={bullet.id === zoomedId}
            onClick={() => zoomTo(bullet.id)}
            title={stripHtml(bullet.content) || "Untitled"}
          >
            {stripHtml(bullet.content) || "Untitled"}
          </button>
        </span>
      ))}
    </nav>
  );
};

export default Breadcrumb;
