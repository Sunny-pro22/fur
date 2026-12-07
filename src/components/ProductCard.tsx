import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { useShortlist } from '../context/ShortlistContext';
import {
  calculateDiscountPercent,
  formatINR,
  formatPricing,
  getEffectiveSellingPrice,
} from '../utils/format';
import type { ProductWithRelations } from '../types/database';

interface ProductCardProps {
  product: ProductWithRelations;
  contextQuery?: string;
}

export default function ProductCard({ product, contextQuery }: ProductCardProps) {
  const { isSaved, toggleSaved } = useShortlist();
  const saved = isSaved(product.id);
  const detailHref = contextQuery
    ? `/furniture/${product.slug}${contextQuery}`
    : `/furniture/${product.slug}`;
  const sellingPrice = getEffectiveSellingPrice(product);
  const discountPercent =
    product.discount_percent && product.discount_percent > 0
      ? product.discount_percent
      : calculateDiscountPercent(product.original_price_inr, sellingPrice);
  const hasOriginalMrp =
    product.original_price_inr !== null &&
    product.original_price_inr !== undefined &&
    sellingPrice !== null &&
    product.original_price_inr > sellingPrice;

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link to={detailHref} aria-label={product.name}>
          <img src={product.image_url} alt={product.name} loading="lazy" />
        </Link>
        <div className="product-card__top-badges">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {product.tag && <span className="badge badge--dark">{product.tag}</span>}
            {discountPercent > 0 && (
              <span className="badge badge--brass">{discountPercent}% Off</span>
            )}
            {!product.in_stock && !product.is_custom_made && (
              <span className="badge">Made to Order</span>
            )}
            {product.is_placeholder_image && (
              <span className="placeholder-note">Sample Visual</span>
            )}
          </div>
          <button
            type="button"
            className={`product-card__save ${saved ? 'is-saved' : ''}`}
            aria-label={saved ? `Remove ${product.name} from saved items` : `Save ${product.name}`}
            onClick={() => toggleSaved(product)}
            title={saved ? 'Saved to shortlist' : 'Save item'}
          >
            <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="product-card__body">
        <span className="product-card__kicker">
          {product.category}
          {product.subcategory ? ` · ${product.subcategory}` : ''}
          {product.furniture_type ? ` · ${product.furniture_type}` : ''}
        </span>
        <h3 className="product-card__title">
          <Link to={detailHref}>{product.name}</Link>
        </h3>
        {product.material && <p className="product-card__meta">{product.material}</p>}
        <div className="product-card__foot">
          <div>
            <span className="product-card__price">{formatPricing(product)}</span>
            {hasOriginalMrp && (
              <span
                style={{
                  textDecoration: 'line-through',
                  fontSize: '0.8rem',
                  color: 'var(--muted)',
                  marginLeft: 6,
                }}
              >
                {formatINR(product.original_price_inr)}
              </span>
            )}
          </div>
          <Link to={detailHref} className="btn btn--ghost btn--sm">
            View Details →
          </Link>
        </div>
      </div>
    </article>
  );
}
