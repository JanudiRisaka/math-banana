import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Banana, Clock, Flame, Heart, Sparkles, Trophy, Zap } from 'lucide-react';
import { Button } from '../components/Layout/Button';
import { difficulties } from '../components/Game/difficulty';
import helpExample from '../assets/images/helpExample.png';

const steps = [
  {
    icon: Clock,
    title: 'Pick a difficulty',
    description: 'Beginner gives you a full minute to play. Higher levels give you less time and more points.'
  },
  {
    icon: Banana,
    title: 'Find the missing digit',
    description: 'Every banana in a puzzle stands for the same digit. Enter a number from 0 to 9 and submit it.'
  },
  {
    icon: Heart,
    title: 'Keep your lives',
    description: 'You start with three lives. A wrong answer costs one. The round ends when time or lives run out.'
  }
];

const difficultyStyles = {
  low: { icon: Sparkles, color: 'bg-emerald-300/10 text-emerald-200' },
  medium: { icon: Zap, color: 'bg-sky-300/10 text-sky-200' },
  hard: { icon: Flame, color: 'bg-orange-300/10 text-orange-200' }
};

function PuzzleExample() {
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');

  const checkAnswer = (event) => {
    event.preventDefault();
    if (!/^\d$/.test(answer.trim())) {
      setFeedback('Enter one digit from 0 to 9.');
      return;
    }
    setFeedback(answer.trim() === '8'
      ? 'Correct! 410 − 330 = 80, so the missing digit is 8.'
      : 'Try again. Subtract 330 from 410, then look at the tens digit.');
  };

  const isCorrect = answer.trim() === '8';

  return (
    <section aria-labelledby="practice-title" className="min-w-0 rounded-2xl border border-sky-100/15 bg-[#102944] p-4 sm:p-5">
      <h2 id="practice-title" className="mb-3 text-lg font-semibold text-white">Try a puzzle</h2>
      <img
        src={helpExample}
        alt="A puzzle grid. The top row shows 330 plus a banana digit followed by zero, equals 410."
        width="816"
        height="433"
        className="block h-auto w-full rounded-lg bg-white"
      />
      <p className="mt-3 text-sm leading-relaxed text-slate-200">Start with the top row. What digit replaces the banana?</p>
      <form onSubmit={checkAnswer} className="mt-3">
        <label htmlFor="practice-answer" className="sr-only">Missing digit</label>
        <div className="flex flex-wrap gap-2">
          <input
            id="practice-answer"
            type="text"
            inputMode="numeric"
            value={answer}
            maxLength={1}
            placeholder="0–9"
            onChange={(event) => {
              setAnswer(event.target.value);
              setFeedback('');
            }}
            className="h-10 w-16 rounded-md border border-slate-400/50 bg-[#081b30] text-center text-base font-semibold text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-yellow-300"
          />
          <Button type="submit" className="bg-yellow-300 px-3 text-slate-950 hover:bg-yellow-200 focus-visible:ring-yellow-300">
            Check answer
          </Button>
        </div>
        {feedback && (
          <p role="status" className={`mt-3 text-sm ${isCorrect ? 'text-emerald-200' : 'text-amber-200'}`}>{feedback}</p>
        )}
      </form>
    </section>
  );
}

export default function Help() {
  return (
    <div className="mx-auto max-w-6xl space-y-9 text-white">
      <Link to="/" className="inline-flex items-center gap-2 rounded text-sm font-medium text-slate-200 hover:text-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-300">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to home
      </Link>

      <div className="grid gap-6 rounded-3xl border border-sky-100/15 bg-[radial-gradient(ellipse_at_top_left,#214362_0%,#10263f_42%,#0b1d33_100%)] p-4 shadow-xl shadow-black/25 sm:p-7 lg:grid-cols-[0.84fr_1.16fr] lg:items-center lg:gap-10 lg:p-9">
        <div className="min-w-0 px-1 py-3 sm:px-3 lg:py-8">
          <h1 className="max-w-sm font-serif text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            How to <span className="text-yellow-300">play</span>
          </h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-slate-200 sm:text-lg">
            Find the digit hiding behind the banana and solve as many puzzles as you can before the clock runs out.
          </p>
          <Link
            to="/game"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-yellow-300 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-yellow-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
          >
            Play Math Banana
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <PuzzleExample />
      </div>

      <section aria-labelledby="round-title">
        <h2 id="round-title" className="mb-4 font-serif text-2xl font-semibold sm:text-3xl">How a round works</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex gap-3 rounded-xl border border-sky-100/15 bg-[#102640] p-4">
              <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-yellow-300" />
              <div>
                <h3 className="font-semibold text-white">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-200">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="difficulty-title" className="rounded-2xl border border-sky-100/15 bg-[#0b2037] p-4 sm:p-6">
        <h2 id="difficulty-title" className="mb-4 font-serif text-2xl font-semibold sm:text-3xl">Choose your difficulty</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {Object.entries(difficulties).map(([level, { title, seconds, points }]) => {
            const { icon: Icon, color } = difficultyStyles[level];
            return (
              <div key={level} className="rounded-xl border border-sky-100/15 bg-[#102944] p-4">
                <div className="flex items-center gap-2.5">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${color}`}>
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <h3 className="font-semibold">{title}</h3>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-slate-300">Time per round</dt>
                    <dd className="mt-0.5 font-semibold text-white">{seconds} seconds</dd>
                  </div>
                  <div>
                    <dt className="text-slate-300">Correct answer</dt>
                    <dd className="mt-0.5 font-semibold text-yellow-200">+{points} points</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
        <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-slate-200">
          <Trophy aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-yellow-300" />
          Score at least 100 points to win a round. Your best score appears on the leaderboard.
        </p>
      </section>
    </div>
  );
}
