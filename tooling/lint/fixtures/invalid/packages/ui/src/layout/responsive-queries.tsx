/** packages/ui で container query と max variant を書く。 */
export const UiResponsiveViolations = () => (
  <div className="@container">
    <span className="@sm:gap-4">container query</span>
    <span className="max-sm:hidden">max variant</span>
    <span className="max-w-full sm:p-4">ok</span>
  </div>
);
