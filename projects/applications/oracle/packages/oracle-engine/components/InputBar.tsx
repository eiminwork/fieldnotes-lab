"use client";

import { useState, useRef, useEffect } from "react";
import type { InputMode } from "@/lib/types";

/**
 * InputBar — v2.0 with IdeaRoulette™ support
 * 
 * Now includes the "🎲 Roll" button for players who don't know what to type.
 * When clicked, fetches 3 context-aware suggestions from the IdeaRoulette API.
 */

interface RouletteSuggestion {
  suggestion: string;
}

export default function InputBar({
  onSubmit,
  isLoading,
  inputMode,
  onToggleMode,
  characterId,
  cellId,
  realm,
}: {
  onSubmit: (text: string) => void;
  isLoading: boolean;
  inputMode: InputMode;
  onToggleMode: () => void;
  characterId?: string;
  cellId?: string;
  realm?: string;
}) {
  const [text, setText] = useState("");
  const [rouletteSuggestions, setRouletteSuggestions] = useState<string[] | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const rouletteRef = useRef<HTMLDivElement>(null);

  // Focus the input when switching to Free Quill mode
  useEffect(() => {
    if (inputMode === "free-quill" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [inputMode]);

  // Auto-resize the textarea
  useEffect(() => {
    const el = inputRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 120) + "px";
    }
  }, [text]);

  // Close roulette dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (rouletteRef.current && !rouletteRef.current.contains(e.target as Node)) {
        setRouletteSuggestions(null);
      }
    };
    if (rouletteSuggestions) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [rouletteSuggestions]);

  const handleSubmit = () => {
    if (text.trim() && !isLoading) {
      onSubmit(text.trim());
      setText("");
      setRouletteSuggestions(null);
      if (inputRef.current) {
        inputRef.current.style.height = "auto";
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Submit on Enter (without Shift)
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  /**
   * 🎲 Idea Roulette — rolls 3 narratively-sound action suggestions
   * Uses the API endpoint at /api/roulette
   */
  const handleRoulette = async () => {
    if (isRolling || !characterId || !cellId || !realm) return;
    
    setIsRolling(true);
    try {
      const seed = Date.now();
      const response = await fetch(
        `/api/roulette?characterId=${encodeURIComponent(characterId)}&cellId=${encodeURIComponent(cellId)}&realm=${encodeURIComponent(realm)}&seed=${seed}`
      );
      if (!response.ok) throw new Error('Roll failed');
      const data = await response.json();
      setRouletteSuggestions(data.suggestions || []);
    } catch (err) {
      console.error('[IdeaRoulette] Failed to roll:', err);
      // Fallback suggestions if API fails
      setRouletteSuggestions([
        "Observe the surroundings carefully",
        "Search for anything useful",
        "Meditate to restore your energy",
      ]);
    } finally {
      setIsRolling(false);
    }
  };

  const handleRouletteSelect = (suggestion: string) => {
    setRouletteSuggestions(null);
    setText("");
    onSubmit(suggestion);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-ink/90 backdrop-blur-lg border-t border-gold/10">
      <div className="max-w-2xl mx-auto">
        
        {/* 🎲 IdeaRoulette suggestions dropdown */}
        {rouletteSuggestions && (
          <div ref={rouletteRef} className="px-3 pt-2 animate-fade-up">
            <div className="bg-ink-light border border-cyan-500/30 rounded-xl overflow-hidden shadow-lg shadow-cyan-500/10">
              <div className="px-4 py-2 bg-cyan-500/10 border-b border-cyan-500/20 flex items-center gap-2">
                <span className="text-cyan-400 text-sm">🎲</span>
                <span className="text-cyan-300 text-xs font-mono tracking-wide">IDEA ROULETTE</span>
                <span className="text-parchment/30 text-[10px] ml-auto">Select an action</span>
              </div>
              {rouletteSuggestions.map((suggestion, i) => (
                <button
                  key={i}
                  onClick={() => handleRouletteSelect(suggestion)}
                  disabled={isLoading}
                  className={`w-full text-left px-4 py-3 text-sm text-parchment/80 hover:text-parchment 
                    hover:bg-cyan-500/5 border-b border-parchment/5 last:border-b-0
                    disabled:opacity-50 transition-all duration-200
                    flex items-center gap-3`}
                >
                  <span className="text-cyan-400 font-mono text-xs w-5 flex-shrink-0">
                    {i + 1}.
                  </span>
                  <span className="font-serif">{suggestion}</span>
                </button>
              ))}
              <button
                onClick={() => setRouletteSuggestions(null)}
                className="w-full px-4 py-2 text-center text-xs text-parchment/30 hover:text-parchment/60 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Input area */}
        <div className="flex items-end gap-2 px-3 py-3 pb-safe">
          {/* Toggle button */}
          <button
            onClick={onToggleMode}
            disabled={isLoading}
            className="flex-shrink-0 p-2.5 rounded-lg
                       text-gold/50 hover:text-gold hover:bg-gold/5
                       border border-transparent hover:border-gold/20
                       disabled:opacity-30 disabled:cursor-not-allowed
                       transition-all duration-300"
            title={inputMode === "free-quill" ? "Switch to Action Wheel" : "Switch to Free Quill"}
          >
            {inputMode === "free-quill" ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
              </svg>
            )}
          </button>

          {/* 🎲 IdeaRoulette button */}
          <button
            onClick={handleRoulette}
            disabled={isRolling || isLoading || !characterId || !cellId}
            className="flex-shrink-0 p-2.5 rounded-lg
                       text-cyan-400/60 hover:text-cyan-400 hover:bg-cyan-500/10
                       border border-cyan-500/20 hover:border-cyan-500/40
                       disabled:opacity-30 disabled:cursor-not-allowed
                       transition-all duration-300 relative group"
            title="Idea Roulette™ — Roll 3 action suggestions"
          >
            {isRolling ? (
              <div className="w-5 h-5 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            ) : (
              <span className="text-lg leading-none">🎲</span>
            )}
            {/* Tooltip */}
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-ink-light border border-cyan-500/20 rounded text-[10px] text-cyan-400 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              Idea Roulette™
            </div>
          </button>

          {/* Text input (Free Quill mode) */}
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your action... (Enter to submit, Shift+Enter for new line)"
            disabled={isLoading}
            rows={1}
            maxLength={500}
            className="flex-1 bg-ink-light border border-gold/20 rounded-xl px-3 py-2.5
                       text-parchment text-sm placeholder:text-charcoal-light/40 font-serif
                       focus:outline-none focus:border-gold/50 focus:ring-1 focus:ring-gold/30
                       resize-none transition-colors duration-300
                       disabled:opacity-50 disabled:cursor-not-allowed
                       min-h-[44px] max-h-[120px]"
          />

          {/* Send button */}
          <button
            onClick={handleSubmit}
            disabled={!text.trim() || isLoading}
            className="flex-shrink-0 p-2.5 rounded-xl
                       bg-gold/10 border border-gold/30 text-gold
                       hover:bg-gold/20 hover:border-gold/50
                       active:bg-gold/30
                       disabled:opacity-20 disabled:cursor-not-allowed
                       transition-all duration-300"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-gold/30 border-t-gold rounded-full animate-spin" />
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}