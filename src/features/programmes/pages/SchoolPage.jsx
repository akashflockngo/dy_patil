import { Link } from '../../../components/common/Link.jsx';
import { LEVEL_LABEL, PROGRAMS, PROGRAM_LEVELS, programPath } from '../../../constants/programsData.js';
import { PROGRAMME_DETAILS, SCHOOL_DETAILS } from '../data/details.js';
import {
  Block,
  CheckList,
  EnquiryAside,
  FactStrip,
  MobileActions,
  PageHero,
  PageTabs,
  SourceNote,
  jumpTo
} from '../components/PageParts.jsx';

const joinWords = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

export default function SchoolPage({ school }) {
  const sd = SCHOOL_DETAILS[school.id];
  const programs = PROGRAMS.filter((p) => p.s === school.id);
  const levels = PROGRAM_LEVELS.filter((l) => programs.some((p) => p.l === l));

  const facts = [
    ['Programmes', String(programs.length)],
    ['Levels', joinWords(levels.map((l) => LEVEL_LABEL[l]))],
    sd.approvals && ['Approved by', joinWords(sd.approvals.map((a) => a.split(' (')[0].split(',')[0]))],
    ['Campus', 'Ambi, Pune']
  ].filter(Boolean);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'programmes', label: 'Programmes' },
    sd.people && { id: 'people', label: 'Leadership' },
    { id: 'enquire', label: 'Enquire' }
  ].filter(Boolean);

  return (
    <main id="page-content" className="pg">
      <PageHero
        photo={sd.photo}
        crumbs={[
          { label: 'Home', to: '/' },
          { label: 'Schools', to: '/#schools' },
          { label: school.name }
        ]}
        title={school.name}
        subtitle={sd.tagline}
      >
        <a
          className="btn btn-primary"
          href="#programmes"
          onClick={(e) => {
            e.preventDefault();
            jumpTo('programmes');
          }}
        >
          See {programs.length} programmes
        </a>
        <a
          className="btn btn-glass"
          href="#enquire"
          onClick={(e) => {
            e.preventDefault();
            jumpTo('enquire');
          }}
        >
          Enquire
        </a>
      </PageHero>

      <FactStrip facts={facts} />
      <PageTabs items={tabs} />

      <div className="wrap pg-body">
        <div className="pg-main">
          <Block id="overview" title="Overview">
            <p className="pg-lead">{sd.overview}</p>
            {sd.approvals && (
              <>
                <h3 className="pg-h3">Approvals</h3>
                <CheckList items={sd.approvals} />
              </>
            )}
          </Block>

          <Block id="programmes" title="Programmes">
            {levels.map((level) => (
              <div key={level} className="pg-level">
                <h3 className="pg-h3">{LEVEL_LABEL[level]}</h3>
                <ul className="pg-progs">
                  {programs
                    .filter((p) => p.l === level)
                    .map((p) => {
                      const d = PROGRAMME_DETAILS[p.slug];
                      const meta = [d.duration, d.intake && `${d.intake} seats`].filter(Boolean).join(', ');
                      return (
                        <li key={p.slug}>
                          <Link to={programPath(p)}>
                            <b>{p.n}</b>
                            <span>{d.overview}</span>
                            {meta && <small>{meta}</small>}
                          </Link>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </Block>

          {sd.people && (
            <Block id="people" title="Leadership">
              <dl className="pg-rows pg-people">
                {sd.people.map((p) => (
                  <div key={p.name}>
                    <dt>{p.role}</dt>
                    <dd>{p.name}</dd>
                  </div>
                ))}
              </dl>
            </Block>
          )}

          <SourceNote source={sd.source} />
        </div>

        <EnquiryAside schoolId={school.id} title={`Enquire about the ${school.name}`} />
      </div>
      <MobileActions />
    </main>
  );
}
