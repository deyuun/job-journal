import { useContext, useState } from 'react';
import { Application, updateDetails } from '../../api';
import { toDateInputValue } from '../../lib/dates';
import { JOB_TYPES, PLATFORMS } from '../../lib/platform';
import { GuestContext } from '../../lib/guestContext';
import { setGuestDetails } from '../../lib/guestStore';

type Props = {
  app: Application;
  onDateChange: (value: string) => void;
  // Called after the details are saved, so the list loads again
  onChanged: () => void;
};

type Draft = {
  platform: string;
  jobUrl: string;
  jobType: string;
};

export default function DetailsRow({ app, onDateChange, onChanged }: Props) {
  const isGuest = useContext(GuestContext);
  // The platform, job type, and link being edited. null means no edit in progress.
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');

  // What the platform and link inputs show: the draft while you're editing,
  // otherwise what's saved
  let platformValue = '';
  if (app.platform) {
    platformValue = app.platform;
  }

  let linkValue = '';
  if (app.jobUrl) {
    linkValue = app.jobUrl;
  }

  let jobTypeValue = '';
  if (app.jobType) {
    jobTypeValue = app.jobType;
  }

  let isEditing = false;
  if (draft !== null) {
    platformValue = draft.platform;
    linkValue = draft.jobUrl;
    jobTypeValue = draft.jobType;
    isEditing = true;
  }

  // Save only appears when there's an edit and a platform is picked
  let canSave = false;
  if (isEditing && platformValue !== '') {
    canSave = true;
  }

  let openHref = '';
  if (
    app.jobUrl &&
    (app.jobUrl.startsWith('http://') || app.jobUrl.startsWith('https://'))
  ) {
    openHref = app.jobUrl;
  }

  async function handleSave() {
    if (draft === null) {
      return;
    }

    const link = draft.jobUrl.trim();
    if (
      link !== '' &&
      !link.startsWith('http://') &&
      !link.startsWith('https://')
    ) {
      setError('The link needs to start with http:// or https://');
      return;
    }

    try {
      if (isGuest) {
        let guestUrl: string | null = null;
        if (link !== "") {
          guestUrl = link;
        }
        let guestJobType: string | null = null;
        if (draft.jobType !== "") {
          guestJobType = draft.jobType;
        }

        const saved = setGuestDetails(app.id, draft.platform, guestUrl, guestJobType);
        if (saved === false) {
          throw new Error("Could not save guest details");
        }
      } else {
        await updateDetails(app.id, draft.platform, link, draft.jobType);
      }
    } catch {
      setError("Couldn't save the details.");
      return;
    }

    setDraft(null);
    setError('');
    onChanged();
  }

  return (
    <div>
      <div className='detail-row'>
        <label>
          Applied on{' '}
          <input
            className='date-input'
            type='date'
            value={toDateInputValue(app.dateApplied)}
            onChange={(e) => onDateChange(e.target.value)}
          />
        </label>

        <label>
          Platform{' '}
          <select
            className='detail-input'
            value={platformValue}
            onChange={(e) =>
              setDraft({
                platform: e.target.value,
                jobUrl: linkValue,
                jobType: jobTypeValue,
              })
            }
          >
            <option value=''>Select platform</option>
            {PLATFORMS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Job type{' '}
          <select
            className='detail-input'
            value={jobTypeValue}
            onChange={(e) =>
              setDraft({
                platform: platformValue,
                jobUrl: linkValue,
                jobType: e.target.value,
              })
            }
          >
            <option value=''>Not specified</option>
            {JOB_TYPES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <div className='link-field'>
          <label>
            Link{' '}
            <input
              className='detail-input'
              placeholder='https://...'
              value={linkValue}
              onChange={(e) =>
                setDraft({
                  platform: platformValue,
                  jobUrl: e.target.value,
                  jobType: jobTypeValue,
                })
              }
            />
          </label>

          {canSave && (
            <button className='link-button' onClick={handleSave}>
              save
            </button>
          )}

          {openHref !== '' && (
            <a href={openHref} target='_blank' rel='noopener noreferrer'>
              open
            </a>
          )}
        </div>
      </div>

      {error !== '' && (
        <p style={{ color: 'var(--rust)', fontSize: 12, margin: '0 0 12px' }}>
          {error}
        </p>
      )}
    </div>
  );
}
