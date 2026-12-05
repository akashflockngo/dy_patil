import { Reveal } from './Reveal.jsx';

export function SectionHead({ kicker, title, text, light = false, align = 'center' }) {
  return (
    <Reveal className={`section-head ${light ? 'light' : ''} align-${align}`}>
      {kicker && <p className="kicker">{kicker}</p>}
      <h2 className="display">{title}</h2>
      {text && <p className="lede">{text}</p>}
    </Reveal>
  );
}
