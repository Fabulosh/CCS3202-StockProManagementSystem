import { ArrowRight, PackageSearch, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useInventory } from "../context/InventoryContext";
import { getStockStatus } from "../types/inventory";
import Header from "./Header";
import StatusBadge, { TypeBadge } from "./StatusBadge";
import { Button, Card, EmptyState, ErrorBlock, Field, formatDateTime, inputCls, LoadingBlock, td, th } from "./ui";

export default function StockMovementForm({ type }: { type: "IN" | "OUT" }) {
  const isIn = type === "IN";
  const { products, transactions, loading, loadError, reload, stockIn, stockOut, notify } = useInventory();
  const [params] = useSearchParams();
  const [selected, setSelected] = useState<string | null>(params.get("product"));
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    setSelected(params.get("product"));
  }, [params]);

  const product = products.find((p) => p.productCode === selected);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => !q || p.productCode.toLowerCase().includes(q) || p.productName.toLowerCase().includes(q)).slice(0, 8);
  }, [products, query]);

  const recent = useMemo(
    () => transactions.filter((t) => t.type === type).sort((a, b) => +new Date(b.transactionDate) - +new Date(a.transactionDate)).slice(0, 6),
    [transactions, type],
  );

  const trimmed = qty.trim();
  let error = "";
  if (product) {
    if (!trimmed) error = "Enter a quantity.";
    else if (!/^-?\d+(\.\d+)?$/.test(trimmed)) error = "Quantity must be a number.";
    else if (!/^\d+$/.test(trimmed)) error = /^-/.test(trimmed) ? "Quantity must be greater than zero." : "Quantity must be a whole number.";
    else if (Number(trimmed) <= 0) error = "Quantity must be greater than zero.";
    else if (!isIn && Number(trimmed) > product.quantity)
      error = `Insufficient stock. Only ${product.quantity.toLocaleString()} units available, cannot remove ${Number(trimmed).toLocaleString()}.`;
  }
  const valid = !!product && !error;
  const n = valid ? Number(trimmed) : 0;
  const result = product ? product.quantity + (isIn ? n : -n) : 0;

  const reset = () => {
    setSelected(null);
    setQuery("");
    setQty("");
    setTouched(false);
    setServerError(null);
  };

  const submit = async () => {
    setTouched(true);
    if (!valid || !product) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await (isIn ? stockIn : stockOut)(product.productCode, n);
      notify("success", `${isIn ? "Stock In" : "Stock Out"} recorded: ${n.toLocaleString()} units of ${product.productName}.`);
      setQty("");
      setTouched(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Operation failed.";
      setServerError(msg);
      notify("error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const accent = isIn ? "text-emerald-600" : "text-red-600";

  return (
    <>
      <Header
        title={isIn ? "Stock In" : "Stock Out"}
        subtitle={isIn ? "Record incoming stock received into the warehouse." : "Record outgoing stock dispatched from the warehouse."}
      />
      {loading && products.length === 0 ? (
        <Card><LoadingBlock /></Card>
      ) : loadError ? (
        <Card><ErrorBlock message={loadError} onRetry={reload} /></Card>
      ) : (
        <div className="grid grid-cols-5 gap-6">
          <Card title={isIn ? "Record Incoming Stock" : "Record Outgoing Stock"} className="col-span-2 self-start">
            <div className="space-y-5">
              <div className="relative">
                <Field label="Product">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
                    <input
                      className={`${inputCls} pl-9`}
                      placeholder="Search by product code or name"
                      value={open || !product ? query : `${product.productCode} - ${product.productName}`}
                      onFocus={() => { setOpen(true); setQuery(""); }}
                      onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                      onBlur={() => setTimeout(() => setOpen(false), 150)}
                    />
                  </div>
                </Field>
                {open && (
                  <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                    {matches.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">No matching products</li>}
                    {matches.map((p) => (
                      <li key={p.productCode}>
                        <button
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); setSelected(p.productCode); setOpen(false); setQuery(""); setQty(""); setTouched(false); setServerError(null); }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
                        >
                          <span><span className="font-mono font-medium">{p.productCode}</span> <span className="text-slate-600">{p.productName}</span></span>
                          <span className="text-xs text-slate-400">{p.quantity} in stock</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {product ? (
                <>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{product.productName}</div>
                        <div className="mt-0.5 text-xs text-slate-500">{product.description}</div>
                      </div>
                      <StatusBadge status={getStockStatus(product)} />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-sm">
                      <div>
                        <div className="text-xs text-slate-500">{isIn ? "Current stock" : "Available stock"}</div>
                        <div className="text-lg font-semibold tabular-nums text-slate-900">{product.quantity.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Minimum level</div>
                        <div className="text-lg font-semibold tabular-nums text-slate-900">{product.minStockLevel.toLocaleString()}</div>
                      </div>
                    </div>
                  </div>

                  <Field label={isIn ? "Incoming Quantity" : "Outgoing Quantity"} error={touched || trimmed ? error : undefined}>
                    <input
                      inputMode="numeric"
                      className={inputCls}
                      placeholder="Enter quantity"
                      value={qty}
                      onChange={(e) => { setQty(e.target.value); setServerError(null); }}
                      onKeyDown={(e) => e.key === "Enter" && submit()}
                    />
                  </Field>

                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
                    <span className="text-slate-500">{isIn ? "Resulting stock" : "Remaining stock"}</span>
                    <span className="flex items-center gap-2 font-semibold tabular-nums">
                      {product.quantity.toLocaleString()}
                      <ArrowRight className="size-4 text-slate-400" />
                      <span className={valid ? accent : "text-slate-400"}>{valid ? result.toLocaleString() : "-"}</span>
                    </span>
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
                  Select a product to view its stock details.
                </div>
              )}

              {serverError && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div>}

              <div className="flex gap-2">
                <Button variant={isIn ? "success" : "danger"} className="flex-1" disabled={!product || (!valid && !!trimmed)} loading={submitting} onClick={submit}>
                  {isIn ? "Confirm Stock In" : "Confirm Stock Out"}
                </Button>
                <Button variant="secondary" onClick={reset}>Reset</Button>
              </div>
            </div>
          </Card>

          <Card title={isIn ? "Recent Incoming Transactions" : "Recent Outgoing Transactions"} className="col-span-3 self-start" flush>
            {recent.length === 0 ? (
              <EmptyState icon={<PackageSearch className="size-6" />} title="No transactions yet" message="Confirmed movements will appear here." />
            ) : (
              <table className="w-full">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className={th}>ID</th>
                    <th className={th}>Product</th>
                    <th className={th}>Type</th>
                    <th className={`${th} text-right`}>Qty</th>
                    <th className={th}>Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((t) => (
                    <tr key={t.transactionId}>
                      <td className={`${td} font-mono`}>#{t.transactionId}</td>
                      <td className={td}><div className="font-medium text-slate-900">{t.productName}</div><div className="font-mono text-xs text-slate-500">{t.productCode}</div></td>
                      <td className={td}><TypeBadge type={t.type} /></td>
                      <td className={`${td} text-right font-semibold tabular-nums ${isIn ? "text-emerald-600" : "text-red-600"}`}>{isIn ? "+" : "-"}{t.quantity.toLocaleString()}</td>
                      <td className={`${td} whitespace-nowrap text-slate-500`}>{formatDateTime(t.transactionDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
