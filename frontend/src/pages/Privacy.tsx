import LegalPage from "../components/LegalPage";

export default function Privacy() {
  return (
    <LegalPage title="Privacy" updated="December 31, 2026">
      <h2>The short version</h2>
      <p>
        Your journal is yours. It is not sold, there are no ads, and you can
        delete everything at any time.
      </p>

      <h2>What is kept, and why</h2>
      <ul>
        <li>Your email address, to sign you in.</li>
        <li>What you write: companies, roles, links, postings, stages and notes. This is the journal itself.</li>
        <li>The IP address and browser of each sign in, to keep accounts safe.</li>
      </ul>

      <h2>Guest entries</h2>
      <p>
        Without an account, your entries stay in your browser. They are only
        sent to the server if you sign in and choose to add them.
      </p>

      <h2>Who helps run it</h2>
      <ul>
        <li>Vercel runs the site.</li>
        <li>Neon stores the database.</li>
        <li>Resend sends the sign in codes.</li>
        <li>Groq, an AI service, reads your postings to pick out the skills, and your notes to write your summary.</li>
      </ul>
      <p>
        These companies may handle your data outside the Philippines. Please
        don't put passwords, ID numbers or bank details in your notes.
      </p>

      <h2>Cookies</h2>
      <p>Only the ones that keep you signed in. No tracking.</p>

      <h2>How long it is kept</h2>
      <p>
        Until you delete it. Open the menu under your email and choose Delete
        account to remove your account and every entry. Backups may keep a copy
        for a short time after that.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see your data, get a copy, correct it, delete it, or
        object to how it is used. To get a copy, open the menu under your email and choose Download my records.
        If you think your data was handled wrongly,
        you can also complain to the National Privacy Commission of the
        Philippines.
      </p>

      <h2>Changes and questions</h2>
      <p>
        If this page changes, the date at the top changes too. Dean Harley Pal
        runs The Job Journal and is responsible for your data. Write to{" "}
        <a href="mailto:paldeanharley@gmail.com">paldeanharley@gmail.com</a>.
      </p>
    </LegalPage>
  );
}