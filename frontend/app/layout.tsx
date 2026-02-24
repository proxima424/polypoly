import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PredictTerm — Prediction Market Terminal",
  description:
    "Bloomberg Terminal for Prediction Markets — Kalshi & Polymarket Analytics",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-terminal-bg text-terminal-text font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
