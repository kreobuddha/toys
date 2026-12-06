import './LegalTemplate.scss';
import { useEffect, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '@components/Button/Button';
import LegalText from '../LegalText/LegalText';

interface LegalTemplateProps {
  title: string;
  lines: string[];
  /** Offers a button that copies the whole template, e.g. an email to paste into a mail app. */
  copy?: boolean;
}

/**
 * Puts text on the clipboard. The Clipboard API needs a secure page (HTTPS or localhost), so on a
 * plain HTTP test server it falls back to copying a selected, hidden textarea.
 */
const copyText = async (text: string): Promise<boolean> => {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Refused, e.g. without focus: try the old way below.
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  return copied;
};

/** A ready-made text to send us, folded away until asked for. It is a sample, not a form. */
const LegalTemplate = ({ title, lines, copy = false }: LegalTemplateProps): ReactElement => {
  const { t } = useTranslation('legalSection');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = (): void => {
    void copyText(lines.join('\n')).then(setCopied);
  };

  return (
    <details className="legal-template">
      <summary className="legal-template__summary">
        {title}
        <img src="/icons/chevron-down.svg" alt="" className="legal-template__chevron" />
      </summary>
      <div className="legal-template__body">
        <p className="legal-template__text">
          {lines.map((line, index) => (
            <span key={index} className="legal-template__line">
              <LegalText text={line} />
            </span>
          ))}
        </p>
        {copy && (
          <Button
            variant="secondary"
            size="sm"
            className="legal-template__copy"
            onClick={handleCopy}
          >
            {copied ? t('templateCopied') : t('copyTemplate')}
          </Button>
        )}
      </div>
    </details>
  );
};

export default LegalTemplate;
