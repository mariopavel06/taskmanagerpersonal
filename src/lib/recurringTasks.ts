import { supabase } from "./supabase";

export interface RecurringTaskItem {
  id: number;
  text: string;
}

export async function updateRecurringInterval(
  task: RecurringTaskItem,
  newInterval: number,
): Promise<boolean> {
  const { error } = await supabase
    .from("tasks")
    .update({ recurring: newInterval })
    .eq("id", task.id);

  if (error) {
    console.error("Error updating recurring interval:", error.message);
    return false;
  }

  // Fallback cleanup: remove any other stale uncompleted duplicate rows for this same task
  const { error: cleanupError } = await supabase
    .from("tasks")
    .delete()
    .eq("text", task.text)
    .eq("completed", false)
    .neq("id", task.id);

  if (cleanupError) {
    console.error(
      "Error cleaning up duplicate recurring rows:",
      cleanupError.message,
    );
  }

  return true;
}
