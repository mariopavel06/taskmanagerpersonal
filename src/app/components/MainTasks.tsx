"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarCheck2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { updateRecurringInterval } from "../../lib/recurringTasks";

import styles from "./MainTasks.module.css";
import TaskCard from "./TaskCard";
import Loading from "../loading";
import EditRecurringModal from "./EditRecurringModal";

interface Task {
  id: number;
  text: string;
  completed: boolean;
  due_date?: string;
  recurring?: number;
  isPreview?: boolean;
}

type TaskListType = "tasks" | "unfinished" | "recurring";

interface MainTaskProps {
  refreshKey: number;
  selectedDate: Date;
}

function addDaysToDateStr(dateStr: string, daysToAdd: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(year, month - 1, day + daysToAdd);
  return d.toLocaleDateString("en-CA");
}

function getDaysDiff(startDateStr: string, endDateStr: string): number {
  const [y1, m1, d1] = startDateStr.split("-").map(Number);
  const [y2, m2, d2] = endDateStr.split("-").map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

export default function MainTasks({ refreshKey, selectedDate }: MainTaskProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [unfinishedTasks, setUnfinishedTasks] = useState<Task[]>([]);
  const [recurringTasks, setRecurringTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [localRefresh, setLocalRefresh] = useState(0);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const togglingIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const formattedSelectedDate = selectedDate.toLocaleDateString("en-CA");
    const formattedTodayDate = new Date().toLocaleDateString("en-CA");

    async function fetchTasksForDate() {
      setIsLoading(true);
      // 1. Fetch tasks explicitly due on the selected date and split regular vs recurring
      const { data: directTasks, error: directError } = await supabase
        .from("tasks")
        .select("*")
        .eq("due_date", formattedSelectedDate);

      let directRecurring: Task[] = [];

      if (directError) {
        console.error("Error fetching tasks: ", directError.message);
      } else if (directTasks) {
        const regularTasks = directTasks.filter(
          (t) => !t.recurring || t.recurring <= 0,
        );
        directRecurring = directTasks.filter(
          (t) => t.recurring && t.recurring > 0,
        );
        setTasks(regularTasks);
      }

      // 2. If viewing today, fetch any uncompleted tasks from previous days
      if (formattedSelectedDate === formattedTodayDate) {
        const { data: overdueData, error: overdueError } = await supabase
          .from("tasks")
          .select("*")
          .eq("completed", false)
          .lt("due_date", formattedTodayDate);

        if (overdueError) {
          console.error(
            "Error fetching previous uncompleted tasks:",
            overdueError.message,
          );
        } else if (overdueData) {
          setUnfinishedTasks(overdueData);
        }
      } else {
        setUnfinishedTasks([]);
      }

      // 3. Populate recurringTasks with direct recurring rows + future projected occurrences
      if (formattedSelectedDate > formattedTodayDate) {
        const { data: activeRecurring, error: recError } = await supabase
          .from("tasks")
          .select("*")
          .gt("recurring", 0)
          .eq("completed", false)
          .lt("due_date", formattedSelectedDate)
          .order("due_date", { ascending: true });

        if (recError) {
          console.error("Error fetching recurring tasks:", recError.message);
          setRecurringTasks(directRecurring);
        } else if (activeRecurring) {
          const directTexts = new Set(
            (directTasks ?? []).map((t) => t.text.toLowerCase()),
          );
          const seenRecurringTexts = new Set<string>();

          const dueOnSelectedDate: Task[] = activeRecurring
            .filter((task) => {
              if (!task.due_date || !task.recurring) return false;

              const normalizedText = task.text.toLowerCase();
              if (
                directTexts.has(normalizedText) ||
                seenRecurringTexts.has(normalizedText)
              ) {
                return false;
              }

              // Keep only one active recurring chain per task text
              seenRecurringTexts.add(normalizedText);

              const anchorDate =
                task.due_date < formattedTodayDate
                  ? formattedTodayDate
                  : task.due_date;
              const diff = getDaysDiff(anchorDate, formattedSelectedDate);
              return diff > 0 && diff % task.recurring === 0;
            })
            .map((task) => ({ ...task, isPreview: true }));

          setRecurringTasks([...directRecurring, ...dueOnSelectedDate]);
        }
      } else {
        setRecurringTasks(directRecurring);
      }

      setIsLoading(false);
    }

    fetchTasksForDate();
  }, [refreshKey, selectedDate, localRefresh]);

  const spawnNextRecurringTask = async (task: Task) => {
    if (!task.recurring || task.recurring <= 0) return;

    const formattedTodayDate = new Date().toLocaleDateString("en-CA");
    const baseDate =
      task.due_date && task.due_date > formattedTodayDate
        ? task.due_date
        : formattedTodayDate;
    const nextDueDate = addDaysToDateStr(baseDate, task.recurring);

    // Check if any future uncompleted row already exists for this task text
    const { data: existingFuture } = await supabase
      .from("tasks")
      .select("id")
      .eq("text", task.text)
      .eq("completed", false)
      .gt("due_date", baseDate)
      .neq("id", task.id);

    if (existingFuture && existingFuture.length > 0) {
      const [keepRow, ...extraRows] = existingFuture;

      // Keep one future row synced to the latest due_date & recurring interval
      await supabase
        .from("tasks")
        .update({ due_date: nextDueDate, recurring: task.recurring })
        .eq("id", keepRow.id);

      // Clean up any extra duplicate future rows
      if (extraRows.length > 0) {
        await supabase
          .from("tasks")
          .delete()
          .in(
            "id",
            extraRows.map((row) => row.id),
          );
      }
      return;
    }

    const { error } = await supabase.from("tasks").insert([
      {
        text: task.text,
        completed: false,
        due_date: nextDueDate,
        recurring: task.recurring,
      },
    ]);

    if (error) {
      console.error("Error spawning next recurring task:", error.message);
    }
  };

  const removeSpawnedRecurringTask = async (task: Task) => {
    if (!task.recurring || task.recurring <= 0) return;

    const formattedTodayDate = new Date().toLocaleDateString("en-CA");
    const baseDate =
      task.due_date && task.due_date > formattedTodayDate
        ? task.due_date
        : formattedTodayDate;

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("text", task.text)
      .eq("completed", false)
      .gt("due_date", baseDate)
      .neq("id", task.id);

    if (error) {
      console.error("Error removing spawned recurring task:", error.message);
    }
  };

  const formattedSelectedDate = selectedDate.toLocaleDateString("en-CA");
  const formattedTodayDate = new Date().toLocaleDateString("en-CA");
  const isSelectedToday = formattedSelectedDate === formattedTodayDate;
  const isPastDate = formattedSelectedDate < formattedTodayDate;

  const handleToggleTask = async (
    task: Task,
    nextCompleted: boolean,
    listType: TaskListType,
  ) => {
    if (task.recurring && task.recurring > 0 && !isSelectedToday) {
      return;
    }

    if (togglingIdsRef.current.has(task.id)) {
      return;
    }

    togglingIdsRef.current.add(task.id);

    try {
      if (listType === "tasks") {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === task.id ? { ...t, completed: nextCompleted } : t,
          ),
        );
      } else if (listType === "unfinished") {
        setUnfinishedTasks((prev) =>
          prev.map((t) =>
            t.id === task.id ? { ...t, completed: nextCompleted } : t,
          ),
        );
      } else {
        setRecurringTasks((prev) =>
          prev.map((t) =>
            t.id === task.id ? { ...t, completed: nextCompleted } : t,
          ),
        );
      }

      const { error } = await supabase
        .from("tasks")
        .update({ completed: nextCompleted })
        .eq("id", task.id);

      if (error) {
        console.error("Error updating task state:", error.message);
        return;
      }

      if (task.recurring && task.recurring > 0) {
        if (nextCompleted) {
          await spawnNextRecurringTask(task);
        } else {
          await removeSpawnedRecurringTask(task);
        }
      }
    } finally {
      togglingIdsRef.current.delete(task.id);
    }
  };

  const handleUpdateRecurringInterval = async (
    task: Task,
    newInterval: number,
  ) => {
    setEditingTask(null);

    const updated = await updateRecurringInterval(task, newInterval);
    if (updated) {
      setLocalRefresh((prev) => prev + 1);
    }
  };

  const handleDeleteTask = async (taskId: number, listType: TaskListType) => {
    if (listType === "tasks") {
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
    } else if (listType === "unfinished") {
      setUnfinishedTasks((prev) => prev.filter((task) => task.id !== taskId));
    } else {
      setRecurringTasks((prev) => prev.filter((task) => task.id !== taskId));
    }

    const { error } = await supabase.from("tasks").delete().eq("id", taskId);

    if (error) {
      console.error("Error deleting task:", error.message);
      return;
    }

    if (listType === "recurring") {
      setLocalRefresh((prev) => prev + 1);
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  const hasNoTasks =
    tasks.length === 0 &&
    unfinishedTasks.length === 0 &&
    recurringTasks.length === 0;

  const unfinishedTasksTitle = (
    <div className={styles.specialTasks}>
      <span className={`${styles.sectionDot} ${styles.overdueDot}`} />
      <h2 className={styles.specialTasksTitle}>Overdue Tasks</h2>
      <span className={styles.sectionCount}>{unfinishedTasks.length}</span>
      <div className={styles.sectionLine} />
    </div>
  );

  const recurringTasksTitle = (
    <div className={styles.specialTasks}>
      <span className={`${styles.sectionDot} ${styles.recurringDot}`} />
      <h2 className={styles.specialTasksTitle}>Recurring Tasks</h2>
      <span className={styles.sectionCount}>{recurringTasks.length}</span>
      <div className={styles.sectionLine} />
    </div>
  );

  return (
    <div className={styles.tasks}>
      {hasNoTasks && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIconWrapper}>
            <CalendarCheck2 size={26} strokeWidth={1.8} />
          </div>
          <p className={styles.emptyTitle}>No tasks for this day</p>
          <p className={styles.emptySubtitle}>
            {isPastDate
              ? "Nothing was scheduled for this day."
              : "Tap the + button below to add a new task."}
          </p>
        </div>
      )}
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          text={task.text}
          completed={task.completed}
          onToggle={(nextCompleted) =>
            handleToggleTask(task, nextCompleted, "tasks")
          }
          onDelete={() => handleDeleteTask(task.id, "tasks")}
        />
      ))}

      {unfinishedTasks.length !== 0 ? unfinishedTasksTitle : ""}

      {unfinishedTasks.map((task) => {
        const isTaskRecurring = Boolean(task.recurring && task.recurring > 0);
        return (
          <TaskCard
            key={task.id}
            text={task.text}
            completed={task.completed}
            previouslyUncompleted={true}
            isRecurring={isTaskRecurring}
            recurringDays={task.recurring}
            onEditRecurring={
              isTaskRecurring ? () => setEditingTask(task) : undefined
            }
            onToggle={(nextCompleted) =>
              handleToggleTask(task, nextCompleted, "unfinished")
            }
            onDelete={() => handleDeleteTask(task.id, "unfinished")}
          />
        );
      })}

      {recurringTasks.length !== 0 ? recurringTasksTitle : ""}
      {recurringTasks.map((task) => (
        <TaskCard
          key={task.isPreview ? `recurring-preview-${task.id}` : task.id}
          text={task.text}
          completed={task.isPreview ? false : task.completed}
          isRecurring={true}
          recurringDays={task.recurring}
          onEditRecurring={() => setEditingTask(task)}
          onToggle={
            !task.isPreview && isSelectedToday
              ? (nextCompleted) =>
                  handleToggleTask(task, nextCompleted, "recurring")
              : undefined
          }
          onDelete={
            task.isPreview
              ? undefined
              : () => handleDeleteTask(task.id, "recurring")
          }
        />
      ))}

      {editingTask && (
        <EditRecurringModal
          taskText={editingTask.text}
          initialInterval={editingTask.recurring ?? 1}
          onSave={(newInterval) =>
            handleUpdateRecurringInterval(editingTask, newInterval)
          }
          onClose={() => setEditingTask(null)}
        />
      )}

      <div className={styles.completionRate}>
        <div className={styles.completed}></div>
      </div>
    </div>
  );
}
