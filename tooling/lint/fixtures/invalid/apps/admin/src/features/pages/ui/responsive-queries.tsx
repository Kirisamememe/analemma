/** 管理画面の ui/ で、禁止されたレスポンシブ・コンテナ指定を書く。 */
export const ResponsiveViolations = () => (
  <div className="@container">
    <div className="@container/articles">
      <span className="max-sm:hidden">max viewport</span>
      <span className="@max-sm:hidden">max container</span>
      <span className="@sm/articles:block">named container</span>
      <span className="max-w-full sm:flex @sm:gap-4 @md:grid-cols-3">ok</span>
    </div>
  </div>
);
