/** feature の ui/ で、縦の並べ方を flex-col で書く。 */
export const FlexColumn = () => (
  <div className="flex-col gap-2">
    <div className="@sm:flex-col">名前</div>
    <div className="hover:flex-col">非レスポンシブ variant</div>
  </div>
);
