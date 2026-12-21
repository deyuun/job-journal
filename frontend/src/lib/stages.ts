export const STAGES = ["applied", "screen", "assessment", "interview", "final", "offer", "rejected", "ghosted"]

// This has the same colors from open cases
//  moving forward, stalled, or waiting
export function stageClass(stage: string) {
  if (["interview", "final", "offer"].includes(stage)) {
    return "moving";
  }
  if (["rejected", "ghosted"].includes(stage)) {
    return "stalled";
  }
  return "waiting";
}