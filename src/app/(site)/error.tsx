"use client";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell flex min-h-svh flex-col items-start justify-center">
      <h1 className="display-lg">This page didn&apos;t load</h1>
      <p className="mt-4 max-w-md text-lg text-fog">Something went wrong on our side. Try again in a moment.</p>
      <button type="button" onClick={reset} className="btn btn-solid mt-8">Try again</button>
    </div>
  );
}
