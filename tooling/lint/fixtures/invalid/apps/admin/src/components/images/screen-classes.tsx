/** components の部品の ui/ の外で、画面のコードに許した class と style を書く。 */
export const ScreenClasses = () => (
  <div className="grow">
    <span className="shrink-0">名前</span>
    <span className="min-w-0">説明</span>
    <span labelClassName="truncate">値</span>
    <span className="sr-only">読み上げ</span>
    <span style={{ color: "red" }}>色</span>
    <span className={["min-w-0"]}>配列</span>
  </div>
);
