/*
  # Task Management Application Schema

  ## Overview
  Complete schema for a collaborative task management application with real-time updates,
  team collaboration, and task organization features.

  ## New Tables

  ### 1. `profiles`
  User profile information linked to auth.users
  - `id` (uuid, primary key, references auth.users)
  - `email` (text, unique, not null)
  - `full_name` (text)
  - `avatar_url` (text)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

  ### 2. `workspaces`
  Workspaces for organizing teams and projects
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `description` (text)
  - `owner_id` (uuid, references profiles, not null)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

  ### 3. `workspace_members`
  Junction table for workspace membership
  - `id` (uuid, primary key)
  - `workspace_id` (uuid, references workspaces, not null)
  - `user_id` (uuid, references profiles, not null)
  - `role` (text, default 'member', not null) - 'owner', 'admin', 'member'
  - `joined_at` (timestamptz, default now())
  - Unique constraint on (workspace_id, user_id)

  ### 4. `projects`
  Projects within workspaces
  - `id` (uuid, primary key)
  - `workspace_id` (uuid, references workspaces, not null)
  - `name` (text, not null)
  - `description` (text)
  - `color` (text, default '#3B82F6')
  - `created_by` (uuid, references profiles, not null)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

  ### 5. `task_lists`
  Lists/columns for organizing tasks (e.g., To Do, In Progress, Done)
  - `id` (uuid, primary key)
  - `project_id` (uuid, references projects, not null)
  - `name` (text, not null)
  - `position` (integer, not null, default 0)
  - `created_at` (timestamptz, default now())

  ### 6. `tasks`
  Individual tasks
  - `id` (uuid, primary key)
  - `list_id` (uuid, references task_lists, not null)
  - `title` (text, not null)
  - `description` (text)
  - `position` (integer, not null, default 0)
  - `priority` (text, default 'medium') - 'low', 'medium', 'high', 'urgent'
  - `due_date` (timestamptz)
  - `assigned_to` (uuid, references profiles)
  - `created_by` (uuid, references profiles, not null)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

  ### 7. `task_comments`
  Comments on tasks
  - `id` (uuid, primary key)
  - `task_id` (uuid, references tasks, not null)
  - `user_id` (uuid, references profiles, not null)
  - `content` (text, not null)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

  ## Security

  All tables have Row Level Security (RLS) enabled with comprehensive policies:

  ### Profiles
  - Users can view all profiles
  - Users can update only their own profile

  ### Workspaces
  - Users can view workspaces they are members of
  - Users can create new workspaces
  - Only owners can update or delete workspaces

  ### Workspace Members
  - Users can view members of workspaces they belong to
  - Owners and admins can add/remove members
  - Users can remove themselves from workspaces

  ### Projects
  - Users can view projects in workspaces they are members of
  - Workspace members can create projects
  - Project creators and workspace admins can update/delete projects

  ### Task Lists
  - Users can view lists in projects they have access to
  - Workspace members can create/update/delete lists

  ### Tasks
  - Users can view tasks in projects they have access to
  - Workspace members can create/update/delete tasks

  ### Task Comments
  - Users can view comments on tasks they have access to
  - Users can create comments
  - Users can update/delete their own comments

  ## Notes
  - All timestamps use `timestamptz` for timezone awareness
  - Foreign key constraints ensure data integrity
  - Unique constraints prevent duplicate memberships
  - Default values provide sensible fallbacks
  - Positions enable drag-and-drop ordering
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create workspaces table
CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  owner_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

-- Create workspace_members table (must be created before workspace policies reference it)
CREATE TABLE IF NOT EXISTS workspace_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'member' NOT NULL,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;

-- Now create workspace policies
CREATE POLICY "Users can view workspaces they are members of"
  ON workspaces FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspace_members
      WHERE workspace_members.workspace_id = workspaces.id
      AND workspace_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create workspaces"
  ON workspaces FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update workspaces"
  ON workspaces FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can delete workspaces"
  ON workspaces FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- Create workspace_members policies
CREATE POLICY "Users can view workspace members they share workspace with"
  ON workspace_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspace_members wm
      WHERE wm.workspace_id = workspace_members.workspace_id
      AND wm.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can add members"
  ON workspace_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspaces
      WHERE workspaces.id = workspace_members.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace admins can remove members"
  ON workspace_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspace_members wm
      WHERE wm.workspace_id = workspace_members.workspace_id
      AND wm.user_id = auth.uid()
      AND wm.role IN ('owner', 'admin')
    )
    OR auth.uid() = user_id
  );

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  color text DEFAULT '#3B82F6',
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view projects in their workspaces"
  ON projects FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workspace_members
      WHERE workspace_members.workspace_id = projects.workspace_id
      AND workspace_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace members can create projects"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workspace_members
      WHERE workspace_members.workspace_id = projects.workspace_id
      AND workspace_members.user_id = auth.uid()
    )
    AND auth.uid() = created_by
  );

CREATE POLICY "Workspace admins and creators can update projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM workspace_members
      WHERE workspace_members.workspace_id = projects.workspace_id
      AND workspace_members.user_id = auth.uid()
      AND workspace_members.role IN ('owner', 'admin')
    )
  )
  WITH CHECK (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM workspace_members
      WHERE workspace_members.workspace_id = projects.workspace_id
      AND workspace_members.user_id = auth.uid()
      AND workspace_members.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Workspace admins and creators can delete projects"
  ON projects FOR DELETE
  TO authenticated
  USING (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM workspace_members
      WHERE workspace_members.workspace_id = projects.workspace_id
      AND workspace_members.user_id = auth.uid()
      AND workspace_members.role IN ('owner', 'admin')
    )
  );

-- Create task_lists table
CREATE TABLE IF NOT EXISTS task_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE task_lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view lists in accessible projects"
  ON task_lists FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE p.id = task_lists.project_id
      AND wm.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace members can create lists"
  ON task_lists FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE p.id = task_lists.project_id
      AND wm.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace members can update lists"
  ON task_lists FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE p.id = task_lists.project_id
      AND wm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE p.id = task_lists.project_id
      AND wm.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace members can delete lists"
  ON task_lists FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE p.id = task_lists.project_id
      AND wm.user_id = auth.uid()
    )
  );

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid REFERENCES task_lists(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  position integer DEFAULT 0 NOT NULL,
  priority text DEFAULT 'medium',
  due_date timestamptz,
  assigned_to uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view tasks in accessible projects"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM task_lists tl
      JOIN projects p ON p.id = tl.project_id
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE tl.id = tasks.list_id
      AND wm.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace members can create tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM task_lists tl
      JOIN projects p ON p.id = tl.project_id
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE tl.id = tasks.list_id
      AND wm.user_id = auth.uid()
    )
    AND auth.uid() = created_by
  );

CREATE POLICY "Workspace members can update tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM task_lists tl
      JOIN projects p ON p.id = tl.project_id
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE tl.id = tasks.list_id
      AND wm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM task_lists tl
      JOIN projects p ON p.id = tl.project_id
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE tl.id = tasks.list_id
      AND wm.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace members can delete tasks"
  ON tasks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM task_lists tl
      JOIN projects p ON p.id = tl.project_id
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE tl.id = tasks.list_id
      AND wm.user_id = auth.uid()
    )
  );

-- Create task_comments table
CREATE TABLE IF NOT EXISTS task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view comments on accessible tasks"
  ON task_comments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tasks t
      JOIN task_lists tl ON tl.id = t.list_id
      JOIN projects p ON p.id = tl.project_id
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE t.id = task_comments.task_id
      AND wm.user_id = auth.uid()
    )
  );

CREATE POLICY "Workspace members can create comments"
  ON task_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM tasks t
      JOIN task_lists tl ON tl.id = t.list_id
      JOIN projects p ON p.id = tl.project_id
      JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
      WHERE t.id = task_comments.task_id
      AND wm.user_id = auth.uid()
    )
    AND auth.uid() = user_id
  );

CREATE POLICY "Users can update own comments"
  ON task_comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments"
  ON task_comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_workspace ON projects(workspace_id);
CREATE INDEX IF NOT EXISTS idx_task_lists_project ON task_lists(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_list ON tasks(list_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_task_comments_task ON task_comments(task_id);
