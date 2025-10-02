import { Task, Profile } from '../lib/supabase';
import { Calendar, Flag, User } from 'lucide-react';

type Props = {
  task: Task;
  profiles: Profile[];
  onDragStart: () => void;
  onClick: () => void;
};

const priorityColors = {
  low: 'text-slate-500 bg-slate-100',
  medium: 'text-blue-600 bg-blue-100',
  high: 'text-orange-600 bg-orange-100',
  urgent: 'text-red-600 bg-red-100',
};

export function TaskCard({ task, profiles, onDragStart, onClick }: Props) {
  const assignedProfile = profiles.find((p) => p.id === task.assigned_to);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onClick={onClick}
      className="bg-white rounded-lg p-4 shadow-sm hover:shadow-md cursor-pointer transition border border-slate-200 hover:border-blue-300"
    >
      <h4 className="font-medium text-slate-900 mb-2">{task.title}</h4>

      {task.description && (
        <p className="text-sm text-slate-600 mb-3 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <span
          className={`text-xs font-medium px-2 py-1 rounded-full ${
            priorityColors[task.priority]
          }`}
        >
          <Flag className="w-3 h-3 inline mr-1" />
          {task.priority}
        </span>

        {task.due_date && (
          <span className="text-xs text-slate-600 flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-full">
            <Calendar className="w-3 h-3" />
            {new Date(task.due_date).toLocaleDateString()}
          </span>
        )}

        {assignedProfile && (
          <span className="text-xs text-slate-700 flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-full ml-auto">
            <User className="w-3 h-3" />
            {assignedProfile.full_name?.split(' ')[0] || assignedProfile.email}
          </span>
        )}
      </div>
    </div>
  );
}
