import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { CATEGORIES, type Product } from '../types';

const emptyForm = {
  sku: '',
  name: '',
  quantity: 0,
  category: 'electronics',
  lowStockThreshold: 5,
  weightKg: 1,
  lengthCm: 20,
  widthCm: 15,
  heightCm: 10,
};

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function load(search = q) {
    setLoading(true);
    setError(null);
    try {
      const data = await api<{ products: Product[] }>(
        `/api/products${search ? `?q=${encodeURIComponent(search)}` : ''}`,
      );
      setProducts(data.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      sku: product.sku,
      name: product.name,
      quantity: product.quantity,
      category: product.category,
      lowStockThreshold: product.lowStockThreshold,
      weightKg: product.weightKg,
      lengthCm: product.lengthCm,
      widthCm: product.widthCm,
      heightCm: product.heightCm,
    });
    setFormError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await api(`/api/products/${editingId}`, { method: 'PUT', json: form });
      } else {
        await api('/api/products', { method: 'POST', json: form });
      }
      resetForm();
      await load();
    } catch (err) {
      if (err instanceof ApiError) {
        const details = Array.isArray(err.details)
          ? err.details.map((d: { msg?: string }) => d.msg).filter(Boolean).join('. ')
          : null;
        setFormError(details || err.message);
      } else {
        setFormError('Save failed');
      }
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm('Delete this product?')) return;
    try {
      await api(`/api/products/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Products</h2>
        <p className="mt-1 text-sm text-ink/60">
          CRUD with client + server validation. Low-stock rows are highlighted.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="grid gap-3 rounded-2xl border border-leaf/10 bg-white/80 p-5 shadow-sm md:grid-cols-3"
      >
        <h3 className="md:col-span-3 text-lg font-semibold">
          {editingId ? 'Edit product' : 'Add product'}
        </h3>
        {(
          [
            ['sku', 'SKU', 'text'],
            ['name', 'Name', 'text'],
            ['quantity', 'Quantity', 'number'],
            ['lowStockThreshold', 'Low-stock threshold', 'number'],
            ['weightKg', 'Weight (kg)', 'number'],
            ['lengthCm', 'Length (cm)', 'number'],
            ['widthCm', 'Width (cm)', 'number'],
            ['heightCm', 'Height (cm)', 'number'],
          ] as const
        ).map(([key, label, type]) => (
          <label key={key} className="text-sm">
            <span className="mb-1 block font-medium text-ink/70">{label}</span>
            <input
              type={type}
              step={type === 'number' ? 'any' : undefined}
              min={type === 'number' ? 0 : undefined}
              required
              value={form[key]}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  [key]: type === 'number' ? Number(e.target.value) : e.target.value,
                }))
              }
              className="w-full rounded-md border border-ink/15 px-3 py-2"
            />
          </label>
        ))}
        <label className="text-sm">
          <span className="mb-1 block font-medium text-ink/70">Category</span>
          <select
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            className="w-full rounded-md border border-ink/15 px-3 py-2"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        {formError && (
          <p className="md:col-span-3 rounded-md border border-danger/20 bg-danger/5 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <div className="md:col-span-3 flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-leaf px-4 py-2 text-sm font-semibold text-white hover:bg-leaf-dark disabled:opacity-60"
          >
            {saving ? 'Saving…' : editingId ? 'Update' : 'Create'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-ink/15 px-4 py-2 text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search SKU or name"
          className="min-w-[220px] flex-1 rounded-md border border-ink/15 bg-white px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => void load(q)}
          className="rounded-md border border-ink/15 bg-white px-3 py-2 text-sm font-medium"
        >
          Search
        </button>
      </div>

      {loading && <p className="text-ink/60">Loading products…</p>}
      {error && <p className="text-danger">{error}</p>}

      {!loading && (
        <div className="overflow-x-auto rounded-2xl border border-leaf/10 bg-white/80 shadow-sm">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-ink/10 bg-panel text-ink/55">
              <tr>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Qty</th>
                <th className="px-4 py-3 font-medium">Threshold</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Dims / wt</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr
                  key={p.id}
                  className={`border-b border-ink/5 ${p.isLowStock ? 'bg-amber/5' : ''}`}
                >
                  <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                  <td className="px-4 py-3">
                    {p.name}
                    {p.isLowStock && (
                      <span className="ml-2 rounded bg-amber/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-amber uppercase">
                        Low
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold">{p.quantity}</td>
                  <td className="px-4 py-3">{p.lowStockThreshold}</td>
                  <td className="px-4 py-3 capitalize">{p.category}</td>
                  <td className="px-4 py-3 text-xs text-ink/60">
                    {p.lengthCm}×{p.widthCm}×{p.heightCm} cm · {p.weightKg} kg
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="text-sm font-medium text-leaf hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(p.id)}
                        className="text-sm font-medium text-danger hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-ink/50">
                    No products yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
