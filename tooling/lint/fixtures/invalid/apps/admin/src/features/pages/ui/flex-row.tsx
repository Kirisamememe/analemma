/** 管理画面の ui/ で、素の flex を書く(inline-flex とレスポンシブ復帰の sm:flex は止めない)。 */
export const FlexRow = () => (
  <div className="flex items-center gap-2">
    <span className="inline-flex items-center">行</span>
    <span className="hidden sm:flex">広い幅</span>
    <span className="hidden @md:inline-flex">広いカード</span>
    <span className="hover:flex">非レスポンシブ variant</span>
  </div>
);
