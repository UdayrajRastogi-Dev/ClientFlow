import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/providers/AppProviders";

export const metadata: Metadata = {
  title: {
    default: "ClientFlow — Modern Revenue & Customer Relationship Platform",
    template: "%s | ClientFlow",
  },
  description:
    "Enterprise CRM dashboard for managing leads, contacts, companies, deals, pipelines, and revenue analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full bg-background text-foreground font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
