import { Archivo, Bricolage_Grotesque, Pixelify_Sans, Spline_Sans_Mono } from "next/font/google";

// Downloaded at build time and served by us, so visitors make no request to Google.
const hero = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-hero" });
const title = Bricolage_Grotesque({ subsets: ["latin"], axes: ["wdth", "opsz"], variable: "--f-title" });
const mono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--f-mono" });
// Only for the logo and section numbers.
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--f-pixel" });

export const fontClasses = [hero.variable, title.variable, mono.variable, pixel.variable].join(" ");
