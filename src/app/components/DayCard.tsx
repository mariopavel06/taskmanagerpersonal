import styles from "./DayCard.module.css";
import { Ref } from "react";

interface DayCardProps {
  number: number;
  name: string;
  isActive?: boolean;
  isToday?: boolean;
  onClick?: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export default function DayCard({
  number,
  name,
  isActive = false,
  isToday = false,
  onClick,
  ref,
}: DayCardProps) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className={`${styles.card} ${isActive ? styles.active : ""}`}
    >
      <div className={styles.dateRow}>
        <span className={styles.dayName}>{name.replace(".", "")}</span>
        <span className={styles.dayNumber}>{number}</span>
      </div>
      {isToday && <span className={styles.todayLabel}>Today</span>}
    </button>
  );
}
