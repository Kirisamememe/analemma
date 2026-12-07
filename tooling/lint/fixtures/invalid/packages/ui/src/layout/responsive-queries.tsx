/** packages/ui で container query・viewport breakpoint・max variant・管理画面固有 class を書く。 */
export const UiResponsiveViolations = () => (
  <div className="@container">
    <span className="@sm:gap-4">container query</span>
    <span className="max-sm:hidden">max variant</span>
    <span className="sm:p-4">viewport breakpoint</span>
    <span className="aspect-image">admin utility</span>
    <span className="page-enter-animation">admin animation</span>
    <span className="max-w-full">ok</span>
  </div>
);
