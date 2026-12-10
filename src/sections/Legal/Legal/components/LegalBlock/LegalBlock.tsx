import type { ReactElement } from 'react';
import clsx from 'clsx';
import LegalText from '../LegalText/LegalText';
import LegalTemplate from '../LegalTemplate/LegalTemplate';

/**
 * One piece of a section. A string is a paragraph; the rest are a small heading, a bulleted list,
 * lines kept together (an address), a button to an outside form and a folded sample text.
 */
export type ILegalBlock =
  | string
  | { subtitle: string }
  | { items: string[] }
  | { lines: string[] }
  | { action: { label: string; href: string } }
  | { template: { title: string; lines: string[]; copy?: boolean } };

/** "**KVK number:** 42124623": a labelled field, as opposed to a line of an address. */
const FIELD_LINE = /^\*\*[^*]+:\*\*\s*\S/;

interface LegalBlockProps {
  block: ILegalBlock;
}

/** A block of a text page from the footer or of the Buyback Policy, styled by `Legal.scss`. */
const LegalBlock = ({ block }: LegalBlockProps): ReactElement => {
  if (typeof block === 'string') {
    return (
      <p className="legal__text">
        <LegalText text={block} />
      </p>
    );
  }
  if ('subtitle' in block) return <p className="legal__subtitle">{block.subtitle}</p>;
  if ('items' in block) {
    return (
      <ul className="legal__list">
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
      <p className="legal__text">
        {block.lines.map((line) => (
          <span
            key={line}
            className={clsx('legal__line', FIELD_LINE.test(line) && 'legal__line--field')}
          >
            <LegalText text={line} />
          </span>
        ))}
      </p>
    );
  }
  if ('action' in block) {
    return (
      <a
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
  return <LegalTemplate {...block.template} />;
};

export default LegalBlock;
