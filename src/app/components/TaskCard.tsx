"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import styles from "./TaskCard.module.css";

interface TaskCardProps {
  text: string;
  completed?: boolean;
  onToggle?: (completed: boolean) => void;
  onDelete?: () => void;
  previouslyUncompleted?: boolean;
}

export default function TaskCard({
  text,
  completed,
  onToggle,
  onDelete,
  previouslyUncompleted,
}: TaskCardProps) {
  const [internalCompleted, setInternalCompleted] = useState(false);
  const isCompleted = completed ?? internalCompleted;

  const handleToggle = () => {
    const nextState = !isCompleted;
    setInternalCompleted(nextState);
    onToggle?.(nextState);
  };

  return (
    <div
      className={`${styles.taskCard} ${isCompleted ? styles.completed : ""} ${
        previouslyUncompleted && !isCompleted
          ? styles.previouslyUncompleted
          : ""
      }`}
      onClick={handleToggle}
    >
      <button
        type="button"
        aria-label={isCompleted ? "Mark as incomplete" : "Mark as completed"}
        className={`${styles.checkbox} ${isCompleted ? styles.checked : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          handleToggle();
        }}
      >
        <svg
          className={styles.checkIcon}
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3.5 8.5L6.5 11.5L12.5 4.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <p className={styles.taskText}>{text}</p>

      {previouslyUncompleted && !isCompleted && (
        <span className={styles.overdueIcon} title="Overdue task">
          <Clock size={17} strokeWidth={2.2} />
        </span>
      )}

      {onDelete && (
        <button
          type="button"
          aria-label="Delete task"
          className={styles.deleteButton}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          <svg
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4 4L12 12M12 4L4 12"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}

