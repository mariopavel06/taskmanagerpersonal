import { Dispatch, SetStateAction } from "react";
import styles from "./AddTask.module.css";
import { Plus } from "lucide-react";

interface AddTaskProps {
  setTaskAdder: Dispatch<SetStateAction<boolean>>;
}

export default function AddTask({ setTaskAdder }: AddTaskProps) {
  return (
    <div className={styles.buttonWrapper}>
      <button
        type="button"
        aria-label="Add task"
        className={styles.addTaskBtn}
        onClick={() => setTaskAdder((prevTaskAdder) => !prevTaskAdder)}
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>
    </div>
  );
}
