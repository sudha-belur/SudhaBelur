import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarCheck2, AlertCircle } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell.jsx';
import { publicApi } from '../services/api.js';
import { cn, formatInrPrice } from '../lib/utils.js';

export function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await publicApi.getProductBySlug(slug);
        if (cancelled) return;
        setProduct(res.product);
        setActiveIndex(0);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Product not found.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <PageShell title="Garment Details">
        <div className="max-w-7xl mx-auto py-16 text-center text-sm text-muted-foreground">
          Loading garment details…
        </div>
      </PageShell>
    );
  }

  if (error || !product) {
    return (
      <PageShell title="Garment Not Found">
        <div className="max-w-2xl mx-auto py-16 text-center space-y-6">
          <h1 className="font-serif text-4xl font-light text-foreground">
            Garment not available
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            {error || 'This item is not currently published in our catalogue.'}
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3.5 text-xs uppercase tracking-wider"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Shop</span>
          </Link>
        </div>
      </PageShell>
    );
  }

  const images = product.images || [];
  const currentImage = images[activeIndex] || null;
  const formattedPrice = formatInrPrice(product.price);
  const isUnavailable = product.availability === 'unavailable';

  return (
    <PageShell title={product.name}>
      <div className="max-w-7xl mx-auto">
        <nav aria-label="Breadcrumb" className="mb-8 text-xs uppercase tracking-wider text-muted-foreground flex flex-wrap items-center gap-2">
          <Link to="/shop" className="hover:text-foreground transition-colors">
            Shop
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to={`/shop?category=${product.category}`}
            className="hover:text-foreground transition-colors"
          >
            {product.category_label}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[3/4] w-full overflow-hidden bg-muted border border-border">
              {currentImage ? (
                <img
                  src={currentImage.image_url}
                  alt={currentImage.alt_text || product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-sm uppercase tracking-wider text-muted-foreground">
                  {product.category_label}
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View image ${idx + 1} of ${images.length}`}
                    aria-pressed={idx === activeIndex}
                    className={cn(
                      'aspect-[3/4] overflow-hidden bg-muted border transition-colors cursor-pointer',
                      idx === activeIndex ? 'border-accent border-2' : 'border-border hover:border-foreground/50'
                    )}
                  >
                    <img
                      src={img.image_url}
                      alt={img.alt_text || `${product.name} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Information */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="space-y-3 border-b border-border pb-6">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                {product.category_label}
              </p>
              <h1 className="font-serif text-3xl md:text-4xl font-light text-foreground text-balance">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                {formattedPrice && (
                  <p className="text-2xl text-foreground font-light">{formattedPrice}</p>
                )}
                <span
                  className={cn(
                    'inline-block px-3 py-1 text-xs uppercase tracking-wider border',
                    isUnavailable
                      ? 'bg-destructive/10 text-destructive border-destructive font-medium'
                      : 'bg-muted/50 text-foreground border-border'
                  )}
                >
                  {isUnavailable ? 'Unavailable' : 'Available'}
                </span>
              </div>
            </div>

            {product.description && (
              <div className="space-y-2">
                <h2 className="text-xs uppercase tracking-wider text-muted-foreground">
                  Details
                </h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            )}

            <div className="p-5 bg-muted/30 border border-border space-y-2 text-sm text-muted-foreground leading-relaxed">
              <p className="font-medium text-foreground">Bespoke Tailoring Note</p>
              <p>
                Every garment at SudhaBelur is discussed and fitted personally. Submitting an
                appointment request notifies the atelier for manual review; no slot or date is
                scheduled online.
              </p>
            </div>

            {isUnavailable ? (
              <div
                role="status"
                className="p-5 border border-destructive/50 bg-destructive/5 space-y-3"
              >
                <div className="flex items-start gap-2.5 text-destructive">
                  <AlertCircle className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Currently Unavailable</p>
                    <p className="text-xs text-destructive/90 leading-relaxed">
                      This specific item is marked unavailable and cannot be booked through a
                      product appointment request.
                    </p>
                  </div>
                </div>
                <Link
                  to="/appointments/request"
                  className="inline-block text-xs uppercase tracking-wider text-foreground underline underline-offset-4 hover:text-accent"
                >
                  Request a general tailoring consultation instead
                </Link>
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <Link
                  to={`/appointments/request?product=${encodeURIComponent(product.slug)}`}
                  className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-5 text-sm md:text-base uppercase tracking-wider transition-all"
                >
                  <CalendarCheck2 className="size-4" aria-hidden="true" />
                  <span>Request Tailoring Appointment</span>
                </Link>
                <p className="text-xs text-muted-foreground text-center">
                  No customer account required. You will receive a private tracking credential
                  after submission.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
