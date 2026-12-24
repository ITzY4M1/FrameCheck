import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FrameCheck — Visual Regression Studio",
  description:
    "Compare website screenshots, spot visual changes, and generate pixel-difference heatmaps. Private, fast, and entirely in your browser.",
  applicationName: "FrameCheck",
  keywords: ["visual regression", "image comparison", "screenshot diff", "developer tools"],
};

export const viewport: Viewport = {
  themeColor: "#09090f",
  colorScheme: "dark",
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
