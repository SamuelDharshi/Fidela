import type { Metadata } from "next";
import { Deck } from "@/components/Deck";

export const metadata: Metadata = { title: "Pitch" };

export default function Pitch() {
  return <Deck />;
}
