import assert from "node:assert/strict";
import { followUpDecision, parseMatter } from "./legaltech_intake.ts";

const matter = parseMatter({
  matter_id: "course-42",
  practice_area: "employment",
  signed_document_url: "https://example.com/signed/course-42",
  deadline: "2026-01-03T00:00:00.000Z",
});

assert.equal(followUpDecision(matter).priority, "follow-up");
console.log("deadline decision: follow-up");
