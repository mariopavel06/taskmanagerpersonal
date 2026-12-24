"use client";

import { useState } from "react";
import { Check, Clock, Repeat, Trash2 } from "lucide-react";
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

  const statusLabel = isCompleted
    ? "Finalizat"
    : previouslyUncompleted
      ? "Overdue"
      : isRecurring
        ? "Repetitiv"
        : "De făcut";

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
      <div className={styles.topRow}>
        <p className={styles.taskText}>{text}</p>

        <button
          type="button"
          disabled={isToggleDisabled}
          aria-label={isCompleted ? "Mark as incomplete" : "Mark as completed"}
          className={`${styles.checkCircle} ${
            isCompleted ? styles.checked : ""
          } ${isToggleDisabled ? styles.checkCircleDisabled : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            handleToggle();
          }}
        >
          <Check
            className={styles.checkIcon}
            size={18}
            strokeWidth={isCompleted ? 2.8 : 2.2}
          />
        </button>
      </div>

      <div className={styles.bottomRow}>
        <div className={styles.metaGroup}>
          {previouslyUncompleted && !isCompleted ? (
            <Clock size={14} strokeWidth={2.2} className={styles.metaIcon} />
          ) : isRecurring && !isCompleted ? (
            <Repeat size={14} strokeWidth={2.2} className={styles.metaIcon} />
          ) : (
            <span className={styles.metaDot} />
          )}
          <span className={styles.metaText}>{statusLabel}</span>
        </div>

        <div className={styles.rightActions}>
          {isRecurring && !isCompleted && (
            <button
              type="button"
              className={styles.pillButton}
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
              <Repeat size={13} strokeWidth={2.3} />
              <span>
                {recurringDays
                  ? `${recurringDays} ${recurringDays === 1 ? "zi" : "zile"}`
                  : "Repetitiv"}
              </span>
            </button>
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
              <Trash2 size={17} strokeWidth={2.1} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


