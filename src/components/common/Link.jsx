import { isPlainLeftClick, navigate } from '../../app/router.js';

/**
 * An ordinary <a href> (so it opens in a new tab, can be copied, and works before the JavaScript
 * loads) that switches pages inside the app on a plain click.
 */
export function Link({ to, onClick, children, ...rest }) {
  const handleClick = (e) => {
    onClick?.(e);
    if (!isPlainLeftClick(e) || rest.target) return;
    if (navigate(to)) e.preventDefault();
  };
  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
