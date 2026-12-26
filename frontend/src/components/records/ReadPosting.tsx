import { useContext, useState } from 'react';
import { Application, rereadPosting } from '../../api';
import { GuestContext } from '../../lib/guestContext';

type Props = {
  app: Application;
  onChanged: () => void;
};

export default function ReadPosting({ app, onChanged }: Props) {
  const isGuest = useContext(GuestContext);
  if (isGuest) {
    return <p className='guest-note'>Sign in to have your posting read.</p>
  }
  
  const linkButtonStyle: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    color: 'var(--pine)',
    cursor: 'pointer',
    fontSize: 12,
    fontFamily: 'IBM Plex Mono, monospace',
    marginRight: 8,
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleRead() {
    setBusy(true);
    setError('');

    try {
      await rereadPosting(app.id);
    } catch {
      setError("Couldn't read the posting. Try again in a minute.");
      setBusy(false);
      return;
    }

    setBusy(false);
    onChanged();
  }

  // What the AI read from the posting, in words
  let readSummary = 'not read yet';
  if (app.degree) {
    let degreeText = 'no degree mentioned';
    if (app.degree === 'required') {
      degreeText = 'degree required';
    } else if (app.degree === 'preferred') {
      degreeText = 'degree preferred';
    }

    let yearsText = 'years not stated';
    if (app.minYears === 0) {
      yearsText = 'no experience asked';
    } else if (app.minYears !== null) {
      yearsText = `${app.minYears}+ years exp.`;
    }

    readSummary = `${degreeText}, ${yearsText}`;
  }

  let readLabel = 'read posting';
  if (app.degree) {
    readLabel = 'read again';
  }
  if (busy) {
    readLabel = 'reading...';
  }

  return (
    <div>
      <div className='detail-row'>
        <span>Read from the job post: {readSummary}</span>
        <button onClick={handleRead} disabled={busy} style={linkButtonStyle}>
          {readLabel}
        </button>
      </div>

      {error !== '' && (
        <p style={{ color: 'var(--rust)', fontSize: 12, margin: '0 0 12px' }}>
          {error}
        </p>
      )}
    </div>
  );
}
