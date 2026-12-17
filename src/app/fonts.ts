import { Bricolage_Grotesque, Instrument_Serif, JetBrains_Mono, Space_Grotesk } from "next/font/google";

// Downloaded at build time and served by us, so visitors make no request to Google.
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-serif" });
const title = Bricolage_Grotesque({ subsets: ["latin"], axes: ["wdth", "opsz"], variable: "--f-title" });
const sub = Space_Grotesk({ subsets: ["latin"], variable: "--f-sub" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono" });

export const fontClasses = [serif.variable, title.variable, sub.variable, mono.variable].join(" ");
