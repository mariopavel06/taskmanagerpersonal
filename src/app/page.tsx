"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

import styles from "./page.module.css";

import MainTasks from "./components/MainTasks";
import CompletedTasks from "./components/CompletedTasks";
import DayCard from "./components/DayCard";
import AddTask from "./components/AddTask";
import TaskAdder from "./components/TaskAdder";
import Login from "./components/Login";

export default function Home() {
  const today = new Date();

  const activeDayRef = useRef<HTMLButtonElement>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [taskAdder, setTaskAdder] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState(today);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const selectedYear = selectedDate.getFullYear();
  const selectedMonthIndex = selectedDate.getMonth();

  const rawCurrentMonth = selectedDate.toLocaleDateString("ro-RO", {
    month: "long",
  });

  const month =
    rawCurrentMonth.slice(0, 1).toUpperCase() + rawCurrentMonth.slice(1);

  const daysInCurrentMonth = new Date(
    selectedYear,
    selectedMonthIndex + 1,
    0,
  ).getDate();

  const monthDays = () => {
    const days: { number: number; name: string }[] = [];
    for (let i = 1; i <= daysInCurrentMonth; i++) {
      const day = new Date(selectedYear, selectedMonthIndex, i);
      const dayName = day.toLocaleDateString("ro-RO", {
        weekday: "short",
      });

      days.push({ number: i, name: dayName });
    }

    return days;
  };

  const handleChangeMonth = (offset: number) => {
    const targetMonthDate = new Date(
      selectedYear,
      selectedMonthIndex + offset,
      1,
    );
    const isCurrentMonth =
      targetMonthDate.getFullYear() === today.getFullYear() &&
      targetMonthDate.getMonth() === today.getMonth();

    setSelectedDate(
      new Date(
        targetMonthDate.getFullYear(),
        targetMonthDate.getMonth(),
        isCurrentMonth ? today.getDate() : 1,
      ),
    );
  };

  useEffect(() => {
    if (!session) return;
    activeDayRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [selectedDate, session]);

  if (authLoading) {
    return null;
  }

  if (!session) {
    return <Login />;
  }

  const formattedTodayDate = today.toLocaleDateString("en-CA");
  const formattedSelectedDate = selectedDate.toLocaleDateString("en-CA");

  const canAddTaskAppear = formattedTodayDate <= formattedSelectedDate;

  return (
    <main className={styles.tasksContainer}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div className={styles.titleGroup}>
            <h1 className={styles.title}>Task-uri</h1>
            <span className={styles.yearBadge}>{selectedYear}</span>
          </div>

          <div className={styles.headerActions}>
            <div className={styles.monthSwitcher}>
              <button
                type="button"
                aria-label="Previous month"
                className={styles.monthNavBtn}
                onClick={() => handleChangeMonth(-1)}
              >
                <ChevronLeft size={18} strokeWidth={2.2} />
              </button>

              <span className={styles.monthLabel}>{month}</span>

              <button
                type="button"
                aria-label="Next month"
                className={styles.monthNavBtn}
                onClick={() => handleChangeMonth(1)}
              >
                <ChevronRight size={18} strokeWidth={2.2} />
              </button>
            </div>

            <button
              type="button"
              aria-label="Deconectare"
              title="Deconectare"
              className={styles.logoutBtn}
              onClick={() => supabase.auth.signOut()}
            >
              <LogOut size={17} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      </header>

      <div className={styles.daySelector}>
        <div className={styles.monthDaysWrapper}>
          {monthDays().map((day) => {
            const isSelected = day.number === selectedDate.getDate();
            const isToday =
              selectedYear === today.getFullYear() &&
              selectedMonthIndex === today.getMonth() &&
              day.number === today.getDate();

            return (
              <DayCard
                key={`${selectedYear}-${selectedMonthIndex}-${day.number}`}
                ref={isSelected ? activeDayRef : null}
                number={day.number}
                name={day.name}
                isActive={isSelected}
                isToday={isToday}
                onClick={() =>
                  setSelectedDate(
                    new Date(selectedYear, selectedMonthIndex, day.number),
                  )
                }
              />
            );
          })}
        </div>
      </div>

      <div className={styles.tasksDisplay}>
        <MainTasks refreshKey={refreshKey} selectedDate={selectedDate} />
      </div>

      {canAddTaskAppear && <AddTask setTaskAdder={setTaskAdder}/>}
      {taskAdder && (
        <TaskAdder
          setTaskAdder={setTaskAdder}
          onAddTask={() => setRefreshKey((prev) => prev + 1)}
          setSelectedDate={setSelectedDate}
          selectedDate={selectedDate}
        />
      )}
    </main>
  );
}
