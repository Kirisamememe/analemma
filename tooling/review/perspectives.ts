/** Codex で流すレビュー。 */
export type CodexReviewer = {
  /** レビューに使う CLI。 */
  readonly runner: "codex";
  /** モデルの ID。 */
  readonly model: string;
  /** reasoning effort(`model_reasoning_effort`)。 */
  readonly effort: string;
};

/** Antigravity の CLI(`agy`)で流すレビュー。 */
export type AgyReviewer = {
  /** レビューに使う CLI。 */
  readonly runner: "agy";
  /** モデルの ID(reasoning effort を含む)。 */
  readonly model: string;
};

/** Claude Code の CLI(`claude`)で流すレビュー。 */
export type ClaudeReviewer = {
  /** レビューに使う CLI。 */
  readonly runner: "claude";
  /** モデルの ID。 */
  readonly model: string;
  /** reasoning effort(`--effort`)。 */
  readonly effort: string;
};

/** レビューに使う CLI とモデル。 */
export type Reviewer = CodexReviewer | AgyReviewer | ClaudeReviewer;

/** どの観点にも共通のプロパティ。 */
type PerspectiveBase = {
  /** `--perspective` に渡す名前で、prompt のファイルの名前。 */
  readonly id: string;
  /** 観点の名前。 */
  readonly label: string;
  /** 同じブランチを、この観点でレビューできる回数。 */
  readonly maxRounds: number;
};

/** 固定のモデルで流す観点。 */
type FixedPerspective = PerspectiveBase & {
  /** 固定のレビュー担当。 */
  readonly reviewer: Reviewer;
  /** 選択式でないこと。 */
  readonly reviewers?: undefined;
};

/** `--reviewer` でモデルを選ぶ観点。 */
type SelectablePerspective = PerspectiveBase & {
  /** 固定でないこと。 */
  readonly reviewer?: undefined;
  /** `--reviewer` で選べる名前ごとのレビュー担当。 */
  readonly reviewers: Readonly<Record<string, Reviewer>>;
};

/** レビューの観点。 */
export type Perspective = FixedPerspective | SelectablePerspective;

const SOL: CodexReviewer = {
  runner: "codex",
  model: "gpt-6.2-sol",
  effort: "xhigh",
};

const ASTRA: CodexReviewer = {
  runner: "codex",
  model: "gpt-6.2-astra",
  effort: "xhigh",
};

const NEON: AgyReviewer = {
  runner: "agy",
  model: "gemini-4-neon-high",
};

const CHILD_BRANCH_ROUNDS = 2;
const PHASE_BRANCH_ROUNDS = 2;

export const PERSPECTIVES: readonly Perspective[] = [
  {
    id: "architecture",
    label: "アーキテクチャ設計",
    reviewers: {
      astra: ASTRA,
      neon: NEON,
      opus: { runner: "claude", model: "opus", effort: "high" },
      "opus-xhigh": { runner: "claude", model: "opus", effort: "xhigh" },
    },
    maxRounds: CHILD_BRANCH_ROUNDS,
  },
  {
    id: "logic",
    label: "ビジネスロジック",
    reviewer: NEON,
    maxRounds: CHILD_BRANCH_ROUNDS,
  },
  {
    id: "security",
    label: "セキュリティ",
    reviewer: SOL,
    maxRounds: PHASE_BRANCH_ROUNDS,
  },
  {
    id: "wording",
    label: "言葉",
    reviewer: { runner: "agy", model: "gemini-4-hydrogen-high" },
    maxRounds: PHASE_BRANCH_ROUNDS,
  },
  {
    id: "coherence",
    label: "つながりと一貫性",
    reviewer: SOL,
    maxRounds: PHASE_BRANCH_ROUNDS,
  },
  {
    id: "accessibility",
    label: "アクセシビリティ",
    reviewer: SOL,
    maxRounds: CHILD_BRANCH_ROUNDS,
  },
  {
    id: "ui",
    label: "UI/UX",
    reviewer: SOL,
    maxRounds: CHILD_BRANCH_ROUNDS,
  },
];
