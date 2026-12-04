import { useId } from 'react';

export function OtpInput({ value, onChange }) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300 mb-1">
        Verification code
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        required
        autoFocus
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
        className="w-full rounded-lg border-2 border-white/20 bg-white/5 p-3 text-center font-mono text-2xl tracking-[0.4em] text-white focus:outline-none focus:ring-2"
      />
    </div>
  );
}
