import { useState } from 'react';

const ProfileHeader = ({ user }) => {
  const [failedAvatar, setFailedAvatar] = useState('');
  const safeUser = {
    username: user?.username || 'Anonymous',
    email: user?.email || 'No email provided',
    avatar: user?.avatar || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user?.username || 'user')}`
  };

  return (
    <div className="bg-banana-dark p-6 flex items-center rounded-lg shadow-lg">
      <div className="flex-1 flex justify-center">
        <div className="relative inline-block p-2 rounded-full bg-amber-400 shadow-lg">
          {failedAvatar === safeUser.avatar ? (
            <div className="grid h-16 w-16 place-items-center rounded-full bg-banana-dark text-2xl text-white">
              {safeUser.username[0].toUpperCase()}
            </div>
          ) : (
            <img
              src={safeUser.avatar}
              alt="User Avatar"
              className="h-16 w-16 rounded-full object-cover shadow-xl"
              onError={() => setFailedAvatar(safeUser.avatar)}
            />
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center text-center">
        <h1 className="text-3xl font-bold text-white mb-2">
          {safeUser.username}
        </h1>
        <p className="text-banana-light text-gray-300 mb-4">
          {safeUser.email}
        </p>
      </div>
    </div>
  );
};

export default ProfileHeader;