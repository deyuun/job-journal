import type { ExportedRecord } from "../api";
import { toDateInputValue } from "./dates";

const HEADERS = [
  "Company", 
  "Role", 
  "Stage", 
  "Date applied", 
  "Platform", 
  "Job type", 
  "Link",
  "Degree", 
  "Years asked", 
  "Skills", 
  "Stage history", 
  "Notes", 
  "Posting",
];

// Makes one value safe to put in a CSV file
function toCell(value: string | number | null): string {
  if (value === null) {
    return "";
  }

  let text = String(value);

  // Excel runs text that starts with these as a formula. A pasted posting
  // could hide one, so a ' in front keeps it as plain text
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  // Quotes around the value let it hold commas and new lines
  return `"${text.replace(/"/g, '""')}"`;
}

// "2026-12-17 screen", one per line
function datedLines(items: { 
  date: string; 
  text: string 
}[]): string {
  return items.map((item) => `${toDateInputValue(item.date)} ${item.text}`).join("\n");
}

export function recordsToCsv(records: ExportedRecord[]): string {
  const rows = [HEADERS.map(toCell).join(",")];

  for (const record of records) {
    const cells = [
      record.company,
      record.role,
      record.currentStage,
      toDateInputValue(record.dateApplied),
      record.platform,
      record.jobType,
      record.jobUrl,
      record.degree,
      record.minYears,
      record.skills.join(", "),
      datedLines(record.stages),
      datedLines(record.notes),
      record.jobDescription,
    ];
    rows.push(cells.map(toCell).join(","));
  }

  return rows.join("\r\n");
}

// Hands the text to the browser as a file to save
export function downloadCsv(csv: string, fileName: string) {
  // \uFEFF tells Excel the file is UTF-8, so ñ and ₱ show correctly
  const file = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();

  // Frees the memory once the browser has had time to start the download
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}