"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

import styles from "./MainTasks.module.css";
import TaskCard from "./TaskCard";

interface Task {
  id: number;
  text: string;
  completed: boolean;
  due_date?: string;
}

interface MainTaskProps {
  refreshKey: number;
  selectedDate: Date;
}

export default function MainTasks({ refreshKey, selectedDate }: MainTaskProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [unfinishedTasks, setUnfinishedTasks] = useState<Task[]>([]);

  useEffect(() => {
    const formattedSelectedDate = selectedDate.toLocaleDateString("en-CA");
    const formattedTodayDate = new Date().toLocaleDateString("en-CA");

    async function fetchTasks() {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("due_date", formattedSelectedDate);

      if (error) {
        console.error("Error fetching tasks: ", error.message);
      } else if (data) {
        setTasks(data);
      }
    }

    async function fetchPreviousUncompletedTasks() {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("completed", false)
        .lt("due_date", formattedTodayDate);

      if (error) {
        console.error(
          "Error fetching previous uncompleted tasks:",
          error.message,
        );
      } else if (data) {
        setUnfinishedTasks(data);
      }
    }

    fetchTasks();

    if (formattedSelectedDate === formattedTodayDate) {
      fetchPreviousUncompletedTasks();
    } else {
      setUnfinishedTasks([]);
    }
  }, [refreshKey, selectedDate]);

  const handleToggleTask = async (
    taskId: number,
    nextCompleted: boolean,
    isUnfinished: boolean,
  ) => {
    if (!isUnfinished) {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, completed: nextCompleted } : task,
        ),
      );
    } else {
      setUnfinishedTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, completed: nextCompleted } : task,
        ),
      );
    }
    const { error } = await supabase
      .from("tasks")
      .update({ completed: nextCompleted })
      .eq("id", taskId);

    if (error) {
      console.error("Error updating task state:", error.message);
    }
  };

  const handleDeleteTask = async (taskId: number, isUnfinished: boolean) => {
    if (!isUnfinished) {
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
    } else {
      setUnfinishedTasks((prev) => prev.filter((task) => task.id !== taskId));
    }

    const { error } = await supabase.from("tasks").delete().eq("id", taskId);

    if (error) {
      console.error("Error deleting task:", error.message);
    }
  };

  return (
    <div className={styles.tasks}>
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          text={task.text}
          completed={task.completed}
          onToggle={(nextCompleted) =>
            handleToggleTask(task.id, nextCompleted, false)
          }
          onDelete={() => handleDeleteTask(task.id, false)}
        />
      ))}

      {unfinishedTasks.map((task) => (
        <TaskCard
          key={task.id}
          text={task.text}
          completed={task.completed}
          onToggle={(nextCompleted) =>
            handleToggleTask(task.id, nextCompleted, true)
          }
          previouslyUncompleted={true}
          onDelete={() => handleDeleteTask(task.id, true)}
        />
      ))}

      <div className={styles.completionRate}>
        <div className={styles.completed}></div>
      </div>
    </div>
  );
}
