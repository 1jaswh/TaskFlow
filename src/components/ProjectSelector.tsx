import { useState, useEffect } from 'react';
import { supabase, Project } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Folder, Plus, X } from 'lucide-react';

type Props = {
  workspaceId: string;
  selectedProjectId: string | null;
  onProjectChange: (projectId: string | null) => void;
};

const projectColors = [
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#6366F1',
];

export function ProjectSelector({ workspaceId, selectedProjectId, onProjectChange }: Props) {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [selectedColor, setSelectedColor] = useState(projectColors[0]);

  useEffect(() => {
    if (workspaceId) {
      loadProjects();
    } else {
      setProjects([]);
      onProjectChange(null);
    }
  }, [workspaceId]);

  async function loadProjects() {
    const { data } = await supabase
      .from('projects')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });

    if (data) {
      setProjects(data);
      if (data.length > 0 && !selectedProjectId) {
        onProjectChange(data[0].id);
      } else if (data.length === 0) {
        onProjectChange(null);
      }
    }
  }

  async function createProject() {
    if (!newProjectName.trim() || !user) return;

    const { data: project, error } = await supabase
      .from('projects')
      .insert({
        workspace_id: workspaceId,
        name: newProjectName,
        description: newProjectDesc || null,
        color: selectedColor,
        created_by: user.id,
      })
      .select()
      .single();

    if (project && !error) {
      await supabase.from('task_lists').insert([
        { project_id: project.id, name: 'To Do', position: 0 },
        { project_id: project.id, name: 'In Progress', position: 1 },
        { project_id: project.id, name: 'Done', position: 2 },
      ]);

      setProjects([project, ...projects]);
      onProjectChange(project.id);
      setShowCreateModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      setSelectedColor(projectColors[0]);
    }
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
      >
        <Folder className="w-5 h-5" style={{ color: selectedProject?.color || '#64748b' }} />
        <span className="font-medium text-slate-900">
          {selectedProject?.name || 'Select Project'}
        </span>
      </button>

      {showDropdown && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-200 z-20">
          <div className="p-2 max-h-80 overflow-y-auto">
            {projects.length === 0 ? (
              <div className="px-3 py-4 text-center text-slate-500 text-sm">
                No projects yet. Create one to get started!
              </div>
            ) : (
              projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => {
                    onProjectChange(project.id);
                    setShowDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 transition ${
                    project.id === selectedProjectId ? 'bg-blue-50 text-blue-600' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="font-medium">{project.name}</span>
                  </div>
                  {project.description && (
                    <div className="text-xs text-slate-500 mt-1 ml-5">{project.description}</div>
                  )}
                </button>
              ))
            )}
          </div>
          <div className="border-t border-slate-200 p-2">
            <button
              onClick={() => {
                setShowCreateModal(true);
                setShowDropdown(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
            >
              <Plus className="w-5 h-5" />
              <span className="font-medium">Create Project</span>
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900">Create Project</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-slate-100 rounded transition"
              >
                <X className="w-6 h-6 text-slate-600" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Project Name
                </label>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Website Redesign"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description (optional)
                </label>
                <textarea
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  rows={3}
                  placeholder="What is this project about?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {projectColors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`w-10 h-10 rounded-lg transition ${
                        selectedColor === color ? 'ring-2 ring-offset-2 ring-slate-400' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={createProject}
                  disabled={!newProjectName.trim()}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
