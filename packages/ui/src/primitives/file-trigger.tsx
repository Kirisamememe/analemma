import { type ReactNode, useRef } from "react";
import { FileTrigger as AriaFileTrigger } from "react-aria-components";

/** ボタンなどからファイル選択を開くトリガーに渡す値。 */
type Props = {
  /** 受け付けるファイル形式(MIME タイプまたは拡張子)。 */
  acceptedFileTypes?: readonly string[] | undefined;
  /** 複数のファイルを選べるか。 */
  allowsMultiple?: boolean | undefined;
  /** ファイルを選んだときに呼ぶ関数。 */
  onSelect: (files: readonly File[]) => void;
  /** ファイル選択を開く操作(Button など)。 */
  children: ReactNode;
};

/** 任意の操作要素からファイル選択ダイアログを開くプリミティブ。 */
export const FileTrigger = ({
  acceptedFileTypes,
  allowsMultiple = false,
  onSelect,
  children,
}: Props): ReactNode => {
  const input = useRef<HTMLInputElement>(null);

  const handleSelect = (files: FileList | null): void => {
    const selected = files === null ? [] : Array.from(files);

    if (input.current !== null) input.current.value = "";

    if (selected.length > 0) onSelect(selected);
  };

  return (
    <AriaFileTrigger
      {...(acceptedFileTypes === undefined ? {} : { acceptedFileTypes })}
      allowsMultiple={allowsMultiple}
      ref={input}
      onSelect={handleSelect}
    >
      {children}
    </AriaFileTrigger>
  );
};
