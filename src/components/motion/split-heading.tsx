import { Reveal } from "./reveal";

/** Heading whose words rise out of a mask, one after another. `\n` breaks the line. */
export function SplitHeading({ as = "h2", text, className = "", id }: { as?: "h1" | "h2" | "h3"; text: string; className?: string; id?: string }) {
  const lines = text.split("\n").map((l) => l.split(" "));
  const before = lines.map((_, l) => lines.slice(0, l).reduce((n, w) => n + w.length, 0));
  return (
    <Reveal as={as} id={id} className={`split ${className}`} amount={0.4}>
      <span className="sr-only">{text.replace("\n", " ")}</span>
      <span aria-hidden="true">
        {lines.map((words, l) => (
          <span key={l} className="block">
            {words.map((word, w) => (
              <span key={w}>
                <span className="split-word">
                  <span style={{ "--i": before[l] + w } as React.CSSProperties}>{word}</span>
                </span>
                {w < words.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
        ))}
      </span>
    </Reveal>
  );
}
