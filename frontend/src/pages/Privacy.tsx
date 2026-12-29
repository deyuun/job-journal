import Colophon from "../components/Colophon";

export default function Privacy() {
  return (
    <div className="sheet">
      <main className="privacy">
        <a className="back-link" href="/">
          ← The Job Journal
        </a>
        <h1>Privacy</h1>
        <p>Last updated December 29, 2026</p>

        <h2>What is kept</h2>
        <p>
          Your email address and what you write in your journal: companies,
          roles, links, postings, stages and notes. Each sign in also records
          the IP address and browser it came from.
        </p>

        <h2>Guest entries</h2>
        <p>
          Without an account, your entries stay in your browser. They are only
          sent to the server if you sign in and choose to add them.
        </p>

        <h2>Who helps run it</h2>
        <p>
          Groq, an AI service, reads your postings to pick out the skills, and
          your notes to write your summary. Resend sends the sign in codes.
          Vercel runs the site, and Neon stores the database.
        </p>

        <h2>Cookies</h2>
        <p>Only the ones that keep you signed in. No ads and no tracking.</p>

        <h2>Deleting your account</h2>
        <p>
          Open the menu under your email and choose Delete account. This removes
          your account and every entry. Backups may keep a copy for a short time.
        </p>

        <h2>Questions</h2>
        <p>
          Write to{" "}
          <a href="mailto:paldeanharley@gmail.com">paldeanharley@gmail.com</a>.
        </p>
      </main>
      <Colophon />
    </div>
  );
}