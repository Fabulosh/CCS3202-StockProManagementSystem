import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "../services/api";
import type { Product, StockTransaction } from "../types/inventory";

export interface Toast {
  id: number;
  kind: "success" | "error";
  message: string;
}

interface InventoryState {
  products: Product[];
  transactions: StockTransaction[];
  loading: boolean;
  loadError: string | null;
  toasts: Toast[];
  reload: () => Promise<void>;
  addProduct: (p: Product) => Promise<void>;
  updateProduct: (code: string, p: Product) => Promise<void>;
  stockIn: (code: string, quantity: number) => Promise<void>;
  stockOut: (code: string, quantity: number) => Promise<void>;
  notify: (kind: Toast["kind"], message: string) => void;
  dismissToast: (id: number) => void;
}

const Ctx = createContext<InventoryState | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const notify = useCallback(
    (kind: Toast["kind"], message: string) => {
      const id = nextId.current++;
      setToasts((t) => [...t, { id, kind, message }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast],
  );

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [p, t] = await Promise.all([api.getProducts(), api.getTransactions()]);
      setProducts(p);
      setTransactions(t);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Mutations: call API, then refresh shared data from the source of truth.
  const refresh = useCallback(async () => {
    const [p, t] = await Promise.all([api.getProducts(), api.getTransactions()]);
    setProducts(p);
    setTransactions(t);
  }, []);

  const value = useMemo<InventoryState>(
    () => ({
      products,
      transactions,
      loading,
      loadError,
      toasts,
      reload,
      notify,
      dismissToast,
      addProduct: async (p) => {
        await api.addProduct(p);
        await refresh();
      },
      updateProduct: async (code, p) => {
        await api.updateProduct(code, p);
        await refresh();
      },
      stockIn: async (productCode, quantity) => {
        await api.stockIn({ productCode, quantity });
        await refresh();
      },
      stockOut: async (productCode, quantity) => {
        await api.stockOut({ productCode, quantity });
        await refresh();
      },
    }),
    [products, transactions, loading, loadError, toasts, reload, notify, dismissToast, refresh],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInventory() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useInventory must be used within InventoryProvider");
  return v;
}
