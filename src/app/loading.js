import styles from "./loading.module.css";

export default function Loading() {
  return (
    <div className={styles.loadingWrapper} aria-label="Se încarcă task-urile">
      <div className={styles.skeletonCard}>
        <div className={styles.skeletonCheckbox} />
        <div className={`${styles.skeletonLine} ${styles.long}`} />
      </div>
      <div className={styles.skeletonCard}>
        <div className={styles.skeletonCheckbox} />
        <div className={`${styles.skeletonLine} ${styles.medium}`} />
      </div>
      <div className={styles.skeletonCard}>
        <div className={styles.skeletonCheckbox} />
        <div className={`${styles.skeletonLine} ${styles.short}`} />
      </div>
    </div>
  );
}
