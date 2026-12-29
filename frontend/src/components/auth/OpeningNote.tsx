import TypedLine from "./TypedLine";


// Shown while the app finds out who is signed in
export default function OpeningNote() {
  return (
    <div className="opening" role="status">
      <TypedLine text="Opening your journal..." />
    </div>
  );
}