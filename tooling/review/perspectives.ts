/** Codex で流すレビュー。 */
export type CodexReviewer = {
  /** レビューを流すもの。 */
  readonly runner: "codex";
  /** モデルの ID。 */
  readonly model: string;
  /** reasoning effort(`model_reasoning_effort`)。 */
  readonly effort: string;
};

/** Cursor の CLI で流すレビュー。 */
export type CursorReviewer = {
  /** レビューを流すもの。 */
  readonly runner: "cursor";
  /** モデルの ID を、先に試す順に並べたもの。 */
  readonly models: readonly string[];
};

/** Antigravity の CLI(`agy`)で流すレビュー。 */
export type AgyReviewer = {
  /** レビューを流すもの。 */
  readonly runner: "agy";
  /** モデルの ID(reasoning effort を含む)。 */
  readonly model: string;
};

/** Claude Code の CLI(`claude`)で流すレビュー。 */
export type ClaudeReviewer = {
  /** レビューを流すもの。 */
  readonly runner: "claude";
  /** モデルの ID。 */
  readonly model: string;
  /** reasoning effort(`--effort`)。 */
  readonly effort: string;
};

/** レビューを流すものとモデル。 */
export type Reviewer =
  | CodexReviewer
  | CursorReviewer
  | AgyReviewer
  | ClaudeReviewer;

/** 観点に共通の項目。 */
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
