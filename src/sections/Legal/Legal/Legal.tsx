import './Legal.scss';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import type { LegalPage } from '@/app/routes';
import { openCookiePreferences } from '@/utils/cookieConsent';
import Button from '@components/Button/Button';
import LegalText from './components/LegalText/LegalText';
import LegalTemplate from './components/LegalTemplate/LegalTemplate';

interface LegalProps {
  page: LegalPage;
}

/**
 * One piece of a section. A string is a paragraph; the rest are a small heading, a bulleted list,
 * lines kept together (an address), a button to an outside form and a folded sample text.
 */
type ILegalBlock =
  | string
  | { subtitle: string }
  | { items: string[] }
  | { lines: string[] }
  | { action: { label: string; href: string } }
  | { template: { title: string; lines: string[]; copy?: boolean } };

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

const renderBlock = (block: ILegalBlock, key: number): ReactElement => {
  if (typeof block === 'string') {
    return (
      <p key={key} className="legal__text">
        <LegalText text={block} />
      </p>
    );
  }
  if ('subtitle' in block) {
    return (
      <p key={key} className="legal__subtitle">
        {block.subtitle}
      </p>
    );
  }
  if ('items' in block) {
    return (
      <ul key={key} className="legal__list">
        {block.items.map((item) => (
          <li key={item}>
            <LegalText text={item} />
          </li>
        ))}
      </ul>
    );
  }
  if ('lines' in block) {
    return (
      <p key={key} className="legal__text">
        {block.lines.map((line) => (
          <span key={line} className="legal__line">
            <LegalText text={line} />
          </span>
        ))}
      </p>
    );
  }
  if ('action' in block) {
    return (
      <a
        key={key}
        href={block.action.href}
        target="_blank"
        rel="noreferrer"
        className="button button--secondary legal__action"
      >
        {block.action.label}
        <img src="/icons/arrow-right.svg" alt="" width={24} height={24} />
      </a>
    );
  }
  return <LegalTemplate key={key} {...block.template} />;
};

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
              {page === 'cookies' && index === 0 && (
                <Button className="legal__action" onClick={openCookiePreferences}>
                  {t('cookiePreferencesButton')}
                </Button>
              )}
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
                    {section.blocks.map(renderBlock)}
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
