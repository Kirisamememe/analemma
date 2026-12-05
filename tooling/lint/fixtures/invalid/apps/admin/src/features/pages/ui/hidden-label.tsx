/** feature の ui/ で、読み上げにだけ渡す中身に sr-only を書く。 */
export const HiddenLabel = () => (
  <span>
    <span className="sr-only">読み上げ</span>
    <span className="max-md:sr-only">狭い幅では読み上げだけ</span>
  </span>
);
