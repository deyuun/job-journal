import { afterEach, describe, expect, it, vi } from "vitest";
import { extractPosting } from "../src/services/llmExtract.js";

// Stands in for Groq, so the tests are free and never use the internet
function aiAnswers(content: string) {
  const body = { choices: [{ message: { content }, finish_reason: "stop" }] };
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body)));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("extractPosting", () => {
  it("reads a normal answer", async () => {
    aiAnswers('{"requirements": ["JS", "SQL"], "degree": "required", "minYears": 2}');

    expect(await extractPosting("a posting")).toEqual({
      requirements: ["JavaScript", "SQL"],
      degree: "required",
      minYears: 2,
    });
  });

  it("finds the JSON when there is other text around it", async () => {
    aiAnswers('Here you go:\n```json\n{"requirements": ["SQL"], "degree": "none", "minYears": null}\n```');

    const posting = await extractPosting("a posting");
    expect(posting.requirements).toEqual(["SQL"]);
  });

  it("ignores a degree or number of years that makes no sense", async () => {
    aiAnswers('{"requirements": [], "degree": "maybe", "minYears": 99}');

    const posting = await extractPosting("a posting");
    expect(posting.degree).toBeNull();
    expect(posting.minYears).toBeNull();
  });

  it("fails when the answer was cut off", async () => {
    // The code logs the bad answer. This keeps it out of the test results
    vi.spyOn(console, "error").mockImplementation(() => {});
    aiAnswers('{"requirements": ["SQL", "Rea');

    await expect(extractPosting("a posting")).rejects.toThrow("valid JSON");
  });

  it("fails when Groq says there were too many requests", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Too many requests", { status: 429 })));

    await expect(extractPosting("a posting")).rejects.toThrow("429");
  });
});