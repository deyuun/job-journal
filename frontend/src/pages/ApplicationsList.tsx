import { useEffect, useState } from 'react';
import {
  type Application,
  deleteApplication,
  getApplications,
  updateDate,
  updateStage,
  updateDetails,
  rereadPosting,

} from '../api';
import { STAGES, stageClass } from '../lib/stages';
import { monthKey, shortDate, toDateInputValue } from '../lib/dates';
import { JOB_TYPES, platformColor, PLATFORMS } from '../lib/platform';
import { groupByMonth } from '../lib/month';
import Logbook from '../components/records/Logbook';

const linkButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--pine)',
  cursor: 'pointer',
  fontSize: 12,
  fontFamily: 'IBM Plex Mono, monospace',
  marginRight: 8,
}

type DetailsDraft = {
  id: number;
  platform: string;
  jobUrl: string;
  jobType: string;
}

function tabClass(stage: string) {
  if (['interview', 'final', 'offer'].includes(stage)) {
    return 'moving';
  }
  if (['rejected', 'ghosted'].includes(stage)) {
    return 'stalled';
  }

  return 'waiting';
}

// "2 interview, 1 rejected", in the same order as the STAGES list
function stageSummary(apps: Application[]): string {
  const parts: string[] = [];

  for (const stage of STAGES) {
    const count = apps.filter((app) => app.currentStage === stage).length;

    if (count > 0) {
      parts.push(`${count} ${stage}`);
    }
  }

  return parts.join(', ');
}

function countLabel(count: number): string {
  if (count === 1) {
    return '1 application';
  }

  return `${count} applications`;
}

