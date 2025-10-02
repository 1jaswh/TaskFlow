import { useState, useEffect } from 'react';
import { supabase, Workspace } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Briefcase, Plus, X } from 'lucide-react';

type Props = {
  selectedWorkspaceId: string | null;
  onWorkspaceChange: (workspaceId: string | null) => void;
};

export function WorkspaceSelector({ selectedWorkspaceId, onWorkspaceChange }: Props) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newWorkspaceDesc, setNewWorkspaceDesc] = useState('');

  useEffect(() => {
    loadWorkspaces();
  }, []);

  async function loadWorkspaces() {
    const { data } = await supabase.from('workspaces').select('*').order('created_at', { ascending: false });
    if (data) {
      setWorkspaces(data);
      if (data.length > 0 && !selectedWorkspaceId) {
        onWorkspaceChange(data[0].id);
      }
    }
  }

  async function createWorkspace() {
    if (!newWorkspaceName.trim() || !user) return;

    const { data: workspace, error } = await supabase
      .from('workspaces')
      .insert({
        name: newWorkspaceName,
        description: newWorkspaceDesc || null,
        owner_id: user.id,
      })
      .select()
      .single();

    if (workspace && !error) {
      await supabase.from('workspace_members').insert({
        workspace_id: workspace.id,
        user_id: user.id,
        role: 'owner',
      });

      setWorkspaces([workspace, ...workspaces]);
      onWorkspaceChange(workspace.id);
      setShowCreateModal(false);
      setNewWorkspaceName('');
      setNewWorkspaceDesc('');
    }
  }

  const selectedWorkspace = workspaces.find((w) => w.id === selectedWorkspaceId);

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
      >
        <Briefcase className="w-5 h-5 text-slate-600" />
        <span className="font-medium text-slate-900">
          {selectedWorkspace?.name || 'Select Workspace'}
        </span>
      </button>

      {showDropdown && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-200 z-20">
          <div className="p-2 max-h-80 overflow-y-auto">
            {workspaces.map((workspace) => (
              <button
                key={workspace.id}
                onClick={() => {
                  onWorkspaceChange(workspace.id);
                  setShowDropdown(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 transition ${
                  workspace.id === selectedWorkspaceId ? 'bg-blue-50 text-blue-600' : ''
                }`}
              >
                <div className="font-medium">{workspace.name}</div>
                {workspace.description && (
                  <div className="text-xs text-slate-500 mt-1">{workspace.description}</div>
                )}
              </button>
            ))}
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
              <span className="font-medium">Create Workspace</span>
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900">Create Workspace</h3>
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
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="My Team"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description (optional)
                </label>
                <textarea
                  value={newWorkspaceDesc}
                  onChange={(e) => setNewWorkspaceDesc(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  rows={3}
                  placeholder="What is this workspace for?"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={createWorkspace}
                  disabled={!newWorkspaceName.trim()}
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
