import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import type { Product, ShippingQuote, Warehouse } from '../types';

type ZoneRateRow = {
  _id: string;
  ratePerKg: number;
  baseFee: number;
  fromZone: { code: string; name: string };
  toZone: { code: string; name: string };
};

type Vehicle = {
  _id: string;
  code: string;
  name: string;
  maxWeightKg: number;
  maxVolumeCm3: number;
  dispatchFee: number;
};

export function ShippingPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [rates, setRates] = useState<ZoneRateRow[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [pincode, setPincode] = useState('400001');
  const [sku, setSku] = useState('');
  const [qty, setQty] = useState(10);
  const [quote, setQuote] = useState<ShippingQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [quoting, setQuoting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [w, r, v, p] = await Promise.all([
          api<{ warehouses: Warehouse[] }>('/api/shipping/warehouses'),
          api<{ rates: ZoneRateRow[] }>('/api/shipping/rates'),
          api<{ vehicles: Vehicle[] }>('/api/shipping/vehicles'),
          api<{ products: Product[] }>('/api/products'),
        ]);
        if (cancelled) return;
        setWarehouses(w.warehouses);
        setRates(r.rates);
        setVehicles(v.vehicles);
        setProducts(p.products);
        setWarehouseId(w.warehouses[0]?._id ?? '');
        setSku(p.products[0]?.sku ?? '');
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

  async function onQuote(e: FormEvent) {
    e.preventDefault();
    setQuoting(true);
    setError(null);
    setQuote(null);
    try {
      const data = await api<{ quote: ShippingQuote }>('/api/shipping/quote', {
        method: 'POST',
        json: {
          warehouseId,
          destinationPincode: pincode,
          lines: [{ sku, quantity: qty }],
        },
      });
      setQuote(data.quote);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Quote failed');
    } finally {
      setQuoting(false);
    }
  }

  if (loading) return <p className="text-ink/60">Loading shipping data…</p>;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Rate & routing engine</h2>
        <p className="mt-1 text-sm text-ink/60">
          Zone matrix, volumetric vs actual weight, vehicle capacity splits, cheapest plan.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-leaf/10 bg-white/80 p-5 shadow-sm">
          <h3 className="font-semibold">Zone-rate matrix</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-ink/50">
                <tr>
                  <th className="py-1 font-medium">From</th>
                  <th className="py-1 font-medium">To</th>
                  <th className="py-1 font-medium">₹/kg</th>
                  <th className="py-1 font-medium">Base</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((rate) => (
                  <tr key={rate._id} className="border-t border-ink/5">
                    <td className="py-2">{rate.fromZone.code}</td>
                    <td className="py-2">{rate.toZone.code}</td>
                    <td className="py-2">{rate.ratePerKg}</td>
                    <td className="py-2">{rate.baseFee}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-leaf/10 bg-white/80 p-5 shadow-sm">
          <h3 className="font-semibold">Vehicle fleet</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {vehicles.map((v) => (
              <li key={v._id} className="rounded-md bg-panel px-3 py-2">
                <span className="font-semibold">{v.code}</span> — {v.name}
                <p className="text-xs text-ink/55">
                  Cap {v.maxWeightKg} kg / {v.maxVolumeCm3.toLocaleString()} cm³ · dispatch ₹
                  {v.dispatchFee}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <form
        onSubmit={onQuote}
        className="grid gap-3 rounded-2xl border border-leaf/10 bg-white/80 p-5 shadow-sm md:grid-cols-4"
      >
        <h3 className="md:col-span-4 text-lg font-semibold">Get a delivery quote</h3>
        <label className="text-sm">
          <span className="mb-1 block font-medium">Warehouse</span>
          <select
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            className="w-full rounded-md border border-ink/15 px-3 py-2"
          >
            {warehouses.map((w) => (
              <option key={w._id} value={w._id}>
                {w.code}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">Dest. pincode</span>
          <input
            required
            pattern="\d{6}"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            className="w-full rounded-md border border-ink/15 px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">SKU</span>
          <select
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="w-full rounded-md border border-ink/15 px-3 py-2"
          >
            {products.map((p) => (
              <option key={p.id} value={p.sku}>
                {p.sku}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">Quantity</span>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-full rounded-md border border-ink/15 px-3 py-2"
          />
        </label>
        {error && (
          <p className="md:col-span-4 rounded-md border border-danger/20 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="md:col-span-4">
          <button
            type="submit"
            disabled={quoting}
            className="rounded-md bg-leaf px-4 py-2.5 text-sm font-semibold text-white hover:bg-leaf-dark disabled:opacity-60"
          >
            {quoting ? 'Calculating…' : 'Calculate cheapest option'}
          </button>
        </div>
      </form>

      {quote && (
        <section className="space-y-4 rounded-2xl border border-leaf/20 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs tracking-wide text-ink/50 uppercase">Cheapest viable plan</p>
              <p className="text-3xl font-semibold text-leaf">₹{quote.totalCost}</p>
            </div>
            <p className="text-sm text-ink/60">
              {quote.originZoneCode} → {quote.destinationZoneCode} · billable{' '}
              {quote.billableWeightKg} kg
              <br />
              actual {quote.actualWeightKg} kg · volumetric {quote.volumetricWeightKg} kg
            </p>
          </div>
          <p className="rounded-md bg-mist px-3 py-2 text-sm text-ink/80">{quote.justification}</p>

          <div>
            <h4 className="text-sm font-semibold">Vehicle assignments</h4>
            <ul className="mt-2 space-y-2">
              {quote.vehicles.map((v, i) => (
                <li key={`${v.vehicleCode}-${i}`} className="rounded-md border border-ink/10 px-3 py-2 text-sm">
                  <span className="font-semibold">
                    #{i + 1} {v.vehicleName}
                  </span>{' '}
                  — {v.billableWeightKg} kg · freight ₹{v.freightCost} · dispatch ₹{v.dispatchFee}
                  <p className="text-xs text-ink/55">
                    {v.lineItems.map((li) => `${li.sku}×${li.qty}`).join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Alternatives considered</h4>
            <ul className="mt-2 flex flex-wrap gap-2 text-xs">
              {quote.alternatives.map((alt) => (
                <li key={alt.vehicleCode} className="rounded bg-panel px-2 py-1">
                  {alt.vehicleCode}: ₹{alt.totalCost} ({alt.vehicleCount} veh)
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
