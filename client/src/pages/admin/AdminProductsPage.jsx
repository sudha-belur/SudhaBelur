import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Edit } from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { ModalDialog } from '../../components/ui/ModalDialog.jsx';
import { adminApi, publicApi } from '../../services/api.js';
import { cn, formatInrPrice } from '../../lib/utils.js';

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCatalog = async (cat) => {
    const [prodRes, catRes] = await Promise.all([
      adminApi.listProducts({ category: cat || undefined, limit: 100 }),
      publicApi.getCategories(),
    ]);
    return {
      items: prodRes.items || [],
      categories: catRes.categories || [],
    };
  };

  const loadData = async (cat = categoryFilter) => {
    try {
      setLoading(true);
      setError('');
      const data = await fetchCatalog(cat);
      setProducts(data.items);
      setCategories(data.categories);
    } catch (err) {
      setError(err.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Products | SudhaBelur Admin';
    let cancelled = false;
    fetchCatalog('')
      .then((data) => {
        if (cancelled) return;
        setProducts(data.items);
        setCategories(data.categories);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Unable to load products.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCategoryChange = (e) => {
    const val = e.target.value;
    setCategoryFilter(val);
    loadData(val);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      await adminApi.deleteProduct(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not remove product.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl font-light text-foreground">Product Catalogue</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage published garments, pricing, availability, and photography.
          </p>
        </div>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-5 py-3 text-xs uppercase tracking-wider transition-colors shrink-0"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add Product</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label htmlFor="admin-cat-filter" className="text-xs uppercase tracking-wider text-muted-foreground">
          Category Filter
        </label>
        <select
          id="admin-cat-filter"
          value={categoryFilter}
          onChange={handleCategoryChange}
          className="h-10 px-3 bg-card border border-input text-sm text-foreground"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="p-4 border border-destructive bg-destructive/5 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-sm text-muted-foreground">Loading catalogue…</p>
      ) : products.length === 0 ? (
        <div className="p-8 bg-card border border-border text-sm text-muted-foreground">
          No products found in this view.
        </div>
      ) : (
        <div className="overflow-x-auto bg-card border border-border">
          <table className="w-full text-left text-sm">
            <caption className="visually-hidden">Admin product catalogue list</caption>
            <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="py-3.5 px-4 font-medium">Garment</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Category</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Price</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Availability</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Visibility</th>
                <th scope="col" className="py-3.5 px-4 font-medium">Images</th>
                <th scope="col" className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map((product) => {
                const priceText = formatInrPrice(product.price);
                const cover = product.images?.[0];
                return (
                  <tr key={product.id} className="hover:bg-muted/20">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-12 bg-muted border border-border overflow-hidden shrink-0">
                          {cover && (
                            <img
                              src={cover.image_url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <span className="font-medium text-foreground">{product.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground">{product.category_label}</td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {priceText || <span className="text-xs italic">Not set</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          'inline-block px-2.5 py-0.5 text-xs uppercase tracking-wider border',
                          product.availability === 'unavailable'
                            ? 'bg-destructive/10 text-destructive border-destructive font-medium'
                            : 'bg-muted/50 text-foreground border-border'
                        )}
                      >
                        {product.availability}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs uppercase tracking-wider">
                      {product.is_published ? 'Published' : 'Unpublished'}
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {product.images?.length || 0}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-foreground hover:text-accent"
                        >
                          <Edit className="size-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={`Delete ${product.name}`}
                          className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-destructive hover:underline cursor-pointer"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Remove Product"
      >
        <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            Are you sure you want to permanently remove{' '}
            <strong className="font-medium text-foreground">{deleteTarget?.name}</strong>?
          </p>
          <p className="p-3.5 bg-muted/40 border border-border text-xs">
            This will remove all associated product images, delete any Pending or Rejected
            appointment requests linked to this product, and preserve Approved appointment records
            with their product link cleared.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              autoFocus
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={confirmDelete}
            >
              {deleting ? 'Removing…' : 'Confirm Removal'}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
