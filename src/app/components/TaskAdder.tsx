"use client";

import { supabase } from "../../lib/supabase";

import { Dispatch, FormEvent, SetStateAction, useState } from "react";
import { X } from "lucide-react";
import styles from "./TaskAdder.module.css";

interface TaskAdderProps {
  taskAdder?: boolean;
  setTaskAdder: Dispatch<SetStateAction<boolean>>;
  onAddTask?: () => void;
  currentDate: Date;
}

export default function TaskAdder({
  taskAdder = true,
  setTaskAdder,
  onAddTask,
  currentDate,
}: TaskAdderProps) {
  const [taskText, setTaskText] = useState("");

  if (!taskAdder) return null;

  const handleClose = () => {
    setTaskText("");
    setTaskAdder(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = taskText.trim();

    if(!trimmed) return;

    const formattedDate = currentDate.toLocaleDateString("en-CA");
    const {error} = await supabase
        .from("tasks")
        .insert([{text: trimmed, completed: false, due_date: formattedDate}]);

    if(error) {
        console.error("Error inserting task:", error.message);
    }

    onAddTask?.();
    handleClose();
  };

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
            onChange={(e) => setTaskText(e.target.value)}
            autoFocus
          />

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
              disabled={!taskText.trim()}
            >
              Adaugă
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
