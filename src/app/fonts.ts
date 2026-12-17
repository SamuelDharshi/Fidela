import { Bricolage_Grotesque, Instrument_Serif, Pixelify_Sans, Roboto_Flex, Spline_Sans_Mono } from "next/font/google";

// Downloaded at build time and served by us, so visitors make no request to Google.
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-serif" });
const title = Bricolage_Grotesque({ subsets: ["latin"], axes: ["wdth", "opsz"], variable: "--f-title" });
const mono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--f-mono" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--f-pixel" });
// The stretchy word and bands need a font with a width axis.
const flex = Roboto_Flex({ subsets: ["latin"], axes: ["wdth"], variable: "--f-flex" });

export const fontClasses = [flex.variable, serif.variable, title.variable, mono.variable, pixel.variable].join(" ");
