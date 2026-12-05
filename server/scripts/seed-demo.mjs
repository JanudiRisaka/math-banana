import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Game from '../models/game.model.js';
import User from '../models/user.model.js';
import { demoPlayers } from './demo-players.mjs';

const databaseName = process.argv[2];
const demoAvatarStyles = ['avataaars', 'lorelei', 'bottts', 'pixel-art', 'thumbs'];

try {
  if (!databaseName || !process.env.MONGO_URI) {
    throw new Error('Set MONGO_URI in server/.env and pass the name of your demo database.');
  }

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    autoCreate: false,
    autoIndex: false,
  });
  if (mongoose.connection.name !== databaseName) {
    throw new Error('The database name you passed does not match MONGO_URI. No demo data was written.');
  }

  await User.createIndexes();

  const now = new Date();
  const password = await bcrypt.hash(randomUUID(), 10);

  for (const [index, { username, highScore }] of demoPlayers.entries()) {
    const style = demoAvatarStyles[index % demoAvatarStyles.length];
    const avatar = `https://api.dicebear.com/8.x/${style}/svg?seed=${encodeURIComponent(username)}`;
    const email = `math-banana-demo+${username.toLowerCase().replaceAll(' ', '-')}@example.test`;
    const user = await User.findOneAndUpdate(
      { email },
      { $setOnInsert: { username, password, avatar, isAccountVerified: true, createdAt: now, updatedAt: now } },
      { upsert: true, new: true, timestamps: false }
    );

    await User.updateOne(
      { _id: user._id, avatar: { $in: [null, ''] } },
      { $set: { avatar } },
      { timestamps: false }
    );

    // Use the same ID for both collections so a retry can only create one demo game per player.
    await Game.updateOne(
      { _id: user._id, user: user._id },
      {
        $setOnInsert: {
          score: highScore,
          highScore,
          lastGameScore: highScore,
          gamesPlayed: 1,
          wins: 1,
          dailyStreak: 1,
          lastPlayed: now,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true, timestamps: false }
    );

    await User.updateOne(
      { _id: user._id },
      { $addToSet: { games: user._id } },
      { timestamps: false }
    );
  }

  console.log(`Demo data is ready in "${databaseName}": ${demoPlayers.length} players and their game stats.`);
} catch (error) {
  console.error(`Demo seed failed (${error.name}).`, error.name === 'Error' ? error.message : '');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
