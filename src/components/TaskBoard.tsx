import { useState, useEffect } from 'react';
import { supabase, TaskList, Task, Profile } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { TaskCard } from './TaskCard';
import { TaskListColumn } from './TaskListColumn';
import { Plus, LogOut, Users, LayoutGrid } from 'lucide-react';
import { WorkspaceSelector } from './WorkspaceSelector';
import { ProjectSelector } from './ProjectSelector';
import { CreateTaskModal } from './CreateTaskModal';
import { TaskDetailModal } from './TaskDetailModal';

export function TaskBoard() {
  const { profile, signOut } = useAuth();
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [taskLists, setTaskLists] = useState<TaskList[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  useEffect(() => {
    loadProfiles();
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      loadTaskLists();
      loadTasks();
    } else {
      setTaskLists([]);
      setTasks([]);
      setLoading(false);
    }
  }, [selectedProjectId]);

  async function loadProfiles() {
    const { data } = await supabase.from('profiles').select('*');
    if (data) setProfiles(data);
  }

  async function loadTaskLists() {
    setLoading(true);
    const { data } = await supabase
      .from('task_lists')
      .select('*')
      .eq('project_id', selectedProjectId!)
      .order('position');

    if (data) setTaskLists(data);
    setLoading(false);
  }

  async function loadTasks() {
    if (!selectedProjectId) return;

    const { data: listsData } = await supabase
      .from('task_lists')
      .select('id')
      .eq('project_id', selectedProjectId);

    if (!listsData) return;

    const listIds = listsData.map((l) => l.id);
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .in('list_id', listIds)
      .order('position');

    if (data) setTasks(data);
  }

  async function createTaskList(name: string) {
    if (!selectedProjectId) return;

    const maxPosition = Math.max(...taskLists.map((l) => l.position), -1);
    const { data, error } = await supabase
      .from('task_lists')
      .insert({
        project_id: selectedProjectId,
        name,
        position: maxPosition + 1,
      })
      .select()
      .single();

    if (data && !error) {
      setTaskLists([...taskLists, data]);
    }
  }

  async function handleDragStart(task: Task) {
    setDraggedTask(task);
  }

  async function handleDragOver(e: React.DragEvent, listId: string) {
    e.preventDefault();
    e.currentTarget.classList.add('bg-blue-50');
  }

  async function handleDragLeave(e: React.DragEvent) {
    e.currentTarget.classList.remove('bg-blue-50');
  }

  async function handleDrop(e: React.DragEvent, targetListId: string) {
    e.preventDefault();
    e.currentTarget.classList.remove('bg-blue-50');

    if (!draggedTask) return;

    const tasksInTargetList = tasks.filter((t) => t.list_id === targetListId);
    const maxPosition = Math.max(...tasksInTargetList.map((t) => t.position), -1);

    const { error } = await supabase
      .from('tasks')
      .update({ list_id: targetListId, position: maxPosition + 1 })
      .eq('id', draggedTask.id);

    if (!error) {
      setTasks(
        tasks.map((t) =>
          t.id === draggedTask.id
            ? { ...t, list_id: targetListId, position: maxPosition + 1 }
            : t
        )
      );
    }

    setDraggedTask(null);
  }

  async function handleTaskCreate(task: Task) {
    setTasks([...tasks, task]);
    setShowCreateTask(false);
  }

  async function handleTaskUpdate(updatedTask: Task) {
    setTasks(tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
  }

  async function handleTaskDelete(taskId: string) {
    await supabase.from('tasks').delete().eq('id', taskId);
    setTasks(tasks.filter((t) => t.id !== taskId));
    setSelectedTask(null);
  }

  function openCreateTask(listId: string) {
    setSelectedListId(listId);
    setShowCreateTask(true);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-screen-2xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500 p-2 rounded-lg">
                  <LayoutGrid className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900">TaskFlow</h1>
              </div>
              <div className="flex items-center gap-3 ml-8">
                <WorkspaceSelector
                  selectedWorkspaceId={selectedWorkspaceId}
                  onWorkspaceChange={setSelectedWorkspaceId}
                />
                {selectedWorkspaceId && (
                  <ProjectSelector
                    workspaceId={selectedWorkspaceId}
                    selectedProjectId={selectedProjectId}
                    onProjectChange={setSelectedProjectId}
                  />
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-lg">
                <Users className="w-5 h-5 text-slate-600" />
                <span className="text-sm font-medium text-slate-900">{profile?.full_name}</span>
              </div>
              <button
                onClick={() => signOut()}
                className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
              >
                <LogOut className="w-5 h-5" />
                <span className="text-sm font-medium">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto p-6">
        {!selectedProjectId ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="bg-slate-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <LayoutGrid className="w-10 h-10 text-slate-400" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 mb-2">
                Select a project to get started
              </h2>
              <p className="text-slate-600">
                Choose a workspace and project from the header to view tasks
              </p>
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-blue-500"></div>
          </div>
        ) : (
          <div className="flex gap-6 overflow-x-auto pb-6">
            {taskLists.map((list) => (
              <TaskListColumn
                key={list.id}
                list={list}
                tasks={tasks.filter((t) => t.list_id === list.id)}
                profiles={profiles}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onTaskClick={setSelectedTask}
                onCreateTask={() => openCreateTask(list.id)}
              />
            ))}
            <button
              onClick={() => {
                const name = prompt('Enter list name:');
                if (name) createTaskList(name);
              }}
              className="min-w-80 h-fit bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Plus className="w-5 h-5" />
              <span className="font-medium">Add List</span>
            </button>
          </div>
        )}
      </main>

      {showCreateTask && selectedListId && (
        <CreateTaskModal
          listId={selectedListId}
          profiles={profiles}
          onClose={() => setShowCreateTask(false)}
          onCreate={handleTaskCreate}
        />
      )}

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          profiles={profiles}
          onClose={() => setSelectedTask(null)}
          onUpdate={handleTaskUpdate}
          onDelete={handleTaskDelete}
        />
      )}
    </div>
  );
}
