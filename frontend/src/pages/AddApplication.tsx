import { useContext, useState } from "react";
import { JOB_TYPES, PLATFORMS } from "../lib/platform";
import { createApplication } from "../api";
import { GuestContext } from "../lib/guestContext";
import { addGuestEntry, today } from "../lib/guestStore";



export default function AddApplication() {
  const isGuest = useContext(GuestContext);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // The company that was just filed, for the message beside the button
  const [filedCompany, setFiledCompany] = useState("");
  const [platform, setPlatform] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [jobType, setJobType] = useState("");


  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {

    e.preventDefault();
    setFiledCompany("");


    if (!company || !role || !jobDescription || !platform){
      setError("Fill in the company, role, platform, and posting text before filing.");
      return
    }

    const link = jobUrl.trim();

    if (link !== "" && !link.startsWith("http://") && !link.startsWith("https://")) {
      setError("The link needs to start with http:// or https://");
      return
    }

    setError("");
    setSaving(true);

    if (isGuest) {
      let guestUrl: string | null = null;
      if (link !== "") {
        guestUrl = link;
      }
      let guestJobType: string | null = null;
      if (jobType !== "") {
        guestJobType = jobType;
      }

      const result = addGuestEntry({
        company,
        role,
        jobDescription,
        appliedDate: today(),
        platform,
        jobUrl: guestUrl,
        jobType: guestJobType,
      });

      if (result.ok === false) {
        setError(result.error);
        setSaving(false);
        return;
      }

      setFiledCompany(company);
      setCompany("");
      setRole("");
      setPlatform("");
      setJobType("");
      setJobUrl("");
      setJobDescription("");
      setSaving(false);
      return;
    }

    try {
      await createApplication({
        company, role, platform, jobUrl: link, jobType, jobDescription
      });
      setFiledCompany(company);
      setCompany("");
      setRole("");
      setPlatform("");
      setJobType("");
      setJobUrl("");
      setJobDescription("");
    } catch (problem) {
      let message = "Couldn't save that. Try again in a minute.";
      if (problem instanceof Error) {
        message = problem.message;
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  let filedText = "";
  if (filedCompany !== "") {
    filedText = `${filedCompany} is filed. It's in your records.`;
  }

  let buttonText = 'File this entry';
  if (saving) {
    buttonText = "Filing..."
  }
  
  let formNote = "When you file it, the skills in the posting are picked out and filed with it.";
  if (isGuest) {
    formNote = "Guests file entries without reading the posting. Sign in to have the skills picked out.";
  }

  return (
    <div>
      <p className="section-label">New entry</p>
      {/* Typing the next entry clears the message about the last one */}
      <form className="intake" onSubmit={handleSubmit} onChange={() => setFiledCompany("")}>
        <div className="intake-row">
          <div className="field">
            <label>Company</label>
            <input value={company} onChange={(e) => setCompany(e.target.value) } placeholder="Acme Corp"/>
          </div>
          <div className="field">
            <label>Role</label>
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Junior backend developer"/>
          </div>
        </div>

        <div className="intake-row">
          <div className="field">
            <label>Platform</label>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
              <option value="">Where did you find it?</option>
              {PLATFORMS.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Job type (optional)</label>
            <select value={jobType} onChange={(e) => setJobType(e.target.value)}>
              <option value="">Not specified</option>
              {JOB_TYPES.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="field">
              <label>Link to the post (optional)</label>
              <input value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} placeholder="https://..."/>
          </div>
        </div>

        
        <div className="field" style={{ marginBottom: 10 }}>
          <label>Posting text</label>
          <textarea
            className="ruled"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the listing as written"
            maxLength={20000}
          />
        </div>
        <p className="form-note">
          {formNote}
        </p>
        
        {error && <p style={{ color: "var(--rust)", fontSize: 13}}>{error}</p>}
        <div className="file-row">
          <button className="file-btn" type="submit" disabled={saving}>
            {buttonText}
          </button>
          <p className="filed-note" role="status">{filedText}</p>
        </div>
      </form>
    </div>
  )
}