export default function ApplicationsList() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  // Tracks which row (by application id) is currently expanded | null means nothing is expanded
  // null means nothing is expanded
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Which months are open. Starts with only the current month
  const [openMonths, setOpenMonths] = useState<string[]>([
    monthKey(new Date()),
  ]);

  // The platform and link being edited in the open row. null means no edit in progress.
  const [detailsDraft, setDetailsDraft] = useState<DetailsDraft | null>(null);
  const [detailsError, setDetailsError] = useState("");


  const [readingId, setReadingId] = useState<number | null>(null);
  const [readError, setReadError] = useState('');

  async function load() {
    const data = await getApplications();
    setApps(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleStageChange(id: number, stage: string) {
    await updateStage(id, stage);
    load();
  }

  async function handleDateChange(id: number, value: string) {
    if (value === '') {
      return;
    }

    const year = Number(value.slice(0, 4));

    if (year < 2000) {
      return;
    }

    await updateDate(id, value);
    
    // Open the month it moved into
    const newMonth = value.slice(0, 7);
    if (!openMonths.includes(newMonth)) {
      setOpenMonths([...openMonths, newMonth]);
    }
    load();
  }
  async function handleDelete(id: number, company: string) {
    const confirmed = window.confirm(
      `Delete the ${company} application? This can't be undone.`,
    );
    if (!confirmed) {
      return;
    }
    await deleteApplication(id);
    load();
  }

  async function handleReadPosting(id: number) {
    setReadingId(id);
    setReadError('');

    try {
      await rereadPosting(id);
    } catch {
      setReadError("Couldn't read the posting. Try again in a minute.");
      setReadingId(null);
      return;
    }

    setReadingId(null);
    load();
  }

  async function handleDetailsSave(id: number) {
    if (detailsDraft === null || detailsDraft.id !== id) {
      return;
    }

    const link = detailsDraft.jobUrl.trim();
    if (link !== "" && !link.startsWith("http://") && !link.startsWith("https://")) {
      setDetailsError("The link needs to start with http:// or https://");
      return;
    }

    try {
      await updateDetails(id, detailsDraft.platform, link, detailsDraft.jobType);
    } catch {
      setDetailsError("Couldn't save the details.")
      return
    }

    setDetailsDraft(null);
    setDetailsError("");
    load();
  }

  function toggleExpanded(id: number) {
    // Switching rows, or closing one, drops any unsaved platform/link edit
    setDetailsDraft(null);
    setDetailsError('');
    setReadError('');

    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  }

  function toggleMonth(key: string) {
    if (openMonths.includes(key)) {
      // The group month row is already open, so close it leaving out of the list
      setOpenMonths(openMonths.filter((openKey) => openKey !== key));
    } else {
      setOpenMonths([...openMonths, key]);
    }
  }

  if (loading) {
    return <p style={{ color: 'var(--ink-soft)' }}>Retrieving records...</p>;
  }
  if (apps.length === 0) {
    return (
      <p style={{ color: 'var(--ink-soft)' }}>No applications filed yet.</p>
    );
  }

  const groups = groupByMonth(apps);

  return (
    <div>
      {groups.map((group) => {
        const isMonthOpen = openMonths.includes(group.key);

        let monthSymbol = '+';
        if (isMonthOpen) {
          monthSymbol = '-';
        }

        return (
          <div key={group.key}>
            <div className='month-row' onClick={() => toggleMonth(group.key)}>
              <span className='month-toggle' style={{color: 'var(--pine)'}}>{monthSymbol}</span>
              <span className='month-label'>{group.label}</span>
              <span className='month-count'>
                {countLabel(group.apps.length)}
              </span>
              <span className='month-meta'>{stageSummary(group.apps)}</span>
            </div>

            {isMonthOpen && (
              <div className='month-body'>
                {group.apps.map((app) => {
                  const isExpanded = expandedId === app.id;

                  let toggleSymbol = '+';
                  if (isExpanded) {
                    toggleSymbol = '-';
                  }

                  // What the platform and link inputs show: the draft while you're editing,
                  // otherwise what's saved
                  let platformValue = "";
                  if (app.platform) {
                    platformValue = app.platform;
                  }

                  let linkValue = "";
                  if (app.jobUrl) {
                    linkValue = app.jobUrl;
                  }

                  let jobTypeValue = "";
                  if (app.jobType) {
                    jobTypeValue = app.jobType;
                  }

                  let isEditingDetails = false;
                  if (detailsDraft !== null && detailsDraft.id === app.id) {
                    platformValue = detailsDraft.platform;
                    linkValue = detailsDraft.jobUrl;
                    jobTypeValue = detailsDraft.jobType;
                    isEditingDetails = true;
                  }
                  
                  // Save only appears when there's an edit and a platform is picked
                  let canSaveDetails = false;
                  if (isEditingDetails && platformValue !== "") {
                    canSaveDetails = true;
                  }

                  let openHref = "";
                  if (app.jobUrl && (app.jobUrl.startsWith("http://") || app.jobUrl.startsWith("https://"))) {
                    openHref = app.jobUrl
                  }

                  // What the AI read from the posting, in words
                  let readSummary = "not read yet";
                  if (app.degree) {
                    let degreeText = "no degree mentioned";
                    if (app.degree === "required") {
                      degreeText = "degree required";
                    } else if (app.degree === "preferred") {
                      degreeText = "degree preferred";
                    }

                    let yearsText = "years not stated";
                    if (app.minYears === 0) {
                      yearsText = "no experience asked";
                    } else if (app.minYears !== null) {
                      yearsText = `${app.minYears}+ years exp.`;
                    }

                    readSummary = `${degreeText} · ${yearsText}`;
                  }

                  let readLabel = "read posting";
                  if (app.degree) {
                    readLabel = "read again";
                  }
                  if (readingId === app.id) {
                    readLabel = "reading...";
                  }

                  return (
                    <div key={app.id}>
                      <div className='ledger-row'>
                        <div className={`tab ${tabClass(app.currentStage)}`} />

                        <span
                          onClick={() => toggleExpanded(app.id)}
                          style={{
                            cursor: 'pointer',
                            fontFamily: 'IBM Plex Mono, monospace',
                            color: 'var(--pine)',
                            width: 14,
                            flexShrink: 0,
                          }}
                        >
                          {toggleSymbol}
                        </span>

                        <div
                          className='ledger-company'
                          title={app.company}
                          onClick={() => toggleExpanded(app.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          {app.company}
                        </div>

                        <div
                          className='ledger-role'
                          title={app.role}
                          onClick={() => toggleExpanded(app.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          {app.role}
                        </div>

                        <div className='ledger-platform'>
                          {app.platform && (
                            <span>
                              <span className='platform-dot' style={{ backgroundColor: platformColor(app.platform)}}
                              />
                              {app.platform}
                            </span>
                          )}
                          {!app.platform && <span style={{ color: "var(--ink-soft)"}}>not set</span>}
                        </div>

                        <div className='ledger-type'>
                          {app.jobType && <span className='type-tag'>{app.jobType}</span>}
                        </div>

                        <div className='ledger-date'>
                          {shortDate(app.dateApplied)}
                        </div>

                        <select
                          className='stage-select'
                          value={app.currentStage}
                          onChange={(e) =>
                            handleStageChange(app.id, e.target.value)
                          }
                        >
                          {STAGES.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>

                        <button
                          onClick={() => handleDelete(app.id, app.company)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--rust)',
                            cursor: 'pointer',
                            fontSize: 12,
                            fontFamily: 'IBM Plex Mono, monospace',
                          }}
                          aria-label={`Delete ${app.company} application`}
                        >
                          del
                        </button>
                      </div>

                      {isExpanded && (
                        <div
                          style={{
                            background: 'var(--paper-raised)',
                            border: '1px solid var(--rule)',
                            borderTop: 'none',
                            padding: '20px 22px 22px',
                            fontSize: 14,
                            lineHeight: 1.6,
                          }}
                        >
                          <div className='detail-row'>
                            <label>
                              Applied on{' '}
                              <input
                                className='date-input'
                                type='date'
                                value={toDateInputValue(app.dateApplied)}
                                onChange={(e) => handleDateChange(app.id, e.target.value)}                           
                              />
                            </label>

                            <label>
                              Platform{' '}
                              <select
                                className='detail-input'
                                value={platformValue}
                                onChange={(e) => setDetailsDraft({id: app.id, platform: e.target.value, jobUrl: linkValue, jobType: jobTypeValue})}
                              >
                                <option value=''>Select platform</option>
                                {PLATFORMS.map((name) => (
                                  <option key={name} value={name}>{name}</option>
                                ))}
                              </select>
                            </label>

                            <label>
                              Job type{' '}
                              <select
                                className='detail-input'
                                value={jobTypeValue}
                                onChange={(e) => setDetailsDraft({ id: app.id, platform: platformValue, jobUrl: linkValue, jobType: e.target.value})}
                              >
                                <option value=''>Not specified</option>
                                {JOB_TYPES.map((name) => (
                                  <option key={name}value={name}>{name}</option>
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
                                  onChange={(e) => setDetailsDraft({ id: app.id, platform: platformValue, jobUrl: e.target.value, jobType: jobTypeValue })}
                                />
                              </label>

                              {canSaveDetails && (
                                <button onClick={() => handleDetailsSave(app.id)} style={linkButtonStyle}>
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
                          {detailsError !== "" && (
                            <p style={{ color: "var(--rust)", fontSize: 12, margin: "0 0 12px" }}>{detailsError}</p>
                          )}

                          <div className='detail-row'>
                            <span>Read from the job post: {readSummary}</span>
                            <button
                              onClick={() => handleReadPosting(app.id)}
                              disabled={readingId === app.id}
                              style={linkButtonStyle}
                            >
                              {readLabel}
                            </button>
                          </div>
                          {readError !== '' && (
                            <p style={{ color: 'var(--rust)', fontSize: 12, margin: '0 0 12px' }}>{readError}</p>
                          )}
                          <Logbook applicationId={app.id} currentStage={app.currentStage} onChanged={load}/>
                          <div
                              style={{
                                whiteSpace: 'pre-wrap',
                                maxHeight: 300,
                                overflow: 'auto',
                                maxWidth: 760,
                              }}
                            >
                              {app.jobDescription}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
