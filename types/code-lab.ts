export type CodeLanguage = "python" | "sql" | "html";

export type PlaygroundMode = "rewrite" | "challenge" | "sandbox";

export interface SqlTableResult {
  columns: string[];
  rows: (string | number | null | Uint8Array)[][];
}

export interface CodeRunResult {
  success: boolean;
  stdout: string;
  stderr?: string;
  sqlTables?: SqlTableResult[];
  htmlPreview?: string;
  durationMs: number;
}

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  actualSummary: string;
  expectedSummary: string;
}

export interface CodeTestCase {
  id: string;
  label: string;
  stdin?: string;
  expectedOutput?: string;
  pythonTestCode?: string;
  expectedSql?: {
    minRows?: number;
    exactRows?: number;
    requiredColumns?: string[];
    mustContainValue?: string;
  };
  expectedHtml?: {
    requiredTags?: string[];
    requiredCssProps?: string[];
    mustContainText?: string[];
  };
}

export interface CodeChallenge {
  id: string;
  lessonSlug?: string;
  grade: 10 | 11 | 12;
  language: CodeLanguage;
  title: string;
  description: string;
  instructions: string[];
  referenceCode: string;
  starterCode: string;
  defaultStdin?: string;
  sqlSeed?: string;
  htmlWrapTemplate?: string;
  testCases: CodeTestCase[];
  hint: string;
  xpReward: number;
}
