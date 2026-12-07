import './ProductCard.scss';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { productItem, trackEcommerce } from '@/analytics/analytics';
import { useLinks } from '@/app/useLinks';
import { CURRENCY } from '@/constants/productAttributes';
import { useCartActions } from '@/features/cart/useCartActions';
import { useCartItem } from '@/features/cart/useCartItem';
import { formatPrice, useLocale } from '@/i18n';
import { useProductLabels } from '@/i18n/productLabels';
import type { IProduct } from '@/types/product';
import ConditionTag from '@components/ConditionTag/ConditionTag';
import QuantityStepper from '@components/QuantityStepper/QuantityStepper';

interface ProductCardProps {
  product: IProduct;
  /** The list the card is shown in, for analytics: the shop's catalog or an article's toys. */
  list: 'shop' | 'article';
  /** Position in that list, from 0. */
  index: number;
}

const ProductCard = ({ product, list, index }: ProductCardProps): ReactElement => {
  const { t } = useTranslation(['shopSection', 'translation']);
  const locale = useLocale();
  const links = useLinks();
  const labels = useProductLabels();
  const cart = useCartActions(list);
  const cartItem = useCartItem(product);

  const handleSelect = (): void => {
    trackEcommerce('select_item', [productItem(product, index)], { item_list_id: list });
  };

  const href = links.product(product.slug);
  const inStock = (product.availableQuantity ?? 0) > 0;
  const meta = [product.categories?.[0]?.name, labels.ageSpan(product.ageRanges)].filter(Boolean);

  return (
    <article className="product-card">
      <Link
        to={href}
        className="product-card__image-link"
        tabIndex={-1}
        aria-hidden
        onClick={handleSelect}
      >
        <img src={product.imageUrls?.[0]} alt="" loading="lazy" className="product-card__image" />
        <ConditionTag
          condition={product.condition}
          soldOut={!inStock}
          className="product-card__tag"
        />
      </Link>
      {meta.length > 0 && <p className="product-card__meta">{meta.join(' · ')}</p>}
      <h3 className="product-card__title">
        <Link to={href} className="product-card__title-link" onClick={handleSelect}>
          {product.title}
        </Link>
      </h3>
      <div className="product-card__footer">
        <span className="product-card__price">
          {formatPrice(product.priceEuroCents ?? 0, CURRENCY, locale)}
        </span>
        <div className="product-card__cart">
          {cartItem ? (
            <QuantityStepper
              value={cartItem.quantity}
              max={product.availableQuantity}
              size="sm"
              onChange={(quantity) => cart.change(cartItem, quantity)}
            />
          ) : (
            <button
              type="button"
              className="product-card__add"
              aria-label={t('translation:common.addToCart')}
              disabled={!inStock}
              onClick={() => cart.add(product)}
            >
              <span className="product-card__add-icon" aria-hidden />
              <span className="product-card__add-label" aria-hidden>
                {t('shop.addShort')}
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
