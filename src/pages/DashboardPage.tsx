import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { DashboardStats } from '../types';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api<DashboardStats>('/api/products/dashboard');
        if (!cancelled) setStats(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <p className="text-ink/60">Loading dashboard…</p>;
  if (error) return <p className="text-danger">{error}</p>;
  if (!stats) return null;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Inventory dashboard</h2>
        <p className="mt-1 text-sm text-ink/60">
          Items at or below their low-stock threshold are flagged here.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Products" value={stats.totalProducts} />
        <Stat label="Units on hand" value={stats.totalUnits} />
        <Stat label="Low stock" value={stats.lowStockCount} accent="amber" />
        <Stat label="Out of stock" value={stats.outOfStockCount} accent="danger" />
      </div>

      <section className="rounded-2xl border border-leaf/10 bg-white/80 p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Low-stock alerts</h3>
          <Link to="/products" className="text-sm font-medium text-leaf hover:underline">
            Manage products
          </Link>
        </div>
        {stats.lowStockItems.length === 0 ? (
          <p className="text-sm text-ink/55">All products are above their thresholds.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-ink/10 text-ink/55">
                <tr>
                  <th className="py-2 pr-3 font-medium">SKU</th>
                  <th className="py-2 pr-3 font-medium">Name</th>
                  <th className="py-2 pr-3 font-medium">Qty</th>
                  <th className="py-2 pr-3 font-medium">Threshold</th>
                  <th className="py-2 font-medium">Category</th>
                </tr>
              </thead>
              <tbody>
                {stats.lowStockItems.map((item) => (
                  <tr key={item.id} className="border-b border-ink/5">
                    <td className="py-2.5 pr-3 font-mono text-xs">{item.sku}</td>
                    <td className="py-2.5 pr-3">{item.name}</td>
                    <td className="py-2.5 pr-3 font-semibold text-amber">{item.quantity}</td>
                    <td className="py-2.5 pr-3">{item.lowStockThreshold}</td>
                    <td className="py-2.5 capitalize">{item.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: 'amber' | 'danger';
}) {
  const color =
    accent === 'amber' ? 'text-amber' : accent === 'danger' ? 'text-danger' : 'text-ink';
  return (
    <div className="rounded-2xl border border-leaf/10 bg-white/80 p-4 shadow-sm">
      <p className="text-xs font-medium tracking-wide text-ink/50 uppercase">{label}</p>
      <p className={`mt-2 text-3xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}
