import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ETHAN STOCK | Retail, Inventory & POS",
  description:
    "Know your stock. Control your sales. Grow your business with ETHAN STOCK.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
