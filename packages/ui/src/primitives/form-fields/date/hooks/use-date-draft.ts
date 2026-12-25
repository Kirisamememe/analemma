import { useState } from "react";

type DateDraftOptions = {
  /** 呼び出し元で管理する日付か日時。 */
  value?: string | null | undefined;
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (() => void) | undefined;
  /** 日付か日時が変わったときに呼ぶ関数。 */
  onChange?: ((value: string | null) => void) | undefined;
};

type DateDraft = {
  /** 日付が未完か。 */
  incomplete: boolean;
  /** 日付の入力欄から出たときの処理。 */
  onBlur: (incomplete: boolean) => void;
  /** 日付が変わったときの処理。 */
  onChange: (value: string | null) => void;
};

/** 日付の入力欄で blur 後に表示する検証状態。 */
export const useDateDraft = ({
  value,
  onBlur,
  onChange,
}: DateDraftOptions): DateDraft => {
  const [draft, setDraft] = useState({ value, incomplete: false });

  if (draft.value !== value) {
    setDraft({ value, incomplete: false });
  }

  return {
    incomplete: draft.value === value && draft.incomplete,
    onBlur: (incomplete) => {
      setDraft({ value, incomplete });
      onBlur?.();
    },
    onChange: (next) => {
      setDraft({ value, incomplete: false });
      onChange?.(next);
    },
  };
};
