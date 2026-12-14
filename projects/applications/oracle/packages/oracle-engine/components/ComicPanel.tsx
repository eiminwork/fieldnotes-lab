"use client";

import type { Panel } from "@/lib/types";
import SpeechBubble from "./SpeechBubble";

/**
 * ComicPanel — Renders a single manhua panel:
 * - The generated image (or placeholder SVG)
 * - Speech bubbles overlaid
 * - Narrative caption below
 * - Player name tag (for panels from other players)
 * - Consistency indicator
 */
export default function ComicPanel({
  panel,
  index,
  isOwn = false,
}: {
  panel: Panel;
  index: number;
  isOwn?: boolean;
}) {
  const delayClass =
    index < 5 ? `animate-fade-up-delay-${Math.min(index, 5)}` : "";
  const isOtherPlayer = !isOwn && panel.playerId && panel.playerName;

  return (
    <div
      className={`w-full max-w-[92vw] sm:max-w-[70vw] lg:max-w-[600px] mx-auto mb-8 sm:mb-10 lg:mb-12 animate-fade-up ${delayClass}`}
    >
      {/* Panel image container */}
      <div className={`panel-frame w-full ${isOtherPlayer ? "other-player" : ""}`} style={{ aspectRatio: "3/4" }}>
        {/* Player name tag for other players' panels */}
        {isOtherPlayer && (
          <div className="absolute top-2 left-2 z-30 flex items-center gap-1.5 bg-ink/80 backdrop-blur-sm border border-jade/30 rounded-full px-2 py-0.5">
            {panel.playerAnchorImage ? (
              <img
                src={panel.playerAnchorImage}
                alt={panel.playerName}
                className="w-5 h-5 rounded-full object-cover border border-jade/40"
              />
            ) : (
              <div className="w-5 h-5 rounded-full bg-jade/20 border border-jade/40 flex items-center justify-center text-jade/60 text-[8px]">
                {panel.playerName?.charAt(0) || "?"}
              </div>
            )}
            <span className="text-jade/70 text-[10px] font-serif italic truncate max-w-[80px]">
              {panel.playerName}
            </span>
          </div>
        )}

        {/* The image — use object-contain to prevent SVG viewBox clipping.
            object-cover can crop SVGs that have internal elements near the viewBox edges,
            or when browser sub-pixel rendering causes the SVG data URL to overflow.
            The dark background fills any gaps from contain scaling. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={panel.imageUrl}
          alt={panel.narrativeText.substring(0, 100)}
          className="w-full h-full object-contain bg-ink/90"
          style={{ objectPosition: "center center" }}
          loading={index > 3 ? "lazy" : "eager"}
        />

        {/* Speech bubbles */}
        {panel.speechBubbles.map((bubble, i) => (
          <SpeechBubble
            key={`${panel.id}-bubble-${i}`}
            bubble={{
              ...bubble,
              speaker: bubble.speaker || (isOtherPlayer ? panel.playerName : undefined),
            }}
          />
        ))}

        {/* Consistency badge */}
        {!panel.isConsistent && index > 0 && (
          <div className="absolute top-2 right-2 z-30 bg-crimson/80 text-white text-[10px] px-2 py-0.5 rounded-full">
            ⚠️
          </div>
        )}
      </div>

      {/* Narrative caption — with overflow handling for long text */}
      <div className="mt-3 px-1">
        <p className="text-parchment/80 text-sm sm:text-base font-serif italic leading-relaxed break-words overflow-hidden"
           style={{ wordBreak: "break-word", overflowWrap: "break-word", hyphens: "auto" }}>
          {panel.narrativeText}
        </p>

        {/* Panel footer */}
        <div className="flex items-center mt-2 gap-2">
          <div className="h-px flex-1 bg-gold/10" />
          <span className="text-gold/30 text-[10px] font-mono tracking-wider uppercase">
            Scroll {index + 1}
          </span>
          {isOtherPlayer && (
            <>
              <span className="text-gold/20">·</span>
              <span className="text-jade/30 text-[10px] font-serif italic">
                {panel.playerName}
              </span>
            </>
          )}
          <div className="h-px flex-1 bg-gold/10" />
        </div>
      </div>
    </div>
  );
}