"use client";

import { useState } from "react";
import { Clock, Repeat, Trash2 } from "lucide-react";
import styles from "./TaskCard.module.css";

interface TaskCardProps {
  text: string;
  completed?: boolean;
  onToggle?: (completed: boolean) => void;
  onDelete?: () => void;
  previouslyUncompleted?: boolean;
  isRecurring?: boolean;
  recurringDays?: number;
  onEditRecurring?: () => void;
}

export default function TaskCard({
  text,
  completed,
  onToggle,
  onDelete,
  previouslyUncompleted,
  isRecurring,
  recurringDays,
  onEditRecurring,
}: TaskCardProps) {
  const [internalCompleted, setInternalCompleted] = useState(false);
  const isCompleted = completed ?? internalCompleted;
  const isToggleDisabled = !onToggle && completed !== undefined;

  const handleToggle = () => {
    if (isToggleDisabled) return;
    const nextState = !isCompleted;
    setInternalCompleted(nextState);
    onToggle?.(nextState);
  };

  return (
    <div
      className={`${styles.taskCard} ${isCompleted ? styles.completed : ""} ${
        isRecurring && !isCompleted ? styles.recurring : ""
      } ${
        previouslyUncompleted && !isCompleted
          ? styles.previouslyUncompleted
          : ""
      } ${isToggleDisabled ? styles.nonInteractive : ""}`}
      onClick={handleToggle}
    >
      <button
        type="button"
        disabled={isToggleDisabled}
        aria-label={isCompleted ? "Mark as incomplete" : "Mark as completed"}
        className={`${styles.checkbox} ${isCompleted ? styles.checked : ""} ${
          isToggleDisabled ? styles.checkboxDisabled : ""
        }`}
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

      {isRecurring && !isCompleted && (
        <button
          type="button"
          className={styles.recurringButton}
          aria-label="Schimbă intervalul repetitiv"
          title={
            recurringDays
              ? `La fiecare ${recurringDays} ${
                  recurringDays === 1 ? "zi" : "zile"
                } — apasă pentru a modifica`
              : "Modifică intervalul repetitiv"
          }
          onClick={(e) => {
            e.stopPropagation();
            onEditRecurring?.();
          }}
        >
          <Repeat size={14} strokeWidth={2.3} />
          {recurringDays ? <span>{recurringDays}z</span> : null}
        </button>
      )}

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
          <Trash2 size={16} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

