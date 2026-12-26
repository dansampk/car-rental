import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell flex min-h-svh flex-col items-start justify-center">
      <h1 className="display-xl">Wrong turn</h1>
      <p className="mt-5 max-w-md text-lg text-fog">This page doesn&apos;t exist, or the vehicle is no longer listed.</p>
      <Link href="/fleet" className="btn btn-solid mt-8">See the fleet</Link>
    </div>
  );
}
