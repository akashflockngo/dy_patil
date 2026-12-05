/**
 * Displays a published figure. Figures are shown as-is (no count-up animation):
 * a number that animates draws attention to the animation rather than the fact.
 */
export function Counter({ to, suffix = '', format = true }) {
  return (
    <span>
      {format ? Number(to).toLocaleString('en-IN') : to}
      {suffix}
    </span>
  );
}
