// The small note at the end of the page, like the last page of a book
export default function Colophon() {
  return (
    <footer className="colophon">
      <p>The Job Journal · by Dean Harley Pal</p>
      <p>
        <a href="https://ko-fi.com/deyun" target="_blank" rel="noreferrer">
          Buy me a coffee
        </a>
      </p>
      <p className="colophon-note">
        Postings and notes are read by an AI service (Groq) to find skills and
        write your summary.
      </p>
    </footer>
  );
}