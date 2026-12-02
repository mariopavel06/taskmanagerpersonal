"use client";

import { UIEvent, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import styles from "./EditRecurringModal.module.css";

const WHEEL_ITEM_HEIGHT = 40;
const WHEEL_VALUES = Array.from({ length: 30 }, (_, i) => i + 1); // 1 .. 30

interface EditRecurringModalProps {
  taskText: string;
  initialInterval: number;
  onSave: (newInterval: number) => void;
  onClose: () => void;
}

export default function EditRecurringModal({
  taskText,
  initialInterval,
  onSave,
  onClose,
}: EditRecurringModalProps) {
  const safeInitial = Math.max(1, Math.min(30, initialInterval || 1));
  const [intervalValue, setIntervalValue] = useState(safeInitial);
  const wheelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (wheelRef.current) {
      wheelRef.current.scrollTop = (safeInitial - 1) * WHEEL_ITEM_HEIGHT;
    }
  }, [safeInitial]);

  const handleWheelScroll = (e: UIEvent<HTMLDivElement>) => {
    const value = Math.round(e.currentTarget.scrollTop / WHEEL_ITEM_HEIGHT) + 1;
    const clamped = Math.max(1, Math.min(30, value));
    if (clamped !== intervalValue) {
      setIntervalValue(clamped);
    }
  };

  const scrollToValue = (val: number) => {
    setIntervalValue(val);
    wheelRef.current?.scrollTo({
      top: (val - 1) * WHEEL_ITEM_HEIGHT,
      behavior: "smooth",
    });
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.popup}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-recurring-title"
      >
        <div className={styles.header}>
          <div>
            <h2 id="edit-recurring-title" className={styles.title}>
              Interval repetitiv
            </h2>
            <p className={styles.subtitle}>{taskText}</p>
          </div>

          <button
            type="button"
            aria-label="Close popup"
            className={styles.closeBtn}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.wheelWrapper}>
          <div className={styles.wheelHighlight}>
            <span className={styles.wheelUnit}>
              {intervalValue === 1 ? "zi" : "zile"}
            </span>
          </div>

          <div
            ref={wheelRef}
            className={styles.wheelScroller}
            onScroll={handleWheelScroll}
          >
            {WHEEL_VALUES.map((num) => {
              const isSelected = num === intervalValue;
              return (
                <div
                  key={num}
                  className={`${styles.wheelItem} ${
                    isSelected ? styles.wheelItemSelected : ""
                  }`}
                  onClick={() => scrollToValue(num)}
                >
                  {num}
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.stopBtn}
            onClick={() => onSave(0)}
          >
            Oprește
          </button>

          <div className={styles.rightActions}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
            >
              Anulează
            </button>
            <button
              type="button"
              className={styles.submitBtn}
              onClick={() => onSave(intervalValue)}
            >
              Salvează
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
