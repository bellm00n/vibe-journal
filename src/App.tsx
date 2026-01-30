import styles from "./App.module.css";
import { useAppStore } from "./store/useAppStore";

function App() {
  const appName = useAppStore((state) => state.appName);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>{appName}</h1>
        <p className={styles.subtitle}>
          Project setup is ready. Next up: core bullet interactions.
        </p>
      </header>
      <section className={styles.card}>
        <div className={styles.badge}>Zustand store connected</div>
        <p>
          CSS Modules are active, global styles loaded, and TypeScript is wired
          for React.
        </p>
      </section>
    </div>
  );
}

export default App;
