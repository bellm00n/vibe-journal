import styles from "./App.module.css";
import BulletList from "./components/BulletList";
import Breadcrumb from "./components/Breadcrumb";
import { useAppStore } from "./store/useAppStore";

function App() {
  const appName = useAppStore((state) => state.appName);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{appName}</h1>
          <p className={styles.subtitle}>
            Capture ideas fast with keyboard-first bullet navigation.
          </p>
        </div>
        <div className={styles.shortcuts}>
          <span className={styles.shortcut}>Enter</span>
          <span className={styles.shortcut}>Tab</span>
          <span className={styles.shortcut}>Shift + Tab</span>
          <span className={styles.shortcut}>⌘ + Backspace</span>
          <span className={styles.shortcut}>⌘ + Enter</span>
          <span className={styles.shortcut}>⌘ + B</span>
          <span className={styles.shortcut}>⌘ + I</span>
          <span className={styles.shortcut}>⌘ + Z</span>
          <span className={styles.shortcut}>⌘ + Shift + Z</span>
          <span className={styles.shortcut}>↑ / ↓</span>
          <span className={styles.shortcut}>⌘ + ↑ / ⌘ + ↓</span>
          <span className={styles.shortcut}>⌘ + ]</span>
          <span className={styles.shortcut}>⌘ + [</span>
        </div>
      </header>
      <main className={styles.main}>
        <Breadcrumb />
        <BulletList />
      </main>
      <footer className={styles.footer}>
        Changes are saved locally in your browser.
      </footer>
    </div>
  );
}

export default App;
