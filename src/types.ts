// =====================================================
// OPENDOCS TYPE DEFINITIONS
// =====================================================

export type PermissionLevel = 'viewer' | 'editor' | 'admin';
export type PermissionStatus = 'pending' | 'accepted' | 'declined' | 'revoked';

export interface User {
  id: string;
  email: string;
  created_at?: string;
}

export interface Document {
  id: string;
  title: string;
  description?: string;
  file_path: string;
  uploaded_by: string;
  uploaded_email?: string;
  is_public: boolean;
  upload_date: string;
  updated_at: string;
  file_size?: number;
  file_type: string;
  download_count: number;
}

export interface Folder {
  id: string;
  name: string;
  description?: string;
  owner_id: string;
  owner_email?: string;
  parent_folder_id?: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  document_count: number;
}

export interface FolderPermission {
  id: string;
  folder_id: string;
  user_id: string;
  user_email?: string;
  granted_by: string;
  granted_by_email?: string;
  permission_level: PermissionLevel;
  can_add_documents: boolean;
  can_remove_documents: boolean;
  can_manage_subfolders: boolean;
  can_change_visibility: boolean;
  can_invite_users: boolean;
  status: PermissionStatus;
  created_at: string;
  updated_at: string;
}

export interface FolderDocument {
  id: string;
  folder_id: string;
  document_id: string;
  added_by: string;
  added_at: string;
  position: number;
  document?: Document;
}

export interface FolderActivity {
  id: string;
  folder_id: string;
  user_id: string;
  user_email?: string;
  action: string;
  details?: Record<string, any>;
  created_at: string;
}

export interface FolderPathItem {
  id: string;
  name: string;
  level: number;
}

export interface FolderWithPermissions extends Folder {
  user_permission?: FolderPermission;
  is_owner: boolean;
  can_edit: boolean;
}

export interface InviteUserData {
  email: string;
  permission_level: PermissionLevel;
  can_add_documents: boolean;
  can_remove_documents: boolean;
  can_manage_subfolders: boolean;
  can_change_visibility: boolean;
  can_invite_users: boolean;
}

// UI State types
export interface FolderTreeNode extends Folder {
  children: FolderTreeNode[];
  isExpanded?: boolean;
}

export interface BreadcrumbItem {
  id: string;
  name: string;
  onClick: () => void;
}