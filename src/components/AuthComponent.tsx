import React, { useState, useEffect } from 'react';
import { UserCircle, LogOut, X } from 'lucide-react';
import { supabase } from '../Supabase';
import AuthModal from './AuthModal';
import Notifications from './Notifications';
import type { User } from '../types';

interface AuthComponentProps {
  user: User | null;
  setUser: (user: User | null) => void;
}

function AuthComponent({ user, setUser }: AuthComponentProps) {
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user as User ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user as User ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [setUser]);

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) alert('Login failed: ' + error.message);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">OpenDocs</h1>
            <p className="text-sm text-blue-100">Collaborative Document Management</p>
          </div>
          
          {!user ? (
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-6 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition shadow-sm"
            >
              Login
            </button>
          ) : (
            <div className="flex items-center gap-4">
              {/* Notifications bell */}
              <Notifications user={user} />
              
              {/* User info */}
              <div className="flex items-center gap-2">
                <UserCircle size={24} />
                <span className="text-sm max-w-[200px] truncate">{user.email}</span>
              </div>
              
              {/* Logout button */}
              <button
                onClick={handleSignOut}
                className="p-2 bg-red-500 hover:bg-red-600 rounded-lg transition"
                title="Sign out"
              >
                <LogOut size={20} />
              </button>
            </div>
          )}
        </div>
      </div>

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onGoogleLogin={handleGoogleLogin}
        />
      )}
    </>
  );
}

export default AuthComponent;