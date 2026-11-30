"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

import styles from "./MainTasks.module.css";
import TaskCard from "./TaskCard";
import Loading from "../loading";

interface Task {
  id: number;
  text: string;
  completed: boolean;
  due_date?: string;
  recurring?: number;
}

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

  useEffect(() => {
    const formattedSelectedDate = selectedDate.toLocaleDateString("en-CA");
    const formattedTodayDate = new Date().toLocaleDateString("en-CA");

    async function fetchTasksForDate() {
      setIsLoading(true);
      // 1. Fetch tasks explicitly due on the selected date
      const { data: directTasks, error: directError } = await supabase
        .from("tasks")
        .select("*")
        .eq("due_date", formattedSelectedDate);

      if (directError) {
        console.error("Error fetching tasks: ", directError.message);
      } else if (directTasks) {
        setTasks(directTasks);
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

      // 3. If viewing a future date, project active recurring tasks that fall on selectedDate
      if (formattedSelectedDate > formattedTodayDate) {
        const { data: activeRecurring, error: recError } = await supabase
          .from("tasks")
          .select("*")
          .gt("recurring", 0)
          .eq("completed", false)
          .lt("due_date", formattedSelectedDate);

        if (recError) {
          console.error("Error fetching recurring tasks:", recError.message);
        } else if (activeRecurring) {
          const directTexts = new Set(
            (directTasks ?? []).map((t) => t.text.toLowerCase()),
          );

          const dueOnSelectedDate = activeRecurring.filter((task) => {
            if (!task.due_date || !task.recurring) return false;
            if (directTexts.has(task.text.toLowerCase())) return false;

            // Anchor from today if the recurring task is currently overdue, otherwise from its due_date
            const anchorDate =
              task.due_date < formattedTodayDate
                ? formattedTodayDate
                : task.due_date;
            const diff = getDaysDiff(anchorDate, formattedSelectedDate);
            return diff > 0 && diff % task.recurring === 0;
          });

          setRecurringTasks(dueOnSelectedDate);
        }
      } else {
        setRecurringTasks([]);
      }

      setIsLoading(false);
    }

    fetchTasksForDate();
  }, [refreshKey, selectedDate]);

  const spawnNextRecurringTask = async (task: Task) => {
    if (!task.recurring || task.recurring <= 0) return;

    const formattedTodayDate = new Date().toLocaleDateString("en-CA");
    const baseDate =
      task.due_date && task.due_date > formattedTodayDate
        ? task.due_date
        : formattedTodayDate;
    const nextDueDate = addDaysToDateStr(baseDate, task.recurring);

    // Avoid inserting a duplicate if the next occurrence already exists
    const { data: existing } = await supabase
      .from("tasks")
      .select("id")
      .eq("text", task.text)
      .eq("due_date", nextDueDate)
      .limit(1);

    if (existing && existing.length > 0) return;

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

  const handleToggleTask = async (
    task: Task,
    nextCompleted: boolean,
    isUnfinished: boolean,
  ) => {
    if (!isUnfinished) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, completed: nextCompleted } : t,
        ),
      );
    } else {
      setUnfinishedTasks((prev) =>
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

    if (nextCompleted && task.recurring && task.recurring > 0) {
      await spawnNextRecurringTask(task);
    }
  };

  const handleDeleteTask = async (taskId: number, isUnfinished: boolean) => {
    if (!isUnfinished) {
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
    } else {
      setUnfinishedTasks((prev) => prev.filter((task) => task.id !== taskId));
    }
    setRecurringTasks((prev) => prev.filter((task) => task.id !== taskId));

    const { error } = await supabase.from("tasks").delete().eq("id", taskId);

    if (error) {
      console.error("Error deleting task:", error.message);
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className={styles.tasks}>
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          text={task.text}
          completed={task.completed}
          isRecurring={Boolean(task.recurring && task.recurring > 0)}
          recurringDays={task.recurring}
          onToggle={(nextCompleted) =>
            handleToggleTask(task, nextCompleted, false)
          }
          onDelete={() => handleDeleteTask(task.id, false)}
        />
      ))}

      {unfinishedTasks.map((task) => (
        <TaskCard
          key={task.id}
          text={task.text}
          completed={task.completed}
          previouslyUncompleted={true}
          isRecurring={Boolean(task.recurring && task.recurring > 0)}
          recurringDays={task.recurring}
          onToggle={(nextCompleted) =>
            handleToggleTask(task, nextCompleted, true)
          }
          onDelete={() => handleDeleteTask(task.id, true)}
        />
      ))}

      {recurringTasks.map((task) => (
        <TaskCard
          key={`recurring-preview-${task.id}`}
          text={task.text}
          completed={false}
          isRecurring={true}
          recurringDays={task.recurring}
          onDelete={() => handleDeleteTask(task.id, false)}
        />
      ))}

      <div className={styles.completionRate}>
        <div className={styles.completed}></div>
      </div>
    </div>
  );
}
