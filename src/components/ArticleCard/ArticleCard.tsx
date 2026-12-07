import './ArticleCard.scss';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { trackEvent } from '@/analytics/analytics';
import type { IArticlePreview } from '@/types/article';
import { useLinks } from '@/app/useLinks';
import { formatDate, useLocale } from '@/i18n';

interface ArticleCardProps {
  article: IArticlePreview;
  /** For analytics: the list the card sits in. */
  placement: 'journal' | 'product_related';
  /** The toy whose page lists the card, if any. */
  productId?: number;
}

const ArticleCard = ({ article, placement, productId }: ArticleCardProps): ReactElement => {
  const { t } = useTranslation('journalSection');
  const locale = useLocale();
  const { article: href } = useLinks();

  const handleClick = (): void => {
    trackEvent('article_click', {
      article_id: article.slug,
      item_id: productId !== undefined ? String(productId) : undefined,
      placement,
    });
  };

  return (
    <article className="article-card">
      <Link to={href(article.slug)} className="article-card__cover-link" onClick={handleClick}>
        {article.cover && (
          <img
            src={article.cover.url}
            alt={article.cover.alt ?? ''}
            width={article.cover.width}
            height={article.cover.height}
            loading="lazy"
            className="article-card__cover"
          />
        )}
      </Link>
      <div className="article-card__body">
        {article.publishedAt && (
          <time dateTime={article.publishedAt} className="article-card__date">
            {formatDate(article.publishedAt, locale)}
          </time>
        )}
        <h2 className="article-card__title">
          <Link to={href(article.slug)} className="article-card__title-link" onClick={handleClick}>
            {article.title}
          </Link>
        </h2>
        <p className="article-card__excerpt">{article.excerpt}</p>
        <Link to={href(article.slug)} className="article-card__more" onClick={handleClick}>
          {t('journal.readMore')}
        </Link>
      </div>
    </article>
  );
};

export default ArticleCard;
