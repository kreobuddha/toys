import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLinks } from '@/app/useLinks';
import type { Links } from '@/app/routes';

interface LegalTextProps {
  text: string;
}

// `[label](target)` links and bare email addresses, which become mailto links.
const TOKEN = /\[([^\]]+)\]\(([^)]+)\)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;

/** Site pages a text may link to as `page:<name>`. */
const pageHref = (links: Links, page: string): string | undefined => {
  if (page === 'sellToUs') return links.sellToUs;
  return page in links.legal ? links.legal[page as keyof Links['legal']] : undefined;
};

const renderLink = (links: Links, label: string, target: string, key: number): ReactNode => {
  if (target.startsWith('page:')) {
    const href = pageHref(links, target.slice('page:'.length));
    return href ? (
      <Link key={key} to={href}>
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
 * A line of legal copy with its links. Site pages are written as `[Refund policy](page:refunds)`,
 * other targets as plain URLs (`https:`, `tel:`); email addresses are linked as they stand.
 */
const LegalText = ({ text }: LegalTextProps): ReactElement => {
  const links = useLinks();
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    parts.push(text.slice(last, match.index));
    const [, label, target, email] = match;
    parts.push(
      email
        ? renderLink(links, email, `mailto:${email}`, match.index)
        : renderLink(links, label, target, match.index)
    );
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
};

export default LegalText;
