import type { Metadata } from "next";
import { Demo } from "@/components/Demo";

export const metadata: Metadata = { title: "Demo", description: "Prueba Tertulia sin crear cuenta, con personajes que responden." };

export default function PaginaDemo() {
  return <Demo />;
}
