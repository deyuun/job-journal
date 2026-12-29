import { useEffect, useState } from "react";

// Each line has to make sense alone, because a visitor only sees one
const LINES = [
  "I made this to keep track of my own job applications. Maybe it helps with yours.",
  "For those days when you can't remember where you've already applied.",
  "A place to write down the jobs you applied for, and what happened after.",
  "Some applications get a reply. Others don't. Keep track of both.",
  "Because 'I'll remember where I applied' doesn't always work.",
  "Job hunting is already enough work. Keeping track shouldn't be.",
  "One application leads to another. It's easy to lose track.",
];

// How long each letter takes, in milliseconds
const LETTER_DELAY = 45;

function pickLine() {
  const index = Math.floor(Math.random() * LINES.length);
  return LINES[index] ?? "";
}

export default function IntroLine() {
  // Picked once when the page opens, so it doesn't change while someone types
  const [line] = useState(pickLine);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (shown >= line.length) {
      return;
    }

    // Some people turn animations off, so they get the whole line at once
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(line.length);
      return;
    }

    const timer = setTimeout(() => {
      setShown(shown + 1);
    }, LETTER_DELAY);

    return () => {
      clearTimeout(timer);
    };
  }, [shown, line]);

  let caretClass = "intro-caret";
  if (shown >= line.length) {
    caretClass = "intro-caret done";
  }

  return (
    <p className="intro">
      <span>{line.slice(0, shown)}</span>
      <span className={caretClass} />
      <span className="intro-rest">{line.slice(shown)}</span>
    </p>
  );
}