import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell.jsx';
import { ProductCard } from '../components/products/ProductCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { publicApi } from '../services/api.js';
import { cn } from '../lib/utils.js';

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || '';
  const activeAvailability = searchParams.get('availability') || '';
  const activeSearch = searchParams.get('search') || '';
  const activePage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchDraft, setSearchDraft] = useState(null);
  const searchInput = searchDraft ?? activeSearch;
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    publicApi
      .getCategories()
      .then((res) => {
        if (!cancelled) setCategories(res.categories || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadProducts() {
      try {
        setLoading(true);
        setError('');
        const res = await publicApi.getProducts({
          category: activeCategory || undefined,
          availability: activeAvailability || undefined,
          search: activeSearch || undefined,
          page: activePage,
          limit: 9,
        });
        if (cancelled) return;
        setProducts(res.items || []);
        setPagination(res.pagination || { total: 0, page: 1, total_pages: 1 });
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load products.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeAvailability, activeSearch, activePage]);

  const updateFilter = (updates) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (!v) next.delete(k);
      else next.set(k, String(v));
    }
    if (!Object.hasOwn(updates, 'page')) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const term = searchInput.trim();
    setSearchDraft(null);
    updateFilter({ search: term });
  };

  const selectedCategoryObj = categories.find((c) => c.value === activeCategory);

  return (
    <PageShell title="Shop">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12 text-center">
          <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground mb-4">
            {selectedCategoryObj ? selectedCategoryObj.label : 'Shop Collection'}
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {selectedCategoryObj
              ? selectedCategoryObj.description
              : 'Browse curated tailoring and boutique garments across our seven fixed categories. Select any available piece to request an appointment.'}
          </p>
        </div>

        {/* Category & Search Controls */}
        <search className="mb-12 space-y-6 border-y border-border py-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => updateFilter({ category: '' })}
              aria-pressed={!activeCategory}
              className={cn(
                'px-4 py-2 text-xs uppercase tracking-wider border transition-colors cursor-pointer',
                !activeCategory
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-transparent text-foreground border-border hover:border-accent hover:text-accent'
              )}
            >
              All Categories
            </button>
            {categories.map((cat) => {
              const selected = activeCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => updateFilter({ category: cat.value })}
                  aria-pressed={selected}
                  className={cn(
                    'px-4 py-2 text-xs uppercase tracking-wider border transition-colors cursor-pointer',
                    selected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-transparent text-foreground border-border hover:border-accent hover:text-accent'
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
              <label htmlFor="shop-search" className="visually-hidden">
                Search garments
              </label>
              <input
                id="shop-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search by name or fabric…"
                autocorrect="off"
                autocapitalize="none"
                spellCheck={false}
                className="flex-1 h-11 px-3.5 bg-card border border-input text-sm text-foreground"
              />
              <Button type="submit" variant="outline" className="h-11">
                Search
              </Button>
            </form>

            <div className="flex items-center gap-3">
              <label
                htmlFor="availability-filter"
                className="text-xs uppercase tracking-wider text-muted-foreground"
              >
                Availability
              </label>
              <select
                id="availability-filter"
                value={activeAvailability}
                onChange={(e) => updateFilter({ availability: e.target.value })}
                className="h-11 px-3 bg-card border border-input text-sm text-foreground"
              >
                <option value="">All items</option>
                <option value="available">Available only</option>
                <option value="unavailable">Unavailable only</option>
              </select>
            </div>
          </div>
        </search>

        {/* Results */}
        {loading && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Loading collection…
          </p>
        )}

        {error && (
          <div className="p-6 bg-muted/30 border border-border text-sm text-destructive mb-8">
            {error}
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="py-16 px-6 bg-muted/30 border border-border text-center space-y-4">
            <p className="font-serif text-2xl font-light text-foreground">
              No matching garments found.
            </p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Try clearing your filters or submit a general tailoring appointment request to discuss
              a custom garment with SudhaBelur.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setSearchDraft(null);
                  setSearchParams({});
                }}
              >
                Clear Filters
              </Button>
              <Link
                to="/appointments/request"
                className="inline-flex items-center justify-center bg-primary text-primary-foreground px-5 py-2.5 text-xs uppercase tracking-wider hover:bg-primary/90 transition-colors"
              >
                General Tailoring Request
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {pagination.total_pages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-16 pt-8 border-t border-border flex items-center justify-between text-sm"
              >
                <Button
                  variant="outline"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter({ page: pagination.page - 1 })}
                >
                  Previous
                </Button>
                <span className="text-muted-foreground">
                  Page {pagination.page} of {pagination.total_pages}
                </span>
                <Button
                  variant="outline"
                  disabled={pagination.page >= pagination.total_pages}
                  onClick={() => updateFilter({ page: pagination.page + 1 })}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}
