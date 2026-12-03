import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatInrPrice, cn } from '../../lib/utils.js';

export function ProductCard({ product }) {
  const coverImage = product.images?.[0];
  const [imgFailed, setImgFailed] = useState(false);
  const formattedPrice = formatInrPrice(product.price);
  const isUnavailable = product.availability === 'unavailable';

  return (
    <article className="group flex flex-col">
      <Link
        to={`/shop/${product.slug}`}
        className="block relative aspect-[3/4] overflow-hidden bg-muted mb-4"
      >
        {coverImage && !imgFailed ? (
          <img
            src={coverImage.image_url}
            alt={coverImage.alt_text || product.name}
            onError={() => setImgFailed(true)}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs uppercase tracking-wider text-muted-foreground">
            {product.category_label || 'SudhaBelur'}
          </div>
        )}

        <div className="absolute top-3 left-3">
          <span
            className={cn(
              'inline-block px-2.5 py-1 text-[11px] uppercase tracking-wider border backdrop-blur-sm',
              isUnavailable
                ? 'bg-destructive/95 text-destructive-foreground border-destructive font-medium'
                : 'bg-background/85 text-foreground border-border'
            )}
          >
            {isUnavailable ? 'Unavailable' : 'Available'}
          </span>
        </div>
      </Link>

      <div className="space-y-1.5">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          {product.category_label}
        </p>
        <h2 className="text-base font-medium leading-snug">
          <Link
            to={`/shop/${product.slug}`}
            className="text-foreground group-hover:text-accent transition-colors"
          >
            {product.name}
          </Link>
        </h2>
        {formattedPrice && (
          <p className="text-sm text-muted-foreground">{formattedPrice}</p>
        )}
        {isUnavailable && (
          <p className="text-xs text-destructive font-medium">
            Currently unavailable for product booking
          </p>
        )}
      </div>
    </article>
  );
}
