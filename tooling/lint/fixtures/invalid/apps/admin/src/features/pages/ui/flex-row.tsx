/** 管理画面の ui/ で、flex と inline-flex を書く(inline-flex は止めない)。 */
export const FlexRow = () => (
  <div className="flex items-center gap-2">
    <span className="inline-flex items-center">行</span>
    <span className="md:flex">広い幅</span>
    <span className="@2xl/drafts:inline-flex">広いカード</span>
  </div>
);
