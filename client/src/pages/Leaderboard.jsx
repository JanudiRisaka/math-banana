/* Displays the game leaderboard, fetching and showing player rankings
   based on high scores.*/
import { useEffect } from 'react';
import { motion as Motion } from 'framer-motion';
import { Trophy, Crown, Medal, Clock } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';

const Leaderboard = () => {
  const { user } = useAuth();
  const { leaderboard, fetchLeaderboard, isLoading, error } = useGame();
  const userId = user?.id ?? user?._id;

  const getInitials = (name) => {
    if (!name) return '?';
    const names = name.split(' ');
    return names
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRankIcon = (rank) => {
    switch (rank) {
      case 0: return <Crown aria-hidden="true" className="size-5 text-yellow-400 sm:size-6" />;
      case 1: return <Medal aria-hidden="true" className="size-5 text-gray-300 sm:size-6" />;
      case 2: return <Medal aria-hidden="true" className="size-5 text-amber-600 sm:size-6" />;
      default: return null;
    }
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto p-6 flex justify-center">
        <div className="w-16 h-16 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-4xl mx-auto p-6 text-red-400 text-center">
        {error}
        <button
          onClick={fetchLeaderboard}
          className="mt-2 text-yellow-400 hover:text-yellow-300"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl py-4 sm:p-6">
      <Motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-md sm:p-6"
      >
        <div className="flex items-center justify-center mb-8">
          <Trophy aria-hidden="true" className="mr-2 size-6 shrink-0 text-yellow-400 sm:mr-3 sm:size-8" />
          <h2 className="font-serif text-2xl font-bold text-white sm:text-3xl">Leaderboard</h2>
        </div>

        <ol className="space-y-3 sm:space-y-4">
          {leaderboard.map((entry, index) => (
            <Motion.li
              key={entry._id || index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-white/5 p-2.5 transition-colors hover:bg-white/10 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:gap-4 sm:p-4 ${
                userId != null && entry.user?._id === userId ? 'ring-2 ring-inset ring-yellow-400' : ''
              }`}
            >
              <div className="grid place-items-center text-center">
                {getRankIcon(index) || (
                  <span className="text-white/80 text-lg">{index + 1}</span>
                )}
              </div>
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                {entry.user?.avatar ? (
                  <img
                    src={entry.user.avatar}
                    alt=""
                    className="size-8 shrink-0 rounded-full border border-white/20 object-cover sm:size-10"
                  />
                ) : (
                  <div aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 sm:size-10">
                    <span className="text-gray-300 text-sm font-medium">
                      {getInitials(entry.user?.username)}
                    </span>
                  </div>
                )}
                <div className="min-w-0">
                  <h3 title={entry.user?.username} className="line-clamp-2 break-words text-sm font-semibold text-gray-300 sm:text-base">
                    {entry.user?.username || 'Anonymous'}
                  </h3>
                  <div className="flex items-start gap-1 text-xs text-gray-300 sm:text-sm">
                    <Clock aria-hidden="true" className="mt-0.5 size-3 shrink-0 sm:mt-1" />
                    <span>{formatDate(entry.updatedAt)}</span>
                  </div>
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-base font-bold text-yellow-400 sm:text-xl">
                  {entry.highScore.toLocaleString()}
                </div>
                <div className="text-xs text-gray-300 sm:text-sm">
                  Level {Math.floor(entry.highScore / 1000)}
                </div>
              </div>
            </Motion.li>
          ))}
        </ol>
      </Motion.div>
    </div>
  );
};

export default Leaderboard;
