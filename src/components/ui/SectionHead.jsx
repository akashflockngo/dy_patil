import { Heading } from './Heading.jsx';

export function SectionHead({ kicker, title, text, light = false, align = 'center' }) {
  return (
    <div className={`section-head ${light ? 'light' : ''} align-${align}`}>
      {kicker && <p className="kicker">{kicker}</p>}
      <Heading className="display">{title}</Heading>
      {text && <p className="lede">{text}</p>}
    </div>
  );
}
