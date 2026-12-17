import type { Diagram } from "../../../prisma/wiki/types";

/**
 * Diagrams generated from topic data, in the page's own visual language.
 *
 * Four shapes cover the topics that need a picture: a flow (a request path, a
 * pipeline), layers (a stack), a comparison (a tradeoff) and a branch (one
 * idea with its parts). Text stays real text, so it is selectable, wraps on a
 * phone and is read correctly by a screen reader.
 */
export function WikiDiagram({ diagram, caption }: { diagram: Diagram; caption?: string }) {
  return (
    <figure className="panel mt-4 p-4 sm:p-5">
      <figcaption className="eyebrow">{diagram.title}</figcaption>
      <div className="mt-3" role="img" aria-label={describe(diagram)}>
        {diagram.kind === "flow" && <Flow steps={diagram.steps} />}
        {diagram.kind === "layers" && <Layers layers={diagram.layers} />}
        {diagram.kind === "compare" && (
          <Compare left={diagram.left} right={diagram.right} />
        )}
        {diagram.kind === "branch" && <Branch root={diagram.root} nodes={diagram.nodes} />}
      </div>
      {caption && <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">{caption}</p>}
    </figure>
  );
}

function describe(diagram: Diagram): string {
  switch (diagram.kind) {
    case "flow":
      return `${diagram.title}: ${diagram.steps.join(", then ")}.`;
    case "layers":
      return `${diagram.title}: ${diagram.layers.join(", ")}.`;
    case "compare":
      return `${diagram.title}: ${diagram.left.label} (${diagram.left.points.join(", ")}) compared with ${diagram.right.label} (${diagram.right.points.join(", ")}).`;
    case "branch":
      return `${diagram.title}: ${diagram.root} splits into ${diagram.nodes.join(", ")}.`;
  }
}

function Flow({ steps }: { steps: string[] }) {
  return (
    <ol className="space-y-0">
      {steps.map((step, index) => (
        <li key={step} className="relative flex gap-3 pb-3 last:pb-0">
          <span className="flex flex-col items-center">
            <span className="numeric grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[hsl(196_90%_60%/0.45)] bg-[hsl(196_90%_60%/0.14)] text-[10px] font-semibold text-[hsl(196_90%_78%)]">
              {index + 1}
            </span>
            {index < steps.length - 1 && (
              <span className="mt-1 w-px flex-1 bg-gradient-to-b from-[hsl(196_90%_60%/0.45)] to-transparent" />
            )}
          </span>
          <span className="pt-0.5 text-[12.5px] leading-relaxed text-foreground/85">{step}</span>
        </li>
      ))}
    </ol>
  );
}

function Layers({ layers }: { layers: string[] }) {
  return (
    <div className="space-y-1.5">
      {layers.map((layer, index) => (
        <div
          key={layer}
          className="rounded-lg border border-white/10 px-3 py-2 text-[12.5px] text-foreground/85"
          style={{
            background: `hsl(196 90% 60% / ${0.16 - index * 0.022})`,
            marginLeft: `${index * 10}px`,
            marginRight: `${index * 10}px`,
          }}
        >
          {layer}
        </div>
      ))}
    </div>
  );
}

function Compare({
  left,
  right,
}: {
  left: { label: string; points: string[] };
  right: { label: string; points: string[] };
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[left, right].map((side, index) => (
        <div
          key={side.label}
          className="rounded-xl border p-3"
          style={{
            borderColor: index === 0 ? "hsl(196 90% 60% / 0.28)" : "hsl(268 80% 68% / 0.28)",
            background: index === 0 ? "hsl(196 90% 60% / 0.07)" : "hsl(268 80% 68% / 0.07)",
          }}
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/80">{side.label}</div>
          <ul className="mt-2 space-y-1.5">
            {side.points.map((point) => (
              <li key={point} className="text-[12px] leading-relaxed text-foreground/80">
                {point}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Branch({ root, nodes }: { root: string; nodes: string[] }) {
  return (
    <div className="flex flex-col items-center">
      <span className="rounded-full border border-[hsl(45_96%_66%/0.4)] bg-[hsl(45_96%_66%/0.12)] px-3 py-1 text-[12px] font-semibold text-[hsl(45_96%_80%)]">
        {root}
      </span>
      <span className="h-3 w-px bg-white/20" />
      <div className="w-full border-t border-white/15" />
      <div className="mt-3 grid w-full gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {nodes.map((node) => (
          <div key={node} className="rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2 text-[12px] leading-relaxed text-foreground/85">
            {node}
          </div>
        ))}
      </div>
    </div>
  );
}
