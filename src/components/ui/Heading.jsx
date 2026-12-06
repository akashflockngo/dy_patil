import { Fragment } from 'react';

/**
 * A heading whose words can rise into view one after another (see motion/reveal.js and styles/motion.css).
 *
 * Each word sits in its own clipping box, so the words slide up from behind an invisible line instead of
 * fading. Screen readers get the plain title from aria-label and skip the per-word boxes, so it is read as
 * one sentence. Only plain-text titles are split; anything else renders as given.
 */
export function Heading({ as: Tag = 'h2', children, ...rest }) {
  if (typeof children !== 'string') return <Tag {...rest}>{children}</Tag>;
  const words = children.trim().split(/\s+/);
  return (
    <Tag {...rest} aria-label={children.trim()} data-split="">
      {words.map((word, i) => (
        // the space sits between the boxes (inside one it would be dropped), so lines still break normally
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="w" aria-hidden="true">
            <span style={{ '--i': i }}>{word}</span>
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}
