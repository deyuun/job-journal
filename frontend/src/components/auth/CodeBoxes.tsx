import { useRef, useState } from "react"

const LENGTH = 6;

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
};

// Six boxes that show the digits. The boxes are only for show: one real input
// sits on top of them, so paste and phone autofill work without extra code
export default function CodeBoxes({ value, onChange, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  function handleChange(text: string) {
    // Keep only digits, and never more than six
    const digits = text.replace(/\D/g, "").slice(0, LENGTH);
    onChange(digits);
  }

  const boxes = [];
  for (let i = 0; i < LENGTH; i++) {
    // The box waiting for the next digit lights up. When all six are in, the last one does
    let isActive = false;
    if (focused && i === value.length) {
      isActive = true;
    }
    if (focused && value.length === LENGTH && i === LENGTH - 1) {
      isActive = true;
    }

    let boxClass = "code-box";
    if (isActive) {
      boxClass = "code-box active";
    }

    boxes.push(
      <span className={boxClass} key={i}>
        {value.charAt(i)}
      </span>
    );
  }

  return (
    <div className="code-wrap" onClick={() => inputRef.current?.focus()}>
      <div className="code-boxes" aria-hidden="true">
        {boxes}
      </div>
      <input
        ref={inputRef}
        className="code-input"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="6-digit code"
        disabled={disabled}
        autoFocus
      />
    </div>
  );
}