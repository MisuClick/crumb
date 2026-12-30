import type { Metadata } from "next";
import { ShoppingListView } from "@/components/shopping/ShoppingListView";

export const metadata: Metadata = {
  title: "Shopping List",
};

export default function ShoppingListPage() {
  return <ShoppingListView />;
}
