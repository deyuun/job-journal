// The small note at the end of the page, like the last page of a book
export default function Colophon() {
  return (
    <footer className="colophon">
      <img src="/favicon-512.png?v=2" alt="" width="28" height="28" />
      <p>The Job Journal, by Dean Harley Pal</p>
      <p className="colophon-links">
        <a href="https://ko-fi.com/deyun" target="_blank" rel="noreferrer">
          Buy me a coffee
        </a>
        {" · "}
        <a href="/privacy" target="_blank">
          Privacy
        </a>
        {" · "}
        <a href="/terms" target="_blank">
          Terms
        </a>
      </p>
    </footer>
  );
}