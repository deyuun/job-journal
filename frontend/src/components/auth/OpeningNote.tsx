// how far each written line goes across the page, in percent
const LINES = [78, 62, 86, 45];

// an empty page being written on, shown while the app finds out who is signed in
export default function OpeningNote() {
  return (
    <div className="opening" role="status">
      <p className="opening-title">Opening your journal...</p>
      {LINES.map((width, index) => (
        <span
          className="opening-line"
          key={width}
          style={{ width: `${width}%`, animationDelay: `${index * 0.45}s` }}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}