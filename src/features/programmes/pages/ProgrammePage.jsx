import { Link } from '../../../components/common/Link.jsx';
import { LEVEL_LABEL, PROGRAMS, programPath, schoolById, schoolPath } from '../../../constants/programsData.js';
import { CONTACT } from '../../../constants/campusData.js';
import { PROGRAMME_DETAILS, SCHOOL_DETAILS } from '../data/details.js';
import {
  Block,
  CheckList,
  ColumnList,
  EnquiryAside,
  FactStrip,
  MobileActions,
  PageHero,
  PageTabs,
  Rows,
  SourceNote,
  jumpTo
} from '../components/PageParts.jsx';

export default function ProgrammePage({ program }) {
  const school = schoolById(program.s);
  const sd = SCHOOL_DETAILS[school.id];
  const d = PROGRAMME_DETAILS[program.slug];
  const related = PROGRAMS.filter((p) => p.s === program.s && p.slug !== program.slug);

  const facts = [
    ['Level', LEVEL_LABEL[program.l]],
    d.duration && ['Duration', d.duration],
    d.intake && ['Intake', `${d.intake} seats`],
    d.approval && ['Approval', d.approval]
  ].filter(Boolean);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'eligibility', label: 'Eligibility' },
    d.specialisations && { id: 'specialisations', label: 'Specialisations' },
    d.highlights && { id: 'highlights', label: 'Highlights' },
    d.careers && { id: 'careers', label: 'Careers' },
    d.placements && { id: 'outcomes', label: 'Placements' },
    d.fees && { id: 'fees', label: 'Fees' },
    { id: 'enquire', label: 'Enquire' }
  ].filter(Boolean);

  return (
    <main id="page-content" className="pg">
      <PageHero
        photo={sd.photo}
        crumbs={[
          { label: 'Home', to: '/' },
          { label: 'Schools', to: '/#schools' },
          { label: school.name, to: schoolPath(school) },
          { label: program.n }
        ]}
        title={program.n}
        subtitle={d.full !== program.n ? d.full : null}
      >
        <a
          className="btn btn-primary"
          href="#enquire"
          onClick={(e) => {
            e.preventDefault();
            jumpTo('enquire');
          }}
        >
          Enquire about {program.n}
        </a>
        <a className="btn btn-glass" href={`tel:${CONTACT.admissionsTel}`}>
          Call {CONTACT.admissions}
        </a>
      </PageHero>

      <FactStrip facts={facts} />
      <PageTabs items={tabs} />

      <div className="wrap pg-body">
        <div className="pg-main">
          <Block id="overview" title="Overview">
            <p className="pg-lead">{d.overview}</p>
            <p className="pg-taught">
              Taught at the <Link to={schoolPath(school)}>{school.name}</Link>, D Y Patil University campus, Ambi.
              {d.mode && ` ${d.mode}.`}
            </p>
            {d.structure && (
              <>
                <h3 className="pg-h3">How the programme runs</h3>
                <CheckList items={d.structure} />
              </>
            )}
          </Block>

          <Block id="eligibility" title="Eligibility">
            <CheckList items={d.eligibility} />
            {d.entrance && (
              <>
                <h3 className="pg-h3">Entrance tests</h3>
                <CheckList items={d.entrance} />
              </>
            )}
          </Block>

          {d.specialisations && (
            <Block id="specialisations" title="Specialisations">
              <ColumnList items={d.specialisations} />
            </Block>
          )}

          {d.highlights && (
            <Block id="highlights" title="Programme highlights">
              <CheckList items={d.highlights} />
            </Block>
          )}

          {d.careers && (
            <Block id="careers" title="Career paths">
              <p className="pg-meta pg-meta-top">Roles and sectors named on the official programme page.</p>
              <ColumnList items={d.careers} />
            </Block>
          )}

          {d.placements && (
            <Block id="outcomes" title="Placements">
              <Rows rows={d.placements.stats} />
              {d.placements.recruiters && (
                <p className="pg-recruiters">
                  <b>Recruiters named:</b> {d.placements.recruiters.join(', ')}.
                </p>
              )}
              <p className="pg-meta">{d.placements.note}</p>
            </Block>
          )}

          {d.fees && (
            <Block id="fees" title="Fees">
              <Rows rows={d.fees.map(({ label, value }) => [label, value])} />
              <p className="pg-meta">
                As published by the university. Ask admissions about scholarships and the current year&apos;s fee
                structure.
              </p>
            </Block>
          )}

          <SourceNote source={d.source} notes={d.notes} />

          {related.length > 0 && (
            <section className="pg-block" aria-labelledby="related-h">
              <h2 id="related-h" className="pg-h2">
                Other programmes at the {school.name}
              </h2>
              <ul className="pg-links">
                {related.map((p) => (
                  <li key={p.slug}>
                    <Link to={programPath(p)}>{p.n}</Link>
                    <span>{LEVEL_LABEL[p.l]}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <EnquiryAside schoolId={school.id} programName={program.n} title="Enquire about this programme" />
      </div>
      <MobileActions />
    </main>
  );
}
