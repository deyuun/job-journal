import LegalPage from "../components/LegalPage";

export default function Terms() {
  return (
    <LegalPage title="Terms & Conditions" updated="December 30, 2026">
      <h2>What this is</h2>
      <p>
        The Job Journal is a place to keep track of your job applications. It is
        run by one person, Dean Harley Pal. By using it, you agree to these terms.
      </p>
      
      <h2>Who can use it</h2>
      <p>You need to be at least 18, or have a parent or guardian's permission.</p>

      <h2>Your account</h2>
      <p>
        Sign in codes go to your email, so keep your email account safe. Use an
        address that belongs to you.
      </p>

      <h2>What you write is yours</h2>
      <p>
        You keep all rights to your entries. They are only used to run the
        journal for you, as the <a href="/privacy">Privacy</a> page explains.
      </p>

      <h2>Please don't</h2>
      <ul>
        <li>Try to open other people's accounts or entries.</li>
        <li>Flood the site with automatic requests or get around its limits.</li>
        <li>Use it for anything illegal.</li>
      </ul>

      <h2>The AI can be wrong</h2>
      <p>
        An AI picks out the skills and writes the summary, and it makes mistakes.
        Check the original posting before you decide anything important.
      </p>

      <h2>No promises</h2>
      <p>
        The journal is free and offered as it is. It may be slow, change or stop
        working, and entries could be lost. Keep your own copy of anything you
        can't afford to lose. As far as the law allows, Dean is not responsible
        for losses that come from using it.
      </p>

      <h2>Ending it</h2>
      <p>
        You can delete your account at any time. Accounts that break these terms
        may be closed. If the journal ever shuts down, you will be told by email
        first whenever possible.
      </p>

      <h2>Changes and questions</h2>
      <p>
        If these terms change, the date at the top changes too. The laws of the
        Philippines apply. Write to{" "}
        <a href="mailto:paldeanharley@gmail.com">paldeanharley@gmail.com</a>.
      </p>
    </LegalPage>
  );
}