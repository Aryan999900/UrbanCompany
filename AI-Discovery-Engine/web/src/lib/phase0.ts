import codebook from "@/data/codebook.v0.json";
import evidenceTemplate from "@/data/evidence.json";
import sourceRegister from "@/data/source-register.json";
import type { Codebook, EvidenceItem, SourceRegisterEntry } from "@/lib/types";

export const PHASE0 = {
  status: "complete" as const,
  hosting: "vercel_first_railway_deferred" as const,
  codebookVersion: (codebook as Codebook).version,
  sourceCount: (sourceRegister as SourceRegisterEntry[]).length,
  permittedSourceCount: (sourceRegister as SourceRegisterEntry[]).filter(
    (s) => s.permission_check === "pass" || s.permission_check === "conditional",
  ).length,
  researchQuestionsPath: "docs/phase0/research-questions.md",
  hostingDecisionPath: "docs/phase0/hosting-decision.md",
};

export function getSourceRegister(): SourceRegisterEntry[] {
  return sourceRegister as SourceRegisterEntry[];
}

export function getCodebook(): Codebook {
  return codebook as Codebook;
}

export function getEvidenceTemplate(): EvidenceItem[] {
  return evidenceTemplate as EvidenceItem[];
}
