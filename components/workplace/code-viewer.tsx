"use client";

import { useMemo } from "react";
import { Check, Copy, Eye, FileCode2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  getArtifactDisplayType,
  languageFromPath,
} from "@/lib/artifacts/classify";
import { cn } from "@/lib/utils";
import type { WorkplaceArtifact } from "@/lib/scenarios/northstar/types";

type CodeViewerProps = {
  artifact: WorkplaceArtifact;
  className?: string;
};

function splitLines(content: string) {
  const normalized = content.replace(/\r\n/g, "\n");
  return normalized.length === 0 ? [""] : normalized.split("\n");
}

export function CodeViewer({ artifact, className }: CodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const lines = useMemo(() => splitLines(artifact.content), [artifact.content]);
  const language = languageFromPath(artifact.path);
  const displayType = getArtifactDisplayType(artifact);
  const lineNumberWidth = Math.max(2, String(lines.length).length);

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(artifact.path);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // Clipboard may be unavailable; ignore.
    }
  }

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-[#0f1419]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5 text-zinc-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <FileCode2 className="size-3.5 shrink-0 text-zinc-400" />
            <p className="truncate font-mono text-xs text-zinc-300">
              {artifact.path}
            </p>
            <Badge
              variant="outline"
              className="border-white/15 bg-white/5 text-[10px] text-zinc-300"
            >
              {language}
            </Badge>
            <Badge
              variant="outline"
              className="border-white/15 bg-white/5 text-[10px] text-zinc-300"
            >
              {displayType}
            </Badge>
          </div>
          {artifact.description && (
            <p className="mt-1 truncate text-xs text-zinc-500">
              {artifact.description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-zinc-400">
            <Eye className="size-3" />
            Read-only
          </span>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className="text-zinc-300 hover:bg-white/10 hover:text-white"
            onClick={() => void copyPath()}
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Path"}
          </Button>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="min-w-max p-0">
          <table className="w-full border-collapse font-mono text-[12.5px] leading-6">
            <tbody>
              {lines.map((line, index) => (
                <tr
                  key={`${artifact.id}-${index}`}
                  className="hover:bg-white/[0.03]"
                >
                  <td className="sticky left-0 select-none border-r border-white/5 bg-[#0c1015] px-3 py-0 text-right text-zinc-600 align-top">
                    <span
                      className="inline-block"
                      style={{ minWidth: `${lineNumberWidth}ch` }}
                    >
                      {index + 1}
                    </span>
                  </td>
                  <td className="whitespace-pre px-4 py-0 text-zinc-100 align-top">
                    {line.length === 0 ? " " : line}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScrollArea>

      <div className="flex shrink-0 items-center justify-between border-t border-white/10 px-4 py-2 text-[11px] text-zinc-500">
        <span>{lines.length} lines</span>
        <span>Inspection only · no execution</span>
      </div>
    </div>
  );
}
