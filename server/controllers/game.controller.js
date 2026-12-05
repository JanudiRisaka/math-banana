// This file handles game data: saving scores, updating streaks, fetching stats, and leaderboard.
import Game from '../models/game.model.js';
import GameRound from '../models/gameRound.model.js';
import mongoose from 'mongoose';

// Helper function to check if two dates are consecutive
const isConsecutiveDay = (date1, date2) => {
  const formatDate = (date) => {
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  };

  const d1 = formatDate(date1);
  const d2 = formatDate(date2);

  // If they're the same day, they are not consecutive
  if (d1 === d2) return false;

  // Create date objects from the formatted strings to ensure midnight comparison
  const date1Obj = new Date(d1);
  const date2Obj = new Date(d2);

  // Calculate difference in days
  const diffTime = Math.abs(date2Obj - date1Obj);
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  // Return true only if exactly 1 day difference
  return diffDays === 1;
};

function scoreSaved(res, game) {
  return res.json({
    success: true,
    data: {
      dailyStreak: game.dailyStreak,
      highScore: game.highScore,
      lastPlayedDate: game.lastPlayed,
      lastGameScore: game.lastGameScore,
      wins: game.wins
    }
  });
}

// Record the round and update the player's statistics in the same transaction.
export const createGameData = async (req, res) => {
  const userId = req.user.userId;
  const { score, playedDate, roundId } = req.body;
  const playedAt = playedDate ? new Date(playedDate) : new Date();

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(401).json({ success: false, message: 'Invalid user ID' });
  }
  if (!Number.isSafeInteger(score) || score < 0 || !Number.isFinite(playedAt.getTime())) {
    return res.status(400).json({ success: false, message: 'A valid score and play date are required' });
  }
  if (roundId !== undefined && (typeof roundId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roundId))) {
    return res.status(400).json({ success: false, message: 'Invalid round ID' });
  }

  const receiptId = roundId ? `${userId}:${roundId.toLowerCase()}` : null;
  let session;

  try {
    if (receiptId) await GameRound.init();
    session = await mongoose.startSession();
    const game = await session.withTransaction(async () => {
      if (receiptId && await GameRound.exists({ _id: receiptId }).session(session)) {
        return Game.findOne({ user: userId }).session(session);
      }
      if (receiptId) await GameRound.create([{ _id: receiptId, user: userId }], { session });

      const existing = await Game.findOne({ user: userId }).session(session);
      const lastPlayed = existing?.lastPlayed;
      const isLatest = !lastPlayed || playedAt >= lastPlayed;
      let dailyStreak = existing?.dailyStreak || 1;

      if (isLatest && lastPlayed && playedAt.toISOString().slice(0, 10) !== lastPlayed.toISOString().slice(0, 10)) {
        dailyStreak = isConsecutiveDay(lastPlayed, playedAt) ? dailyStreak + 1 : 1;
      }

      const update = {
        $set: {
          highScore: Math.max(existing?.highScore || 0, score),
          bestStreak: Math.max(existing?.bestStreak || 0, dailyStreak),
          ...(isLatest && { lastPlayed: playedAt, dailyStreak, lastGameScore: score })
        },
        $inc: {
          gamesPlayed: 1,
          wins: score >= 100 ? 1 : 0,
          totalScore: score
        }
      };

      // Concurrent first rounds use the same statistics document ID.
      return Game.findOneAndUpdate(
        { _id: existing?._id ?? userId, user: userId },
        update,
        { new: true, upsert: !existing, session }
      );
    });
    if (game) return scoreSaved(res, game);
  } catch (error) {
    // A concurrent request may have committed this round before our insert.
    if (error.code === 11000 && receiptId) {
      try {
        if (await GameRound.exists({ _id: receiptId })) {
          const game = await Game.findOne({ user: userId });
          if (game) return scoreSaved(res, game);
        }
      } catch (readError) {
        console.error('Read saved score error:', readError);
      }
    }
    console.error('Save score error:', error);
  } finally {
    await session?.endSession();
  }

  return res.status(500).json({ success: false, message: 'Failed to save score' });
};

// Get user game statistics
export const getUserStats = async (req, res) => {
  try {
    const userId = req.user.userId;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({ success: false, message: 'Invalid user ID' });
    }

    const gameData = await Game.findOne({ user: userId });

    if (!gameData) {
      // New user, return defaults
      return res.status(200).json({
        success: true,
        data: {
          highScore: 0,
          dailyStreak: 0,
          lastPlayedDate: null,
          gamesPlayed: 0,
          wins: 0
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        highScore: gameData.highScore || 0,
        dailyStreak: gameData.dailyStreak || 0,
        lastPlayedDate: gameData.lastPlayed,
        gamesPlayed: gameData.gamesPlayed || 0,
        wins: gameData.wins || 0
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user stats' });
  }
};

// Fetch top players leaderboard
export const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Game.aggregate([
      { $match: { highScore: { $gt: 0 } }},
      { $sort: { highScore: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'user',
          pipeline: [
            { $project: { username: 1, avatar: 1 } }
          ]
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 1, // Include ID for frontend identification
          user: {
            _id: 1,
            username: 1,
            avatar: 1
          },
          highScore: 1,
          updatedAt: 1
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: leaderboard
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaderboard'
    });
  }
};
