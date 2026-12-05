// Provides a modal interface for updating user profile details like username and avatar
import { useEffect, useRef, useState } from 'react';
import { Button } from '../Layout/Button';
import { ArrowLeft, Sparkles } from 'lucide-react';
import AvatarSelector from './AvatarSelector';

const UpdateModal = ({
  showModal,
  onCancel,
  onUpdate,
  currentAvatar,
  currentUsername
}) => {
  const [newUsername, setNewUsername] = useState(currentUsername || '');
  const [newAvatar, setNewAvatar] = useState(currentAvatar || '');
  const [view, setView] = useState('main'); // main or avatar
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!showModal) return;

    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, [showModal]);

  if (!showModal) return null;

  const handleAvatarSave = async (avatarData) => {
    // Store the new avatar URL in state
    if (avatarData && avatarData.avatar) {
      setNewAvatar(avatarData.avatar);
    }
    // Switch back to main view after saving
    setView('main');
  };

  const handleUpdate = async () => {
    try {
      // Collect all update data including the avatar
      const updateData = {
        username: newUsername || undefined,
        avatar: newAvatar || undefined
      };

      // Only include non-empty fields
      const filteredData = Object.fromEntries(
        Object.entries(updateData).filter(([, value]) => value !== undefined)
      );

      await onUpdate(filteredData);
    } catch (err) {
      console.error('Update error:', err);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={view === 'main' ? 'Update Profile' : 'Change Avatar'}
      onCancel={onCancel}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg bg-transparent p-0 backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm"
    >
      <div className="relative w-full rounded-lg border border-white/15 bg-[#001B3D] p-5 text-white shadow-xl sm:p-8">
        {view === 'avatar' && (
          <Button
            variant="ghost"
            className="absolute left-4 top-4 text-white hover:text-yellow-400 z-20"
            onClick={() => setView('main')}
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </Button>
        )}

        <div className="flex items-center justify-center my-8">
          <Sparkles aria-hidden="true" className="mr-2 h-7 w-7 text-yellow-400" />
          <p className="font-serif text-2xl font-bold text-white sm:text-3xl">Math Banana</p>
        </div>

        {view === 'main' ? (
          <>
            <h2 className="text-2xl font-bold text-center text-white mb-2">Update Profile</h2>
            <p className="text-center text-gray-300 mb-8">Customize your profile details</p>

            <div className="space-y-4">
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-1">
                  New Username
                </label>
                <input
                  type="text"
                  id="username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full p-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-yellow-400/50"
                  placeholder="Enter new username"
                />
              </div>

              <div>
                <label htmlFor="avatar" className="block text-sm font-medium text-gray-300 mb-1">
                  Avatar
                </label>
                <div className="flex items-center space-x-4">
                  <img
                    src={newAvatar || currentAvatar}
                    alt="Current Avatar"
                    className="w-12 h-12 rounded-full border-2 border-white/10"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = "https://api.dicebear.com/7.x/identicon/svg?seed=fallback";
                    }}
                  />
                  <Button
                    variant="ghost"
                    onClick={() => setView('avatar')}
                    className="border border-white/20 text-white"
                  >
                    Change Avatar
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                variant="ghost"
                className="text-white hover:text-yellow-400"
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button
                variant="fantasy"
                onClick={handleUpdate}
              >
                Update Profile
              </Button>
            </div>
          </>
        ) : (
          <AvatarSelector
            user={{ username: newUsername, avatar: newAvatar || currentAvatar }}
            onSave={handleAvatarSave}
            onCancel={() => setView('main')}
          />
        )}
      </div>
    </dialog>
  );
};

export default UpdateModal;
