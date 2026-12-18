import { Plus, Search, SearchX, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AddProductModal from "../components/AddProductModal";
import EditProductModal from "../components/EditProductModal";
import Header from "../components/Header";
import ProductDetailsModal from "../components/ProductDetailsModal";
import ProductTable from "../components/ProductTable";
import { Button, Card, EmptyState, ErrorBlock, inputCls, LoadingBlock } from "../components/ui";
import { useInventory } from "../context/InventoryContext";
import { getStockStatus, type Product } from "../types/inventory";

export default function Products() {
  const { products, loading, loadError, reload } = useInventory();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [adding, setAdding] = useState(params.get("add") === "1");
  const [viewCode, setViewCode] = useState<string | null>(null);
  const [editCode, setEditCode] = useState<string | null>(null);

  useEffect(() => {
    if (params.get("add") === "1") {
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matches = !q || p.productCode.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.productName.toLowerCase().includes(q);
      return matches && (status === "All" || getStockStatus(p) === status);
    });
  }, [products, search, status]);

  // Resolve from live data so modals always show current values
  const viewing: Product | undefined = products.find((p) => p.productCode === viewCode);
  const editing: Product | undefined = products.find((p) => p.productCode === editCode);
  const hasFilters = search !== "" || status !== "All";

  return (
    <>
      <Header
        title="Product Management"
        subtitle="Maintain product information and monitor stock levels."
        actions={<Button onClick={() => setAdding(true)}><Plus className="size-4" />Add Product</Button>}
      />
      <Card flush>
        <div className="flex items-center gap-3 border-b border-slate-200 p-4">
          <div className="relative w-96">
            <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
            <input className={`${inputCls} pl-9 pr-9`} placeholder="Search by product code, name or description" value={search} onChange={(e) => setSearch(e.target.value)} />
            {search && (
              <button onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-2 top-2 rounded p-0.5 text-slate-400 hover:text-slate-600">
                <X className="size-4" />
              </button>
            )}
          </div>
          <select className={`${inputCls} w-44`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by stock status">
            <option value="All">All statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
          {hasFilters && <Button variant="ghost" onClick={() => { setSearch(""); setStatus("All"); }}>Clear</Button>}
          <span className="ml-auto text-sm text-slate-500">{filtered.length} of {products.length} products</span>
        </div>
        {loading && products.length === 0 ? (
          <LoadingBlock label="Loading products..." />
        ) : loadError ? (
          <ErrorBlock message={loadError} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-6" />}
            title="No products found"
            message={hasFilters ? "No products match your search or filter. Try different keywords." : "There are no products yet. Add your first product."}
            action={hasFilters ? <Button variant="secondary" onClick={() => { setSearch(""); setStatus("All"); }}>Clear search & filters</Button> : <Button onClick={() => setAdding(true)}>Add Product</Button>}
          />
        ) : (
          <ProductTable products={filtered} onView={(p) => setViewCode(p.productCode)} onEdit={(p) => setEditCode(p.productCode)} />
        )}
      </Card>
      {adding && <AddProductModal onClose={() => setAdding(false)} />}
      {viewing && <ProductDetailsModal product={viewing} onClose={() => setViewCode(null)} onEdit={() => { setEditCode(viewing.productCode); setViewCode(null); }} />}
      {editing && <EditProductModal product={editing} onClose={() => setEditCode(null)} />}
    </>
  );
}
