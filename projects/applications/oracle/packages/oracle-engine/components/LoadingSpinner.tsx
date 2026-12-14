"use client";

/**
 * LoadingSpinner — Ink brush loading animation.
 * Displays an animated ink brush stroke to indicate panel generation in progress.
 */
export default function LoadingSpinner({
  message = "The brush paints your tale...",
}: {
  message?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      {/* Animated ink brush container */}
      <div className="relative w-20 h-20 mb-4">
        {/* Rotating brush ring */}
        <div className="absolute inset-0 border-2 border-gold/20 rounded-full animate-spin" />
        <div
          className="absolute inset-0 border-2 border-transparent border-t-gold rounded-full animate-spin"
          style={{ animationDuration: "0.8s" }}
        />
        {/* Center ink dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3 h-3 bg-gold rounded-full animate-pulse-gold" />
        </div>
      </div>

      {/* Loading message */}
      <p className="text-gold/60 text-sm font-serif italic animate-pulse-gold">
        {message}
      </p>

      {/* Subtle shimmer bar */}
      <div className="mt-3 w-48 h-0.5 rounded-full shimmer" />
    </div>
  );
}