import { notFound } from "next/navigation";

/** Sends unknown addresses to the site's own 404, with header and footer. */
export default function Missing() {
  notFound();
}
