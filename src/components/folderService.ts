// =====================================================
// FOLDER SERVICE - Database Operations
// =====================================================

import { supabase } from '../Supabase';
import type { 
  Folder, 
  FolderPermission, 
  FolderDocument, 
  FolderActivity,
  InviteUserData,
  FolderPathItem,
  PermissionStatus
} from '../types';

// =====================================================
// FOLDER OPERATIONS
// =====================================================

export const folderService = {
  // Get all folders for user (owned + shared)
  async getUserFolders(userId: string) {
    const { data: ownedFolders, error: ownedError } = await supabase
      .from('folders')
      .select('*')
      .eq('owner_id', userId)
      .order('created_at', { ascending: false });

    if (ownedError) throw ownedError;

    const { data: sharedFolders, error: sharedError } = await supabase
      .from('folder_permissions')
      .select('folder_id')
      .eq('user_id', userId)
      .eq('status', 'accepted');

    if (sharedError) throw sharedError;

    const sharedFolderIds = sharedFolders?.map(p => p.folder_id) || [];

    if (sharedFolderIds.length > 0) {
      const { data: sharedFoldersData, error: sharedFoldersError } = await supabase
        .from('folders')
        .select('*')
        .in('id', sharedFolderIds)
        .order('created_at', { ascending: false });

      if (sharedFoldersError) throw sharedFoldersError;

      return [...(ownedFolders || []), ...(sharedFoldersData || [])];
    }

    return ownedFolders || [];
  },

  // Get public folders
  async getPublicFolders() {
    const { data, error } = await supabase
      .from('folders')
      .select('*')
      .eq('is_public', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // Get folder by ID with owner info
  async getFolderById(folderId: string) {
    const { data: folder, error: folderError } = await supabase
      .from('folders')
      .select('*')
      .eq('id', folderId)
      .single();

    if (folderError) throw folderError;

    // Get owner email
    const { data: ownerData } = await supabase.rpc('get_user_emails', {
      user_ids: [folder.owner_id]
    });

    return {
      ...folder,
      owner_email: ownerData?.[0]?.email || 'Unknown'
    };
  },

  // Get subfolders of a folder
  async getSubfolders(parentFolderId: string) {
    const { data, error } = await supabase
      .from('folders')
      .select('*')
      .eq('parent_folder_id', parentFolderId)
      .order('name');

    if (error) throw error;
    return data || [];
  },

  // Get folder path (breadcrumbs)
  async getFolderPath(folderId: string): Promise<FolderPathItem[]> {
    const { data, error } = await supabase.rpc('get_folder_path', {
      p_folder_id: folderId
    });

    if (error) throw error;
    return data || [];
  },

  // Create new folder
  async createFolder(
    name: string,
    ownerId: string,
    options?: {
      description?: string;
      parentFolderId?: string;
      isPublic?: boolean;
    }
  ) {
    const { data, error } = await supabase
      .from('folders')
      .insert([{
        name,
        owner_id: ownerId,
        description: options?.description,
        parent_folder_id: options?.parentFolderId,
        is_public: options?.isPublic || false
      }])
      .select()
      .single();

    if (error) throw error;

    // Log activity
    await this.logActivity(data.id, ownerId, 'folder_created', {
      folder_name: name
    });

    return data;
  },

  // Update folder
  async updateFolder(
    folderId: string,
    userId: string,
    updates: Partial<Pick<Folder, 'name' | 'description' | 'is_public'>>
  ) {
    const { data, error } = await supabase
      .from('folders')
      .update(updates)
      .eq('id', folderId)
      .select()
      .single();

    if (error) throw error;

    // Log activity
    await this.logActivity(folderId, userId, 'folder_updated', updates);

    return data;
  },

  // Delete folder
  async deleteFolder(folderId: string, userId: string) {
    const { error } = await supabase
      .from('folders')
      .delete()
      .eq('id', folderId);

    if (error) throw error;

    // Activity log will be automatically deleted via CASCADE
  },

  // Check if user has specific permission
  async checkPermission(
    folderId: string,
    userId: string,
    permissionType?: string
  ): Promise<boolean> {
    const { data, error } = await supabase.rpc('user_has_folder_permission', {
      p_folder_id: folderId,
      p_user_id: userId,
      p_permission_type: permissionType
    });

    if (error) throw error;
    return data || false;
  },

  // =====================================================
  // PERMISSION OPERATIONS
  // =====================================================

  // Get folder permissions
  async getFolderPermissions(folderId: string) {
    const { data, error } = await supabase
      .from('folder_permissions')
      .select('*')
      .eq('folder_id', folderId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Get user emails
    const userIds = [...new Set([
      ...(data?.map(p => p.user_id) || []),
      ...(data?.map(p => p.granted_by) || [])
    ])];

    if (userIds.length > 0) {
      const { data: usersData } = await supabase.rpc('get_user_emails', {
        user_ids: userIds
      });

      const emailMap = new Map(usersData?.map(u => [u.id, u.email]));

      return data?.map(p => ({
        ...p,
        user_email: emailMap.get(p.user_id) || 'Unknown',
        granted_by_email: emailMap.get(p.granted_by) || 'Unknown'
      })) || [];
    }

    return data || [];
  },

  // Get user's pending invitations
  async getPendingInvitations(userId: string) {
    const { data, error } = await supabase
      .from('folder_permissions')
      .select('*, folders(id, name, owner_id)')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Get folder owner emails
    const ownerIds = [...new Set(data?.map(p => p.folders?.owner_id).filter(Boolean))];

    if (ownerIds.length > 0) {
      const { data: usersData } = await supabase.rpc('get_user_emails', {
        user_ids: ownerIds
      });

      const emailMap = new Map(usersData?.map(u => [u.id, u.email]));

      return data?.map(p => ({
        ...p,
        folder_owner_email: emailMap.get(p.folders?.owner_id) || 'Unknown'
      })) || [];
    }

    return data || [];
  },

  // Invite user to folder
  async inviteUser(
    folderId: string,
    inviterUserId: string,
    inviteData: InviteUserData
  ) {
    // Find user by email
    const { data: userData, error: userError } = await supabase.rpc(
      'get_user_emails',
      { user_ids: [] }
    );

    // Since we can't query auth.users directly, we'll need to handle this differently
    // For now, we'll require the user_id to be passed instead of email
    // In production, you'd implement a proper user search endpoint

    const { data, error } = await supabase
      .from('folder_permissions')
      .insert([{
        folder_id: folderId,
        user_id: inviteData.email, // This should be user_id in production
        granted_by: inviterUserId,
        permission_level: inviteData.permission_level,
        can_add_documents: inviteData.can_add_documents,
        can_remove_documents: inviteData.can_remove_documents,
        can_manage_subfolders: inviteData.can_manage_subfolders,
        can_change_visibility: inviteData.can_change_visibility,
        can_invite_users: inviteData.can_invite_users,
        status: 'pending'
      }])
      .select()
      .single();

    if (error) throw error;

    // Log activity
    await this.logActivity(folderId, inviterUserId, 'user_invited', {
      invitee_email: inviteData.email,
      permission_level: inviteData.permission_level
    });

    return data;
  },

  // Accept invitation
  async acceptInvitation(permissionId: string, userId: string) {
    const { data, error } = await supabase
      .from('folder_permissions')
      .update({ status: 'accepted' })
      .eq('id', permissionId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    // Log activity
    await this.logActivity(data.folder_id, userId, 'invitation_accepted', {
      permission_id: permissionId
    });

    return data;
  },

  // Decline invitation
  async declineInvitation(permissionId: string, userId: string) {
    const { data, error } = await supabase
      .from('folder_permissions')
      .update({ status: 'declined' })
      .eq('id', permissionId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Revoke permission
  async revokePermission(permissionId: string, folderId: string, userId: string) {
    const { error } = await supabase
      .from('folder_permissions')
      .delete()
      .eq('id', permissionId);

    if (error) throw error;

    // Log activity
    await this.logActivity(folderId, userId, 'permission_revoked', {
      permission_id: permissionId
    });
  },

  // Update permission
  async updatePermission(
    permissionId: string,
    updates: Partial<FolderPermission>
  ) {
    const { data, error } = await supabase
      .from('folder_permissions')
      .update(updates)
      .eq('id', permissionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // =====================================================
  // DOCUMENT OPERATIONS
  // =====================================================

  // Get documents in folder
  async getFolderDocuments(folderId: string) {
    const { data: docLinks, error: linkError } = await supabase
      .from('folder_documents')
      .select('*')
      .eq('folder_id', folderId)
      .order('position');

    if (linkError) throw linkError;

    const docIds = docLinks?.map(d => d.document_id) || [];

    if (docIds.length === 0) return [];

    const { data: docs, error: docsError } = await supabase
      .from('documents')
      .select('*')
      .in('id', docIds);

    if (docsError) throw docsError;

    // Get uploader emails
    const uploaderIds = [...new Set(docs?.map(d => d.uploaded_by).filter(Boolean))];

    let emailMap = new Map();
    if (uploaderIds.length > 0) {
      const { data: usersData } = await supabase.rpc('get_user_emails', {
        user_ids: uploaderIds
      });
      emailMap = new Map(usersData?.map(u => [u.id, u.email]));
    }

    // Merge data
    return docLinks?.map(link => {
      const doc = docs?.find(d => d.id === link.document_id);
      return {
        ...link,
        document: doc ? {
          ...doc,
          uploaded_email: emailMap.get(doc.uploaded_by) || 'Unknown'
        } : null
      };
    }).filter(item => item.document !== null) || [];
  },

  // Add document to folder
  async addDocumentToFolder(
    folderId: string,
    documentId: string,
    userId: string
  ) {
    const { data, error } = await supabase
      .from('folder_documents')
      .insert([{
        folder_id: folderId,
        document_id: documentId,
        added_by: userId
      }])
      .select()
      .single();

    if (error) throw error;

    // Log activity
    await this.logActivity(folderId, userId, 'document_added', {
      document_id: documentId
    });

    return data;
  },

  // Remove document from folder
  async removeDocumentFromFolder(
    folderId: string,
    documentId: string,
    userId: string
  ) {
    const { error } = await supabase
      .from('folder_documents')
      .delete()
      .eq('folder_id', folderId)
      .eq('document_id', documentId);

    if (error) throw error;

    // Log activity
    await this.logActivity(folderId, userId, 'document_removed', {
      document_id: documentId
    });
  },

  // Reorder documents in folder
  async reorderDocuments(folderId: string, documentOrder: { id: string; position: number }[]) {
    const updates = documentOrder.map(({ id, position }) =>
      supabase
        .from('folder_documents')
        .update({ position })
        .eq('id', id)
    );

    await Promise.all(updates);
  },

  // =====================================================
  // ACTIVITY LOG
  // =====================================================

  async logActivity(
    folderId: string,
    userId: string,
    action: string,
    details?: Record<string, any>
  ) {
    await supabase
      .from('folder_activity')
      .insert([{
        folder_id: folderId,
        user_id: userId,
        action,
        details
      }]);
  },

  async getFolderActivity(folderId: string, limit: number = 50) {
    const { data, error } = await supabase
      .from('folder_activity')
      .select('*')
      .eq('folder_id', folderId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    // Get user emails
    const userIds = [...new Set(data?.map(a => a.user_id).filter(Boolean))];

    if (userIds.length > 0) {
      const { data: usersData } = await supabase.rpc('get_user_emails', {
        user_ids: userIds
      });

      const emailMap = new Map(usersData?.map(u => [u.id, u.email]));

      return data?.map(a => ({
        ...a,
        user_email: emailMap.get(a.user_id) || 'Unknown'
      })) || [];
    }

    return data || [];
  }
};