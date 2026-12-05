// src/components/DifficultySelect.jsx
/**
 * Difficulty Selection Component - Allows players to choose game difficulty
 * Demonstrates software design principles:
 * - High Cohesion: Focused solely on difficulty selection UI/UX
 * - Low Coupling: Communicates via callback prop (onSelect)
 */
import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Zap, Flame } from 'lucide-react';
import { difficulties } from './difficulty';

const DifficultySelect = ({ onSelect }) => {
  const visuals = {
    low: { Icon: Sparkles, color: 'from-green-400 to-emerald-600' },
    medium: { Icon: Zap, color: 'from-blue-400 to-indigo-600' },
    hard: { Icon: Flame, color: 'from-red-400 to-rose-600' }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 backdrop-blur-md rounded-lg border border-white/10 p-6"
      >
        <h2 className="text-3xl font-bold text-center text-white mb-8 font-serif">
          Choose Your Challenge
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Object.entries(difficulties).map(([level, { title, seconds }]) => {
            const { Icon, color } = visuals[level];
            return (
              <motion.div
                key={level}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <button
                  onClick={() => onSelect(level)}
                  className={`w-full h-full p-6 rounded-lg bg-gradient-to-br ${color} hover:shadow-lg transition-all duration-300`}
                >
                  <div className="flex flex-col items-center text-white">
                    <Icon aria-hidden="true" className="mb-4 h-8 w-8" />
                    <h3 className="text-xl font-bold mb-2">{title}</h3>
                    <p className="text-sm opacity-90">{seconds} seconds per round</p>
                  </div>
                </button>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

export default DifficultySelect;
