import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button.jsx';
import { adminApi, publicApi } from '../../services/api.js';

export function AdminSettingsPage() {
  const [form, setForm] = useState({
    business_name: 'SudhaBelur',
    contact_phone: '',
    contact_email: '',
    address: '',
    map_url: '',
    opening_hours_text: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    document.title = 'Business Settings | SudhaBelur Admin';
    let cancelled = false;
    publicApi
      .getSiteSettings()
      .then((res) => {
        if (cancelled || !res.settings) return;
        setForm({
          business_name: res.settings.business_name || 'SudhaBelur',
          contact_phone: res.settings.contact_phone || '',
          contact_email: res.settings.contact_email || '',
          address: res.settings.address || '',
          map_url: res.settings.map_url || '',
          opening_hours_text: res.settings.opening_hours_text || '',
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load settings.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setNotice('');
    try {
      setSaving(true);
      await adminApi.updateSiteSettings(form);
      setNotice('Business contact details updated.');
    } catch (err) {
      setError(err.message || 'Could not update business settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="py-10 text-sm text-muted-foreground">Loading settings…</p>;
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl font-light text-foreground">Business Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update the public contact details displayed on the Contact Us page.
        </p>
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

      <form onSubmit={handleSubmit} className="p-6 md:p-8 bg-card border border-border space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="set-name" className="block text-sm font-medium text-foreground">
            Business Name
          </label>
          <input
            id="set-name"
            name="business_name"
            type="text"
            required
            value={form.business_name}
            onChange={handleChange}
            className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="set-phone" className="block text-sm font-medium text-foreground">
              Public Contact Phone
            </label>
            <input
              id="set-phone"
              name="contact_phone"
              type="text"
              value={form.contact_phone}
              onChange={handleChange}
              className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-email" className="block text-sm font-medium text-foreground">
              Public Contact Email
            </label>
            <input
              id="set-email"
              name="contact_email"
              type="text"
              value={form.contact_email}
              onChange={handleChange}
              className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="set-address" className="block text-sm font-medium text-foreground">
            Atelier Address
          </label>
          <textarea
            id="set-address"
            name="address"
            rows={3}
            value={form.address}
            onChange={handleChange}
            className="w-full p-3.5 bg-background border border-input text-base text-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="set-map" className="block text-sm font-medium text-foreground">
            Google Maps URL (Optional)
          </label>
          <input
            id="set-map"
            name="map_url"
            type="url"
            value={form.map_url}
            onChange={handleChange}
            className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="set-hours" className="block text-sm font-medium text-foreground">
            Consultation &amp; Opening Hours Text
          </label>
          <input
            id="set-hours"
            name="opening_hours_text"
            type="text"
            value={form.opening_hours_text}
            onChange={handleChange}
            className="w-full min-h-12 px-3.5 bg-background border border-input text-base text-foreground"
          />
        </div>

        <Button type="submit" size="lg" disabled={saving}>
          {saving ? 'Saving…' : 'Save Business Settings'}
        </Button>
      </form>
    </div>
  );
}
