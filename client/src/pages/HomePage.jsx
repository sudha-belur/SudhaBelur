import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell.jsx';
import { ProductCard } from '../components/products/ProductCard.jsx';
import { publicApi } from '../services/api.js';

const CATEGORY_IMAGES = {
  blouse: '/images/cat-blouse.jpg',
  kurti: '/images/cat-kurti.jpg',
  lehenga: '/images/cat-lehenga.jpg',
  gown: '/images/cat-gown.jpg',
  saree: '/images/cat-saree.jpg',
  salwar_suit: '/images/cat-salwar-suit.jpg',
  women_wear: '/images/cat-women-wear.jpg',
};

export function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const [catRes, prodRes] = await Promise.all([
          publicApi.getCategories(),
          publicApi.getProducts({ limit: 6 }),
        ]);
        if (cancelled) return;
        setCategories(catRes.categories || []);
        setFeatured(prodRes.items || []);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load atelier catalogue.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PageShell title="Home" fullBleedHero>
      {/* Full-bleed Hero */}
      <section className="relative h-[82vh] min-h-[520px] max-h-[860px] overflow-hidden bg-muted">
        <img
          src="/images/hero-atelier.jpg"
          alt="Tailoring workbench with natural silk and cotton fabrics at SudhaBelur"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/45 to-foreground/20" />
        <div className="absolute inset-0 flex items-end">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-16 md:pb-24">
            <div className="max-w-3xl space-y-6">
              <p className="text-xs md:text-sm uppercase tracking-[0.2em] text-background/85">
                Belur, Hassan · Tailoring, Boutique &amp; Embroidery
              </p>
              <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl font-light text-background text-balance leading-[1.03]">
                Quiet craftsmanship, tailored to you.
              </h1>
              <p className="text-base md:text-lg text-background/90 max-w-xl leading-relaxed">
                SudhaBelur brings together custom garment tailoring, hand embroidery, and
                thoughtfully curated women’s attire. Browse our catalogue and submit an
                appointment request for personal consultation.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  to="/shop"
                  className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-4 text-sm md:text-base uppercase tracking-wider transition-all"
                >
                  <span>Explore Shop</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/appointments/request"
                  className="inline-flex items-center justify-center border border-background text-background hover:bg-background hover:text-foreground bg-transparent px-8 py-4 text-sm md:text-base uppercase tracking-wider transition-all"
                >
                  Request Appointment
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-serif text-4xl md:text-5xl font-light text-foreground mb-4">
            Catalogue Categories
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Explore seven dedicated tailoring and boutique categories crafted to individual fit
            and finishing preferences.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.value}
              to={`/shop?category=${cat.value}`}
              className="group relative aspect-[3/4] overflow-hidden bg-muted block"
            >
              <img
                src={CATEGORY_IMAGES[cat.value] || '/images/cat-women-wear.jpg'}
                alt={`${cat.label} collection at SudhaBelur`}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/15 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-background">
                <h3 className="font-serif text-2xl md:text-3xl font-light mb-1.5">
                  {cat.label}
                </h3>
                <p className="text-sm text-background/90 line-clamp-2">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Published Pieces */}
      <section className="pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-border pb-6">
          <div>
            <h2 className="font-serif text-4xl md:text-5xl font-light text-foreground mb-2">
              Selected Pieces
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Current creations published in the SudhaBelur catalogue.
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm uppercase tracking-wider text-foreground hover:text-accent transition-colors inline-flex items-center gap-2 shrink-0"
          >
            <span>View Full Shop</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {loading && (
          <p className="text-sm text-muted-foreground py-12 text-center">
            Loading SudhaBelur catalogue…
          </p>
        )}

        {error && (
          <div className="p-6 bg-muted/30 border border-border text-sm text-destructive">
            {error}
          </div>
        )}

        {!loading && !error && featured.length === 0 && (
          <div className="p-10 bg-muted/30 border border-border text-center text-muted-foreground">
            No published items are currently listed. Please check back soon or request a general
            tailoring appointment.
          </div>
        )}

        {!loading && !error && featured.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Appointment & Status Overview */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30 border-y border-border">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-accent font-medium">
              Personal Consultation
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-light text-foreground text-balance">
              Request an appointment without creating an account.
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Submit your contact details and tailoring interest online. Our atelier reviews every
              request manually and contacts you directly to confirm next steps—no dates or slots
              are promised automatically.
            </p>
          </div>
          <div className="p-8 bg-card border border-border space-y-5">
            <h3 className="font-serif text-2xl font-light text-foreground">
              Already submitted a request?
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Use the private tracking credential issued after your submission to check whether
              your request is Pending, Approved, or Rejected.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/appointments/request"
                className="inline-flex items-center justify-center bg-primary text-primary-foreground hover:bg-primary/90 px-6 py-3.5 text-xs uppercase tracking-wider transition-colors"
              >
                New Appointment Request
              </Link>
              <Link
                to="/appointments/status"
                className="inline-flex items-center justify-center border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent px-6 py-3.5 text-xs uppercase tracking-wider transition-colors"
              >
                Check Status
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
