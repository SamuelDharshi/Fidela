import Link from "next/link";
import { PageHead } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <PageHead label="(404) Missing" title="Page not found" />
      <Link href="/" className="underline">
        Go to the start
      </Link>
    </>
  );
}
