import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLinks } from '@/app/useLinks';
import { SELL_FORM_ANCHOR, type Links } from '@/app/routes';
import { pageType, trackEvent } from '@/analytics/analytics';
import { openCookiePreferences } from '@/utils/cookieConsent';

interface LegalTextProps {
  text: string;
}

// `**bold**` labels, `[label](target)` links and bare email addresses, which become mailto links.
const TOKEN = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;

/** A Buyback Policy link in the copy; the brief names the Terms of service one `terms`. */
const trackBuybackLink = (): void => {
  const source = pageType();
  trackEvent('buyback_policy_click', {
    source_page: source,
    placement: source === 'terms_of_service' ? 'terms' : source,
  });
};

/** The target that opens the CookieYes panel rather than a page. */
const COOKIE_PREFERENCES = 'cookie-preferences';

/** Site pages a text may link to as `page:<name>`. */
const pageHref = (links: Links, page: string): string | undefined => {
  if (page === 'sellToUs') return links.sellToUs;
  if (page === 'sellForm') return `${links.sellToUs}#${SELL_FORM_ANCHOR}`;
  if (page === 'buyback') return links.buyback;
  return page in links.legal ? links.legal[page as keyof Links['legal']] : undefined;
};

const renderLink = (links: Links, label: string, target: string, key: number): ReactNode => {
  if (target === COOKIE_PREFERENCES) {
    return (
      <button
        key={key}
        type="button"
        className="legal-text__button"
        onClick={openCookiePreferences}
      >
        {label}
      </button>
    );
  }
  if (target.startsWith('page:')) {
    const page = target.slice('page:'.length);
    const href = pageHref(links, page);
    return href ? (
      <Link key={key} to={href} onClick={page === 'buyback' ? trackBuybackLink : undefined}>
        {label}
      </Link>
    ) : (
      label
    );
  }
  const external = target.startsWith('http');
  return (
    <a
      key={key}
      href={target}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : undefined)}
    >
      {label}
    </a>
  );
};

/**
 * A line of legal copy with its bold labels (`**Email:**`) and links. Site pages are written as `[Refund policy](page:refunds)`,
 * other targets as plain URLs (`https:`, `tel:`), and
 * `[Cookie preferences](cookie-preferences)` opens the cookie panel; email addresses are linked as they stand.
 */
const LegalText = ({ text }: LegalTextProps): ReactElement => {
  const links = useLinks();
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    parts.push(text.slice(last, match.index));
    const [, bold, label, target, email] = match;
    if (bold) parts.push(<strong key={match.index}>{bold}</strong>);
    else if (email) parts.push(renderLink(links, email, `mailto:${email}`, match.index));
    else parts.push(renderLink(links, label, target, match.index));
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
};

export default LegalText;
