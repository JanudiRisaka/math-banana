/* Manages the overall game flow, switching between difficulty selection,
   active gameplay, and game over screens. */
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DifficultySelect from '../components/Game/DifficultySelect';
import GameBoard from '../components/Game/GameBoard';
import GameOver from '../components/Game/GameOver';
import { useGame } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';

const Game = () => {
  const [gameState, setGameState] = useState('difficulty');
  const [difficulty, setDifficulty] = useState('low');
  const [completedRound, setCompletedRound] = useState(null);
  const [saveStatus, setSaveStatus] = useState('idle');
  const saving = useRef(false);
  const { resetGame, fetchLeaderboard, saveScore } = useGame();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    resetGame();
    fetchLeaderboard();
    return () => resetGame();
  }, [resetGame, fetchLeaderboard]);

  const handleDifficultySelect = useCallback((selectedDifficulty) => {
    setDifficulty(selectedDifficulty);
    setGameState('playing');
    resetGame();
  }, [resetGame]);

  const saveRound = useCallback(async (round) => {
    if (saving.current) return;
    saving.current = true;
    setSaveStatus('saving');
    try {
      await saveScore(round);
      setSaveStatus('saved');
    } catch {
      setSaveStatus('failed');
    } finally {
      saving.current = false;
    }
  }, [saveScore]);

  const handleGameOver = useCallback((score) => {
    const round = { score, roundId: crypto.randomUUID(), playedDate: new Date().toISOString() };
    setCompletedRound(round);
    setGameState('gameOver');
    if (isAuthenticated) void saveRound(round);
  }, [isAuthenticated, saveRound]);

  const handleRestart = useCallback(() => {
    setSaveStatus('idle');
    setGameState('difficulty');
    resetGame();
  }, [resetGame]);

  return (
    <AnimatePresence mode="wait">
      {gameState === 'difficulty' && (
        <motion.div key="difficulty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <DifficultySelect onSelect={handleDifficultySelect} />
        </motion.div>
      )}

      {gameState === 'playing' && (
        <motion.div key="game" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <GameBoard difficulty={difficulty} onGameOver={handleGameOver} />
        </motion.div>
      )}

      {gameState === 'gameOver' && (
        <motion.div key="gameOver" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <GameOver
            score={completedRound.score}
            onRestart={handleRestart}
            saveStatus={saveStatus}
            onRetrySave={() => saveRound(completedRound)}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Game;