import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUp, ArrowDown, Trash2, Upload } from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { ModalDialog } from '../../components/ui/ModalDialog.jsx';
import { adminApi, publicApi } from '../../services/api.js';
import { cn } from '../../lib/utils.js';

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: '',
    category: 'blouse',
    description: '',
    price: '',
    availability: 'available',
    is_published: true,
    sort_order: 0,
  });
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [removeImageTarget, setRemoveImageTarget] = useState(null);
  const [removingImage, setRemovingImage] = useState(false);

  useEffect(() => {
    document.title = isEditing ? 'Edit Product | SudhaBelur Admin' : 'Add Product | SudhaBelur Admin';
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const catRes = await publicApi.getCategories();
        if (cancelled) return;
        setCategories(catRes.categories || []);

        if (isEditing) {
          const prodRes = await adminApi.getProduct(id);
          if (cancelled) return;
          const p = prodRes.product;
          setForm({
            name: p.name || '',
            category: p.category || 'blouse',
            description: p.description || '',
            price: p.price === null || p.price === undefined ? '' : String(p.price),
            availability: p.availability || 'available',
            is_published: Boolean(p.is_published),
            sort_order: Number(p.sort_order || 0),
          });
          setImages(p.images || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load product.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isEditing]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setNotice('');

    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim() || null,
      price: form.price.trim() === '' ? null : Number(form.price.trim()),
      availability: form.availability,
      is_published: Boolean(form.is_published),
      sort_order: Number(form.sort_order) || 0,
    };

    try {
      setSaving(true);
      if (isEditing) {
        const res = await adminApi.updateProduct(id, payload);
        setImages(res.product.images || []);
        setNotice('Product changes saved.');
      } else {
        const res = await adminApi.createProduct(payload);
        navigate(`/admin/products/${res.product.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || !isEditing) return;

    setError('');
    setNotice('');

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        setError(`"${file.name}" is not a supported JPEG, PNG, or WebP image.`);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`"${file.name}" exceeds the 8 MB upload size limit.`);
        return;
      }
    }

    try {
      setUploading(true);
      for (const file of files) {
        const sig = await adminApi.getUploadSignature({
          product_id: id,
          mime_type: file.type,
          file_size: file.size,
        });

        let uploadedMeta;
        if (sig.mode === 'cloudinary') {
          const fd = new FormData();
          fd.append('file', file);
          fd.append('api_key', sig.api_key);
          fd.append('timestamp', String(sig.timestamp));
          fd.append('signature', sig.signature);
          fd.append('folder', sig.folder);
          fd.append('public_id', sig.public_id);

          const cloudRes = await fetch(sig.upload_url, { method: 'POST', body: fd });
          const cloudJson = await cloudRes.json();
          if (!cloudRes.ok) {
            throw new Error(cloudJson?.error?.message || 'Cloudinary upload failed.');
          }
          uploadedMeta = {
            cloudinary_public_id: cloudJson.public_id,
            image_url: cloudJson.secure_url,
          };
        } else {
          uploadedMeta = await adminApi.uploadLocalImage(id, file);
        }

        const saved = await adminApi.addProductImage(id, {
          cloudinary_public_id: uploadedMeta.cloudinary_public_id,
          image_url: uploadedMeta.image_url,
          alt_text: form.name.trim(),
        });
        setImages((prev) => [...prev, saved.image]);
      }
      setNotice('Image upload complete.');
    } catch (err) {
      setError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const moveImage = async (index, delta) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setImages(next);

    try {
      const res = await adminApi.reorderProductImages(
        id,
        next.map((img) => img.id)
      );
      setImages(res.images);
    } catch (err) {
      setError(err.message || 'Could not save new image order.');
    }
  };

  const confirmRemoveImage = async () => {
    if (!removeImageTarget || removingImage) return;
    try {
      setRemovingImage(true);
      await adminApi.deleteProductImage(id, removeImageTarget.id);
      setImages((prev) => prev.filter((img) => img.id !== removeImageTarget.id));
      setRemoveImageTarget(null);
      setNotice('Image removed.');
    } catch (err) {
      setError(err.message || 'Could not remove image.');
      setRemoveImageTarget(null);
    } finally {
      setRemovingImage(false);
    }
  };

  if (loading) {
    return <p className="py-10 text-sm text-muted-foreground">Loading product editor…</p>;
  }

  return (
    <div className="space-y-10 max-w-4xl">
      <div className="space-y-3 border-b border-border pb-6">
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Products</span>
        </Link>
        <h1 className="font-serif text-4xl font-light text-foreground">
          {isEditing ? 'Edit Product' : 'Add New Product'}
        </h1>
      </div>

      {error && (
        <div role="alert" className="p-4 border border-destructive bg-destructive/5 text-sm text-destructive">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="p-4 border border-border bg-muted/40 text-sm text-foreground">
          {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 md:p-8 bg-card border border-border space-y-6">
        <div className="space-y-1.5">
          <label htmlFor="prod-name" className="block text-sm font-medium text-foreground">
            Product Name <span className="text-destructive" aria-hidden="true">*</span>
          </label>
          <input
            id="prod-name"
            name="name"
            type="text"
            required
            maxLength={160}
            value={form.name}
            onChange={handleChange}
            className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <label htmlFor="prod-category" className="block text-sm font-medium text-foreground">
              Category <span className="text-destructive" aria-hidden="true">*</span>
            </label>
            <select
              id="prod-category"
              name="category"
              required
              value={form.category}
              onChange={handleChange}
              className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
            >
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prod-availability" className="block text-sm font-medium text-foreground">
              Availability <span className="text-destructive" aria-hidden="true">*</span>
            </label>
            <select
              id="prod-availability"
              name="availability"
              required
              value={form.availability}
              onChange={handleChange}
              className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
            >
              <option value="available">Available</option>
              <option value="unavailable">Unavailable (marked red, not bookable)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <label htmlFor="prod-price" className="block text-sm font-medium text-foreground">
              Price in INR <span className="text-xs text-muted-foreground">(Optional)</span>
            </label>
            <p id="hint-prod-price" className="text-xs text-muted-foreground">
              Leave blank to hide price completely on the public website.
            </p>
            <input
              id="prod-price"
              name="price"
              type="text"
              inputMode="decimal"
              value={form.price}
              onChange={handleChange}
              aria-describedby="hint-prod-price"
              placeholder="e.g. 3800"
              className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prod-sort" className="block text-sm font-medium text-foreground">
              Display Order
            </label>
            <p id="hint-prod-sort" className="text-xs text-muted-foreground">
              Lower numbers appear earlier in catalogue listings.
            </p>
            <input
              id="prod-sort"
              name="sort_order"
              type="number"
              min={0}
              max={99999}
              value={form.sort_order}
              onChange={handleChange}
              aria-describedby="hint-prod-sort"
              className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-desc" className="block text-sm font-medium text-foreground">
            Description <span className="text-xs text-muted-foreground">(Optional)</span>
          </label>
          <textarea
            id="prod-desc"
            name="description"
            rows={4}
            maxLength={2500}
            value={form.description}
            onChange={handleChange}
            className="w-full p-3.5 bg-background border border-input text-base text-foreground"
          />
        </div>

        <div className="flex items-center gap-3 pt-1">
          <input
            id="prod-published"
            name="is_published"
            type="checkbox"
            checked={form.is_published}
            onChange={handleChange}
            className="size-4 accent-[var(--accent)]"
          />
          <label htmlFor="prod-published" className="text-sm text-foreground">
            Published on public website
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Product & Add Images'}
          </Button>
          {!isEditing && (
            <p className="text-xs text-muted-foreground">
              You can upload multiple product photographs immediately after creating the product.
            </p>
          )}
        </div>
      </form>

      {/* Multi-Image Management (available once product exists) */}
      {isEditing && (
        <section className="p-6 md:p-8 bg-card border border-border space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 className="font-serif text-2xl font-light text-foreground">
                Product Photographs ({images.length})
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                JPEG, PNG, or WebP up to 8 MB each. The first image is used as the shop card cover.
              </p>
            </div>
            <label
              className={cn(
                'inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2.5 text-xs uppercase tracking-wider cursor-pointer transition-colors',
                uploading && 'opacity-50 pointer-events-none'
              )}
            >
              <Upload className="size-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading…' : 'Upload Images'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={handleUploadFiles}
                className="visually-hidden"
              />
            </label>
          </div>

          {images.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              No photographs uploaded yet for this garment.
            </p>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {images.map((img, idx) => (
                <li key={img.id} className="border border-border bg-muted/20 flex flex-col">
                  <div className="relative aspect-[3/4] bg-muted overflow-hidden">
                    <img
                      src={img.image_url}
                      alt={img.alt_text || `${form.name} photograph ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-2 left-2 bg-background/90 border border-border px-2 py-0.5 text-[11px] uppercase tracking-wider">
                        Cover
                      </span>
                    )}
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2 border-t border-border">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        aria-label={`Move image ${idx + 1} earlier`}
                        className="p-1.5 border border-border hover:bg-muted disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        aria-label={`Move image ${idx + 1} later`}
                        className="p-1.5 border border-border hover:bg-muted disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRemoveImageTarget(img)}
                      aria-label={`Remove image ${idx + 1}`}
                      className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-destructive hover:underline cursor-pointer"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ModalDialog
        open={Boolean(removeImageTarget)}
        onClose={() => !removingImage && setRemoveImageTarget(null)}
        title="Remove Image"
      >
        <div className="space-y-4 text-sm text-muted-foreground">
          <p>Remove this photograph from the product gallery and delete its stored asset?</p>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              autoFocus
              disabled={removingImage}
              onClick={() => setRemoveImageTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={removingImage}
              onClick={confirmRemoveImage}
            >
              {removingImage ? 'Removing…' : 'Remove Image'}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
