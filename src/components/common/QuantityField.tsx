import { useEffect, useRef, useState } from 'react';

interface QuantityFieldProps {
  label: string;
  value: number | null;
  onCommit: (value: number | null) => void;
  className?: string;
  placeholder?: string;
  min?: number;
}

/** Enregistre à la sortie du champ, à la touche Entrée, ou après une courte pause. */
const QuantityField = ({ label, value, onCommit, className, placeholder, min = 0 }: QuantityFieldProps) => {
  const [text, setText] = useState<string>(value === null ? '' : String(value));
  const timer = useRef<number>();
  const isTyping = useRef<boolean>(false);

  useEffect(() => {
    if (!isTyping.current) setText(value === null ? '' : String(value));
  }, [value]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const commit = (written: string) => {
    window.clearTimeout(timer.current);
    const amount = written === '' ? null : Number(written);
    if (amount === value || (amount !== null && (Number.isNaN(amount) || amount < min))) return;
    onCommit(amount);
  };

  const change = (written: string) => {
    isTyping.current = true;
    setText(written);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => written !== '' && commit(written), 700);
  };

  return (
    <input
      type="number"
      inputMode="decimal"
      step="any"
      min={min}
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onChange={(event) => change(event.target.value)}
      onFocus={(event) => event.target.select()}
      onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), event.currentTarget.blur())}
      onBlur={() => {
        isTyping.current = false;
        commit(text);
      }}
      className={className}
    />
  );
};

export default QuantityField;
