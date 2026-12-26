import { IBM_Plex_Sans_Arabic } from "next/font/google";

/** The site's typeface: this family's Latin is IBM Plex Sans. */
export const plexSans = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});
