import type { ReactNode } from "react";

/**
 * Small markdown renderer for lesson bodies: headings, lists, code fences,
 * blockquotes, and inline emphasis. Content is authored in the content system,
 * so this stays deliberately small and never interprets HTML.
 */
export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let ordered = false;
  let code: string[] | null = null;
  let paragraph: string[] = [];

  const flushList = () => {
    if (list.length === 0) return;
    const items = list.map((item, i) => (
      <li key={i} className="leading-relaxed">
        {inline(item)}
      </li>
    ));
    blocks.push(
      ordered ? (
        <ol key={`l${blocks.length}`} className="ml-4 list-decimal space-y-1.5 text-[13.5px] text-foreground/85">
          {items}
        </ol>
      ) : (
        <ul key={`l${blocks.length}`} className="ml-4 list-disc space-y-1.5 text-[13.5px] text-foreground/85">
          {items}
        </ul>
      ),
    );
    list = [];
  };

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push(
      <p key={`p${blocks.length}`} className="text-[13.5px] leading-[1.75] text-foreground/85">
        {inline(paragraph.join(" "))}
      </p>,
    );
    paragraph = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();

    if (line.startsWith("```")) {
      if (code) {
        blocks.push(
          <pre key={`c${blocks.length}`} className="overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-3 text-[12px] leading-relaxed text-foreground/90">
            <code>{code.join("\n")}</code>
          </pre>,
        );
        code = null;
      } else {
        flushParagraph();
        flushList();
        code = [];
      }
      continue;
    }
    if (code) {
      code.push(raw);
      continue;
    }

    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1]!.length;
      const text = heading[2]!;
      const size =
        level === 1 ? "text-xl" : level === 2 ? "text-[17px]" : "text-[14px]";
      blocks.push(
        <h3 key={`h${blocks.length}`} className={`font-display font-semibold text-foreground ${size} mt-2`}>
          {inline(text)}
        </h3>,
      );
      continue;
    }

    const bullet = /^[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      flushParagraph();
      if (ordered) flushList();
      ordered = false;
      list.push(bullet[1]!);
      continue;
    }

    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (numbered) {
      flushParagraph();
      if (!ordered) flushList();
      ordered = true;
      list.push(numbered[1]!);
      continue;
    }

    if (line.startsWith("> ")) {
      flushParagraph();
      flushList();
      blocks.push(
        <blockquote key={`q${blocks.length}`} className="border-l-2 border-[hsl(196_90%_60%/0.5)] pl-3 text-[13px] italic leading-relaxed text-muted-foreground">
          {inline(line.slice(2))}
        </blockquote>,
      );
      continue;
    }

    paragraph.push(line.trim());
  }

  flushParagraph();
  flushList();
  if (code) {
    blocks.push(
      <pre key={`c${blocks.length}`} className="overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-3 text-[12px]">
        <code>{code.join("\n")}</code>
      </pre>,
    );
  }

  return <div className="space-y-3.5">{blocks}</div>;
}

function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`")) {
      nodes.push(
        <code key={key++} className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[12px] text-[hsl(196_90%_80%)]">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      nodes.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}
