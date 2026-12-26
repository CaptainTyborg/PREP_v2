import { useEffect, useRef } from "react";
import type { Passage as PassageData } from "@shared/schema";

/** Shows a reading passage. In a cloze passage, the gap being answered is highlighted. */
export function Passage({ passage, gap, className = "" }: { passage: PassageData; gap?: number; className?: string }) {
  const boxRef = useRef<HTMLElement>(null);
  const gapRef = useRef<HTMLSpanElement>(null);

  // Bring the current gap into view inside the box, without moving the page
  useEffect(() => {
    const box = boxRef.current;
    const current = gapRef.current;
    if (!box || !current) return;
    const offset = current.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTop += offset - box.clientHeight / 2;
  }, [passage.id, gap]);

  return (
    <section ref={boxRef} aria-label="Passage" className={`rounded-xl border border-border bg-card p-4 md:p-6 select-text ${className}`}>
      <h3 className="font-bold mb-3">{passage.title}</h3>
      {passage.text.split(/\n\s*\n/).map((paragraph, i) => (
        <p key={i} className="mb-3 last:mb-0 text-base leading-relaxed">
          {paragraph.split(/(\(\d+\))/).map((part, j) => {
            const number = part.match(/^\((\d+)\)$/)?.[1];
            if (!number) return part;
            return (
              <span key={j} ref={Number(number) === gap ? gapRef : undefined} className={`font-bold whitespace-nowrap ${Number(number) === gap ? "bg-accent text-accent-foreground rounded px-1" : "text-accent"}`}>
                __({number})__
              </span>
            );
          })}
        </p>
      ))}
    </section>
  );
}
