import mongoose from 'mongoose';

const gameRoundSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, required: true, index: true }
});

export default mongoose.model('GameRound', gameRoundSchema);
