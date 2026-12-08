const wide = "grow";

/** 画面のコードで見た目を書く。 */
export const StyledScreen = () => (
  <div className="flex gap-2">
    <span className={wide}>名前</span>
    <span style={{ color: "red" }}>説明</span>
    <span {...{ className: "flex" }}>値</span>
    <span className={wide === "grow" ? wide : "grow"}>名前</span>
    <span className={`grow ${wide}`}>名前</span>
    <span className={wide === "grow" ? "flex" : "grow"}>名前</span>
    <span className={`grow ${wide === "grow" ? "flex" : ""}`}>名前</span>
  </div>
);
