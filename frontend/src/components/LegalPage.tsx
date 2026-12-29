import type { ReactNode } from "react";
import Colophon from "./Colophon";

type LegalPageProps = {
  title: string;
  updated: string;
  children: ReactNode;
};

export default function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <div className="sheet">
      <main className="legal">
        <a className="back-link" href="/">← The Job Journal</a>
        <h1>{title}</h1>
        <p>Last updated {updated}</p>
        {children}
      </main>
      <Colophon />
    </div>
  );
}