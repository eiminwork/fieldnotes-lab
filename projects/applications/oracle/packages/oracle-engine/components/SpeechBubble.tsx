"use client";

import type { SpeechBubble as SpeechBubbleType } from "@/lib/types";

/**
 * SpeechBubble — Renders a styled speech/thought/narration bubble
 * absolutely positioned over a comic panel image.
 *
 * Position is driven by the LLM-provided x/y coordinates (fractions of 0-1).
 */
export default function SpeechBubble({ bubble }: { bubble: SpeechBubbleType }) {
  const {
    text,
    x,
    y,
    width,
    tailDirection = "center",
    speaker,
    style = "speech",
  } = bubble;

  // Clamp positions to ensure bubbles stay visible
  const clampedX = Math.max(0.02, Math.min(0.85, x));
  const clampedY = Math.max(0.02, Math.min(0.85, y));

  // Base positioning as percentages relative to the panel container
  const positionStyle: React.CSSProperties = {
    left: `${clampedX * 100}%`,
    top: `${clampedY * 100}%`,
    maxWidth: width ? `${width * 100}%` : "45%",
    transform: "translate(-50%, -50%)",
  };

  // Style variants
  const styleClasses = {
    speech:
      "bg-white/95 text-ink rounded-2xl rounded-bl-sm border border-gold/20 shadow-lg",
    thought:
      "bg-white/80 text-ink rounded-full border border-dashed border-gold/30 shadow-md italic",
    narration:
      "bg-ink/90 text-parchment rounded-sm border border-gold/40 font-serif italic shadow-lg",
  };

  const bubbleClass = styleClasses[style] || styleClasses.speech;

  // Tail indicator
  const tailClass = {
    left: "before:absolute before:bottom-[-8px] before:left-[20%] before:w-4 before:h-4 before:bg-inherit before:rotate-45 before:border-r before:border-b before:border-gold/20",
    right:
      "before:absolute before:bottom-[-8px] before:right-[20%] before:w-4 before:h-4 before:bg-inherit before:rotate-45 before:border-r before:border-b before:border-gold/20",
    center:
      "before:absolute before:bottom-[-8px] before:left-1/2 before:-translate-x-1/2 before:w-4 before:h-4 before:bg-inherit before:rotate-45 before:border-r before:border-b before:border-gold/20",
  };

  return (
    <div
      className={`absolute z-20 px-3 py-2 text-xs sm:text-sm leading-snug pointer-events-none select-none
        ${bubbleClass}
        ${tailDirection ? tailClass[tailDirection] : ""}
        animate-fade-up`}
      style={positionStyle}
    >
      {/* Speaker label for speech bubbles */}
      {speaker && style === "speech" && (
        <span className="block text-[10px] sm:text-xs font-semibold text-gold-dark mb-0.5">
          {speaker}
        </span>
      )}
      {/* Narration style gets a decorative dash prefix */}
      {style === "narration" && (
        <span className="text-gold/60 mr-1">— </span>
      )}
      <span>{text}</span>
    </div>
  );
}