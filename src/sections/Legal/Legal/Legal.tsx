import './Legal.scss';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import type { LegalPage } from '@/app/routes';
import LegalBlock, { type ILegalBlock } from './components/LegalBlock/LegalBlock';

interface LegalProps {
  page: LegalPage;
}

/** A titled part of a page; level 3 sections sit under the level 2 one before them. */
interface ILegalSection {
  title?: string;
  level?: number;
  blocks: ILegalBlock[];
}

interface ILegalDocument {
  title: string;
  /** The document's language when it differs from the site's, e.g. the Dutch company details. */
  lang?: string;
  updated?: string;
  intro?: string;
  sections: ILegalSection[];
}

interface ILegalContent extends ILegalDocument {
  /** The same document in other languages, each in a card of its own below the first. */
  translations?: ILegalDocument[];
}

/**
 * A plain text page from the footer. The copy comes from the team's Notion pages; places still
 * to be decided are marked in square brackets.
 */
const Legal = ({ page }: LegalProps): ReactElement => {
  const { t } = useTranslation('legalSection');
  const content = t(`pages.${page}`, { returnObjects: true }) as ILegalContent;
  const documents = [content, ...(content.translations ?? [])];

  return (
    <div className="legal-page">
      <div className="container legal">
        {documents.map((document, index) => (
          <article key={document.title} lang={document.lang} className="legal__document">
            {index === 0 ? (
              <h1 className="legal__title">{document.title}</h1>
            ) : (
              <h2 className="legal__title">{document.title}</h2>
            )}
            <div className="legal__card">
              {document.updated && <p className="legal__updated">{document.updated}</p>}
              {document.intro && <p className="legal__intro">{document.intro}</p>}
              {document.sections.map((section, sectionIndex) => {
                const Heading = section.level === 3 ? 'h3' : 'h2';
                return (
                  <section
                    key={`${section.title}-${sectionIndex}`}
                    className={clsx(
                      'legal__section',
                      section.level === 3 && 'legal__section--minor'
                    )}
                  >
                    {section.title && (
                      <Heading
                        className={clsx(
                          'legal__heading',
                          section.level === 3 && 'legal__heading--minor'
                        )}
                      >
                        {section.title}
                      </Heading>
                    )}
                    {section.blocks.map((block, blockIndex) => (
                      <LegalBlock key={blockIndex} block={block} />
                    ))}
                  </section>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export default Legal;
