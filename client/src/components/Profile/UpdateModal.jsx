import { useState } from 'react';
import { Button } from '../Layout/Button';
import { motion } from 'framer-motion';
import AvatarSelector from './AvatarSelector';

export default function UpdateModal({ showModal, onCancel, onUpdate, currentAvatar, currentUsername }) {
  const [username, setUsername] = useState(currentUsername || '');
  const [avatar, setAvatar] = useState(currentAvatar || '');
  const [choosingPhoto, setChoosingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const changed = username.trim() !== (currentUsername || '') || avatar !== (currentAvatar || '');

  if (!showModal) return null;

  const saveProfile = async (event) => {
    event.preventDefault();
    setError('');
    const name = username.trim();
    if (name.length < 3 || name.length > 30) {
      setError('Use 3 to 30 characters for your username.');
      return;
    }

    setSaving(true);
    try {
      const updates = {};
      if (name !== currentUsername) updates.username = name;
      if (avatar !== currentAvatar) updates.avatar = avatar;
      await onUpdate(updates);
    } catch (failure) {
      setError(failure.message || 'Could not update your profile. Please try again.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-white/10 bg-[#001B3D] p-6 shadow-xl"
      >
        {choosingPhoto ? (
          <AvatarSelector
            user={{ username, avatar }}
            onSave={({ avatar: selected }) => {
              setAvatar(selected);
              setPhotoError(false);
              setError('');
              setChoosingPhoto(false);
            }}
            onCancel={() => setChoosingPhoto(false)}
          />
        ) : (
          <form onSubmit={saveProfile} className="space-y-5">
            <h2 className="text-center text-2xl font-bold text-white">Update Profile</h2>

            <div>
              <label htmlFor="profile-username" className="block text-sm font-medium text-gray-300">Username</label>
              <input
                id="profile-username"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setError('');
                }}
                disabled={saving}
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 p-2 text-white"
              />
            </div>

            <div className="flex items-center gap-4">
              {avatar && !photoError ? (
                <img
                  src={avatar}
                  alt="Selected profile photo"
                  onError={() => setPhotoError(true)}
                  className="h-12 w-12 rounded-full border border-white/10 object-cover"
                />
              ) : (
                <div aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white">
                  {(username.trim()[0] || '?').toUpperCase()}
                </div>
              )}
              <Button type="button" variant="secondary" disabled={saving} onClick={() => setChoosingPhoto(true)}>
                Change Photo
              </Button>
            </div>

            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

            <div className="flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={saving || !changed}>
                {saving ? 'Saving…' : 'Save Profile'}
              </Button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
