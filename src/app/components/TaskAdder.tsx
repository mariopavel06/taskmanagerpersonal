"use client";

import { supabase } from "../../lib/supabase";

import {
  Dispatch,
  FormEvent,
  SetStateAction,
  UIEvent,
  useRef,
  useState,
} from "react";
import { X } from "lucide-react";
import styles from "./TaskAdder.module.css";

const WHEEL_ITEM_HEIGHT = 40;
const WHEEL_VALUES = Array.from({ length: 30 }, (_, i) => i + 1); // 0 .. 30

interface TaskAdderProps {
  taskAdder?: boolean;
  setTaskAdder: Dispatch<SetStateAction<boolean>>;
  onAddTask?: () => void;
  selectedDate: Date;
  setSelectedDate: Dispatch<SetStateAction<Date>>;
}

export default function TaskAdder({
  taskAdder = true,
  setTaskAdder,
  onAddTask,
  selectedDate,
  setSelectedDate,
}: TaskAdderProps) {
  const [taskText, setTaskText] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringValue, setRecurringValue] = useState(1);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const wheelRef = useRef<HTMLDivElement>(null);

  if (!taskAdder) return null;

  const handleClose = () => {
    setTaskText("");
    setIsRecurring(false);
    setRecurringValue(1);
    setErrorMsg("");
    setIsSubmitting(false);
    setTaskAdder(false);
  };

  const formattedDate = selectedDate.toLocaleDateString("en-CA");
  const formattedToday = new Date().toLocaleDateString("en-CA");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = taskText.trim();

    if (!trimmed || isSubmitting) return;

    setErrorMsg("");
    setIsSubmitting(true);

    const { data: existingTasks, error: checkError } = await supabase
      .from("tasks")
      .select("id")
      .ilike("text", trimmed)
      .eq("completed", false)
      .limit(1);

    if (checkError) {
      console.error("Error checking duplicate task:", checkError.message);
      setErrorMsg("Eroare la verificarea task-ului. Încearcă din nou.");
      setIsSubmitting(false);
      return;
    }

    if (existingTasks && existingTasks.length > 0) {
      setErrorMsg("Există deja un task cu exact același text.");
      setIsSubmitting(false);
      return;
    }

    const recurring = isRecurring ? recurringValue : 0;
    const { error } = await supabase.from("tasks").insert([
      {
        text: trimmed,
        completed: false,
        due_date: formattedDate,
        recurring: recurring,
      },
    ]);

    if (error) {
      console.error("Error inserting task:", error.message);
      setErrorMsg("Nu s-a putut adăuga task-ul. Încearcă din nou.");
      setIsSubmitting(false);
      return;
    }

    onAddTask?.();
    handleClose();
  };

  const handleWheelScroll = (e: UIEvent<HTMLDivElement>) => {
    const index = Math.round(e.currentTarget.scrollTop / WHEEL_ITEM_HEIGHT) + 1;
    const clamped = Math.max(1, Math.min(30, index));
    if (clamped !== recurringValue) {
      setRecurringValue(clamped);
    }
  };

  const scrollToValue = (val: number) => {
    setRecurringValue(val);
    wheelRef.current?.scrollTo({
      top: (val - 1) * WHEEL_ITEM_HEIGHT,
      behavior: "smooth",
    });
  };

  const recurringForm = (
    <div className={styles.recurringForm}>
      <div className={styles.wheelWrapper}>
        <div className={styles.wheelHighlight}>
          <span className={styles.wheelUnit}>
            {recurringValue === 1 ? "zi" : "zile"}
          </span>
        </div>

        <div
          ref={wheelRef}
          className={styles.wheelScroller}
          onScroll={handleWheelScroll}
        >
          {WHEEL_VALUES.map((num) => {
            const isSelected = num === recurringValue;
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
    </div>
  );

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div
        className={styles.popup}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-adder-title"
      >
        <div className={styles.header}>
          <h2 id="task-adder-title" className={styles.title}>
            Adaugă task nou
          </h2>
          <button
            type="button"
            aria-label="Close popup"
            className={styles.closeBtn}
            onClick={handleClose}
          >
            <X size={18} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            type="text"
            className={styles.input}
            placeholder="Ce ai de făcut?"
            value={taskText}
            onChange={(e) => {
              setTaskText(e.target.value);
              if (errorMsg) setErrorMsg("");
            }}
            autoFocus
          />
          <input
            type="date"
            className={styles.input}
            value={formattedDate}
            min={formattedToday}
            required
            onChange={(e) => {
              if (!e.target.value || e.target.value < formattedToday) return;
              const [year, month, day] = e.target.value.split("-").map(Number);
              setSelectedDate(new Date(year, month - 1, day));
            }}
          />

          <div className={styles.recurringBtn}>
            <p className={styles.recurringText}>Repetitiv?</p>
            <label className={styles.switch}>
              <input
                type="checkbox"
                className={styles.switchInput}
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
              />
              <span className={styles.slider}></span>
            </label>
          </div>

          {isRecurring && recurringForm}

          {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={handleClose}
            >
              Anulează
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={!taskText.trim() || isSubmitting}
            >
              {isSubmitting ? "Se adaugă..." : "Adaugă"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
