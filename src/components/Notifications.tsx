import React, { useState, useEffect } from 'react';
import { Bell, Check, X, Folder } from 'lucide-react';
import { folderService } from '../services/folderService';
import type { User } from '../types';

interface NotificationsProps {
  user: User | null;
}

function Notifications({ user }: NotificationsProps) {
  const [invitations, setInvitations] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchInvitations();
    }
  }, [user]);

  const fetchInvitations = async () => {
    if (!user) return;

    try {
      const data = await folderService.getPendingInvitations(user.id);
      setInvitations(data);
    } catch (error: any) {
      console.error('Error fetching invitations:', error);
    }
  };

  const handleAccept = async (invitationId: string) => {
    if (!user) return;

    setLoading(true);
    try {
      await folderService.acceptInvitation(invitationId, user.id);
      await fetchInvitations();
      alert('✅ Invitation accepted!');
    } catch (error: any) {
      console.error('Error accepting invitation:', error);
      alert('Failed to accept invitation: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async (invitationId: string) => {
    if (!user) return;

    setLoading(true);
    try {
      await folderService.declineInvitation(invitationId, user.id);
      await fetchInvitations();
    } catch (error: any) {
      console.error('Error declining invitation:', error);
      alert('Failed to decline invitation: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 hover:bg-white/10 rounded-lg transition"
      >
        <Bell size={24} />
        {invitations.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {invitations.length}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDropdown(false)}
          />

          {/* Dropdown */}
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border z-50 max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b bg-gray-50">
              <h3 className="font-bold text-lg">Folder Invitations</h3>
              <p className="text-sm text-gray-600">
                {invitations.length} pending {invitations.length === 1 ? 'invitation' : 'invitations'}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto">
              {invitations.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Bell size={48} className="mx-auto mb-3 text-gray-400" />
                  <p>No pending invitations</p>
                </div>
              ) : (
                <div className="divide-y">
                  {invitations.map((invitation) => (
                    <div key={invitation.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-start gap-3 mb-3">
                        <Folder size={20} className="text-blue-600 mt-1" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900">
                            {invitation.folders?.name || 'Folder'}
                          </p>
                          <p className="text-sm text-gray-600">
                            {invitation.folder_owner_email} invited you as{' '}
                            <span className="font-medium">{invitation.permission_level}</span>
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(invitation.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAccept(invitation.id)}
                          disabled={loading}
                          className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                        >
                          <Check size={16} /> Accept
                        </button>
                        <button
                          onClick={() => handleDecline(invitation.id)}
                          disabled={loading}
                          className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                        >
                          <X size={16} /> Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Notifications;