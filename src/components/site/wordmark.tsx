export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex flex-col leading-none ${className}`}>
      <span className="wide text-[1.2rem] font-bold tracking-[-0.02em]">SUFYAN</span>
      <span className="mt-1 text-[0.72rem] text-alloy">Car Rental, Karachi</span>
    </span>
  );
}
