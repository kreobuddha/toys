import './Product.scss';
import { useEffect, useRef, type MouseEvent, type ReactElement } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { productItem, trackEcommerce, trackEvent, trackSiteError } from '@/analytics/analytics';
import { useLinks } from '@/app/useLinks';
import { CURRENCY, OTHERS_BRAND_SLUG } from '@/constants/productAttributes';
import { useCartActions } from '@/features/cart/useCartActions';
import { useCartItem } from '@/features/cart/useCartItem';
import { formatPrice, useLocale } from '@/i18n';
import { useProductLabels } from '@/i18n/productLabels';
import { errorReasonOf, httpStatusOf } from '@/utils/apiError';
import Button from '@components/Button/Button';
import QuantityStepper from '@components/QuantityStepper/QuantityStepper';
import { useGetProductQuery } from '@sections/Shop/api/productsApi';
import ProductGallery from './components/ProductGallery/ProductGallery';
import RelatedArticles from './components/RelatedArticles/RelatedArticles';

interface IFact {
  label: string;
  value: string;
}

const Product = (): ReactElement => {
  const { slug = '' } = useParams();
  const { t } = useTranslation(['shopSection', 'translation']);
  const locale = useLocale();
  const links = useLinks();
  const labels = useProductLabels();
  const cart = useCartActions('product');
  const { data, isLoading, isError, error } = useGetProductQuery(slug);
  const product = data?.product;
  const cartItem = useCartItem(product);
  const inStock = (product?.availableQuantity ?? 0) > 0;

  const isNotFound = errorReasonOf(error)?.endsWith('_NOT_FOUND') || httpStatusOf(error) === 404;

  // Once per toy opened, not on every refetch of the same one.
  const viewedId = useRef<number>(undefined);
  useEffect(() => {
    if (!product || viewedId.current === product.id) return;
    viewedId.current = product.id;
    trackEcommerce('view_item', [productItem(product)]);
  }, [product]);

  const shownError = isNotFound ? 'not_found' : isError ? 'request_failed' : undefined;
  useEffect(() => {
    if (shownError) trackSiteError('get_product', shownError);
  }, [shownError]);

  const handleAdd = (): void => {
    if (product) cart.add(product);
  };

  const handleQuantity = (quantity: number): void => {
    if (cartItem) cart.change(cartItem, quantity);
  };

  // A <details> section opened by the visitor: the click lands on its summary while still closed.
  const handleSectionClick =
    (section: 'included' | 'details' | 'safety') =>
    (event: MouseEvent<HTMLElement>): void => {
      const details = event.currentTarget.parentElement;
      if (product && details instanceof HTMLDetailsElement && !details.open) {
        trackEvent('product_section_expand', { item_id: String(product.id), section });
      }
    };

  const renderState = (): ReactElement | null => {
    if (isLoading) return <p className="product__state">{t('translation:common.loading')}</p>;
    if (isNotFound) return <p className="product__state">{t('product.notFound')}</p>;
    if (isError) return <p className="product__state">{t('translation:common.error')}</p>;
    return null;
  };

  const onlyFilled = (facts: IFact[]): IFact[] => facts.filter((fact) => fact.value);

  const summary = product
    ? onlyFilled([
        {
          label: t('product.age'),
          value: (product.ageRanges ?? [])
            .filter((range) => range !== 'PRODUCT_AGE_RANGE_UNSPECIFIED')
            .map(labels.ageOption)
            .join('; '),
        },
        {
          label: t('product.category'),
          value: (product.categories ?? []).map((category) => category.name).join('; '),
        },
      ])
    : [];

  const details = product
    ? onlyFilled([
        {
          label: t('product.brand'),
          // "Others" is the catalog's placeholder for a toy without a public brand.
          value: product.brand?.slug === OTHERS_BRAND_SLUG ? '' : (product.brand?.name ?? ''),
        },
        { label: t('product.material'), value: product.material ?? '' },
        { label: t('product.dimensions'), value: product.dimensions ?? '' },
        { label: t('product.condition'), value: labels.condition(product.condition) },
        { label: t('product.conditionNotes'), value: product.conditionNotes ?? '' },
      ])
    : [];

  const renderFacts = (facts: IFact[]): ReactElement => (
    <ul className="product__facts">
      {facts.map((fact) => (
        <li key={fact.label} className="product__fact">
          <span className="product__fact-label">{fact.label}:</span> {fact.value}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="product">
      <section className="container product__main">
        <Link to={links.shop} className="product__back">
          <img src="/icons/arrow-left.svg" alt="" className="product__back-icon" />
          {t('product.backToShop')}
        </Link>

        {renderState()}

        {product && (
          <div className="product__layout">
            <ProductGallery
              key={product.id}
              productId={product.id}
              images={product.imageUrls ?? []}
              alt={product.title}
              condition={product.condition}
              soldOut={!inStock}
            />

            <div className="product__info">
              <div className="product__purchase">
                <div className="product__heading">
                  <h1 className="product__title">{product.title}</h1>
                  <p className="product__price">
                    {formatPrice(product.priceEuroCents ?? 0, CURRENCY, locale)}
                  </p>
                  {summary.length > 0 && renderFacts(summary)}
                </div>

                <div className="product__actions">
                  {cartItem ? (
                    <QuantityStepper
                      value={cartItem.quantity}
                      max={product.availableQuantity}
                      onChange={handleQuantity}
                      className="product__quantity"
                    />
                  ) : (
                    <Button disabled={!inStock} onClick={handleAdd}>
                      {inStock ? t('product.addToCart') : t('product.outOfStock')}
                    </Button>
                  )}
                  <div className="product__buyback">
                    <p className="product__buyback-text">{t('product.buyback')}</p>
                    <Link
                      to={links.buyback}
                      className="product__buyback-link"
                      onClick={() =>
                        trackEvent('buyback_policy_click', {
                          source_page: 'product',
                          item_id: String(product.id),
                          placement: 'product_buyback',
                        })
                      }
                    >
                      {t('product.buybackLink')}
                      <img src="/icons/arrow-right.svg" alt="" width={24} height={24} />
                    </Link>
                  </div>
                </div>
              </div>

              {product.description && (
                <section className="product__section">
                  <h2 className="product__section-title">{t('product.description')}</h2>
                  <p className="product__description">{product.description}</p>
                </section>
              )}

              {product.setContents && (
                <details className="product__section product__details">
                  <summary
                    className="product__section-title product__summary"
                    onClick={handleSectionClick('included')}
                  >
                    {t('product.included')}
                    <img src="/icons/chevron-down.svg" alt="" className="product__chevron" />
                  </summary>
                  <p className="product__description">{product.setContents}</p>
                </details>
              )}

              {details.length > 0 && (
                <details className="product__section product__details">
                  <summary
                    className="product__section-title product__summary"
                    onClick={handleSectionClick('details')}
                  >
                    {t('product.details')}
                    <img src="/icons/chevron-down.svg" alt="" className="product__chevron" />
                  </summary>
                  {renderFacts(details)}
                </details>
              )}

              {product.safetyInfo && (
                <details className="product__section product__details">
                  <summary
                    className="product__section-title product__summary"
                    onClick={handleSectionClick('safety')}
                  >
                    {t('product.safety')}
                    <img src="/icons/chevron-down.svg" alt="" className="product__chevron" />
                  </summary>
                  <p className="product__description">{product.safetyInfo}</p>
                </details>
              )}
            </div>
          </div>
        )}
      </section>

      {product && (
        <RelatedArticles articleSlug={product.relatedArticleSlug} productId={product.id} />
      )}
    </div>
  );
};

export default Product;
