import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hyundai AI Automotive Assistant",
  description: "Explore Hyundai vehicles with brochure-grounded AI assistance.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
