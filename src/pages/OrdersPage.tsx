import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import type { Order, Product, ShippingQuote, Warehouse } from '../types';

type DraftLine = { sku: string; quantity: number };

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [pincode, setPincode] = useState('560001');
  const [warehouseId, setWarehouseId] = useState('');
  const [includeQuote, setIncludeQuote] = useState(true);
  const [lines, setLines] = useState<DraftLine[]>([{ sku: '', quantity: 1 }]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuote, setLastQuote] = useState<ShippingQuote | null>(null);
  const [selected, setSelected] = useState<Order | null>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [o, p, w] = await Promise.all([
        api<{ orders: Order[] }>('/api/orders'),
        api<{ products: Product[] }>('/api/products'),
        api<{ warehouses: Warehouse[] }>('/api/shipping/warehouses'),
      ]);
      setOrders(o.orders);
      setProducts(p.products);
      setWarehouses(w.warehouses);
      if (!warehouseId && w.warehouses[0]) {
        setWarehouseId(w.warehouses[0]._id);
      }
      if (!lines[0]?.sku && p.products[0]) {
        setLines([{ sku: p.products[0].sku, quantity: 1 }]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setLastQuote(null);
    try {
      const data = await api<{ order: Order; shipping: ShippingQuote | null }>('/api/orders', {
        method: 'POST',
        json: {
          customerName,
          destinationPincode: pincode,
          lines: lines.filter((l) => l.sku && l.quantity > 0),
          warehouseId: includeQuote ? warehouseId : undefined,
          includeShippingQuote: includeQuote,
        },
      });
      setLastQuote(data.shipping);
      setCustomerName('');
      setLines([{ sku: products[0]?.sku ?? '', quantity: 1 }]);
      await refresh();
      setSelected(data.order);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Order failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Order fulfillment</h2>
        <p className="mt-1 text-sm text-ink/60">
          Multi-SKU orders with atomic stock deduction and partial / backorder handling.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-leaf/10 bg-white/80 p-5 shadow-sm"
      >
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-sm md:col-span-1">
            <span className="mb-1 block font-medium">Customer</span>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-md border border-ink/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Destination pincode</span>
            <input
              required
              pattern="\d{6}"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="w-full rounded-md border border-ink/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Ship-from warehouse</span>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full rounded-md border border-ink/15 px-3 py-2"
            >
              {warehouses.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Line items</p>
          {lines.map((line, idx) => (
            <div key={idx} className="flex flex-wrap gap-2">
              <select
                value={line.sku}
                onChange={(e) =>
                  setLines((prev) =>
                    prev.map((l, i) => (i === idx ? { ...l, sku: e.target.value } : l)),
                  )
                }
                className="min-w-[200px] flex-1 rounded-md border border-ink/15 px-3 py-2 text-sm"
              >
                <option value="">Select SKU</option>
                {products.map((p) => (
                  <option key={p.id} value={p.sku}>
                    {p.sku} — {p.name} (stock {p.quantity})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={line.quantity}
                onChange={(e) =>
                  setLines((prev) =>
                    prev.map((l, i) =>
                      i === idx ? { ...l, quantity: Number(e.target.value) } : l,
                    ),
                  )
                }
                className="w-28 rounded-md border border-ink/15 px-3 py-2 text-sm"
              />
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-sm text-danger"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setLines((prev) => [...prev, { sku: '', quantity: 1 }])}
            className="text-sm font-medium text-leaf"
          >
            + Add line
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeQuote}
            onChange={(e) => setIncludeQuote(e.target.checked)}
          />
          Compute shipping quote after fulfillment (Tier 3)
        </label>

        {error && (
          <p className="rounded-md border border-danger/20 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-leaf px-4 py-2.5 text-sm font-semibold text-white hover:bg-leaf-dark disabled:opacity-60"
        >
          {submitting ? 'Placing order…' : 'Place order'}
        </button>
      </form>

      {lastQuote && (
        <div className="rounded-2xl border border-leaf/20 bg-mist/60 p-5">
          <h3 className="font-semibold">Latest shipping quote — ₹{lastQuote.totalCost}</h3>
          <p className="mt-2 text-sm text-ink/70">{lastQuote.justification}</p>
        </div>
      )}

      {loading ? (
        <p className="text-ink/60">Loading orders…</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Order history</h3>
            {orders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelected(order)}
                className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                  selected?.id === order.id
                    ? 'border-leaf bg-white shadow-sm'
                    : 'border-leaf/10 bg-white/70 hover:border-leaf/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs">{order.orderNumber}</span>
                  <StatusBadge status={order.status} />
                </div>
                <p className="mt-1 text-sm font-medium">{order.customerName}</p>
                <p className="text-xs text-ink/55">
                  {order.destinationPincode} · {new Date(order.createdAt).toLocaleString()}
                </p>
              </button>
            ))}
            {orders.length === 0 && (
              <p className="text-sm text-ink/50">No orders yet.</p>
            )}
          </div>

          <div className="rounded-2xl border border-leaf/10 bg-white/80 p-5 shadow-sm">
            {selected ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold">{selected.orderNumber}</h3>
                  <p className="text-sm text-ink/60">
                    {selected.customerName} · pin {selected.destinationPincode}
                  </p>
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="text-ink/50">
                    <tr>
                      <th className="py-1 font-medium">SKU</th>
                      <th className="py-1 font-medium">Req</th>
                      <th className="py-1 font-medium">Filled</th>
                      <th className="py-1 font-medium">Back</th>
                      <th className="py-1 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.lines.map((line) => (
                      <tr key={line.sku} className="border-t border-ink/5">
                        <td className="py-2 font-mono text-xs">{line.sku}</td>
                        <td className="py-2">{line.requestedQty}</td>
                        <td className="py-2">{line.fulfilledQty}</td>
                        <td className="py-2">{line.backorderedQty}</td>
                        <td className="py-2">
                          <StatusBadge status={line.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div>
                  <h4 className="text-sm font-semibold">Audit log</h4>
                  <ul className="mt-2 space-y-2">
                    {selected.auditLog.map((entry, i) => (
                      <li
                        key={`${entry.at}-${i}`}
                        className="rounded-md bg-panel px-3 py-2 text-xs text-ink/70"
                      >
                        <span className="font-semibold text-ink">{entry.action}</span>
                        <span className="mx-2 text-ink/40">·</span>
                        {new Date(entry.at).toLocaleString()}
                        <p className="mt-1">{entry.detail}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink/50">Select an order to view lines and audit history.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    fulfilled: 'bg-leaf/15 text-leaf-dark',
    partial: 'bg-amber/15 text-amber',
    backordered: 'bg-danger/10 text-danger',
    cancelled: 'bg-ink/10 text-ink/60',
  };
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
        colors[status] ?? 'bg-ink/10'
      }`}
    >
      {status}
    </span>
  );
}
