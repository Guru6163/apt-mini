import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apt Mini",
  description:
    "Work is the application. A simulated workplace assessment where the work itself is evidence.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link
          href="https://db.onlinewebfonts.com/c/95cecf452d3208890088a5b4c19c7ecf?family=Helvetica+Neue+ME"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
