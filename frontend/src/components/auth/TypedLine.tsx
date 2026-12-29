import type { CSSProperties } from "react";

type TypedLineProps = {
  text: string;
};

// Types a sentence out once, then leaves the cursor blinking.
// The CSS needs the number of letters to know how wide the line is
export default function TypedLine({ text }: TypedLineProps) {
  const letters = { "--letters": text.length } as CSSProperties;

  return (
    <span className="typed-line" style={letters}>
      {text}
    </span>
  );
}