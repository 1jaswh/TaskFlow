import { TaskList, Task, Profile } from '../lib/supabase';
import { TaskCard } from './TaskCard';
import { Plus } from 'lucide-react';

type Props = {
  list: TaskList;
  tasks: Task[];
  profiles: Profile[];
  onDragStart: (task: Task) => void;
  onDragOver: (e: React.DragEvent, listId: string) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, listId: string) => void;
  onTaskClick: (task: Task) => void;
  onCreateTask: () => void;
};

export function TaskListColumn({
  list,
  tasks,
  profiles,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onTaskClick,
  onCreateTask,
}: Props) {
  return (
    <div className="min-w-80 bg-slate-100 rounded-xl p-4 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-900">{list.name}</h3>
          <span className="bg-slate-200 text-slate-600 text-xs font-medium px-2 py-1 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={onCreateTask}
          className="p-1 hover:bg-slate-200 rounded transition"
          title="Add task"
        >
          <Plus className="w-5 h-5 text-slate-600" />
        </button>
      </div>

      <div
        className="flex-1 space-y-3 min-h-32 rounded-lg transition-colors"
        onDragOver={(e) => onDragOver(e, list.id)}
        onDragLeave={onDragLeave}
        onDrop={(e) => onDrop(e, list.id)}
      >
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            profiles={profiles}
            onDragStart={() => onDragStart(task)}
            onClick={() => onTaskClick(task)}
          />
        ))}
      </div>
    </div>
  );
}
