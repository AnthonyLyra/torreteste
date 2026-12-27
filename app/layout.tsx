import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ATMOS Lab",
  description: "Monitoramento da estação meteorológica do IFAL Penedo",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
