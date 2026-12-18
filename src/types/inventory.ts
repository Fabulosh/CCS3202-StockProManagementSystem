export interface Product {
  productCode: string;
  productName: string;
  description: string;
  quantity: number;
  minStockLevel: number;
}

export interface StockTransaction {
  transactionId: number;
  productCode: string;
  productName: string;
  type: "IN" | "OUT";
  quantity: number;
  transactionDate: string;
}

export interface StockMovementRequest {
  productCode: string;
  quantity: number;
}

export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

export function getStockStatus(p: Pick<Product, "quantity" | "minStockLevel">): StockStatus {
  if (p.quantity === 0) return "Out of Stock";
  if (p.quantity < p.minStockLevel) return "Low Stock";
  return "In Stock";
}
