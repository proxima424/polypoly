"use client";

import { forwardRef, useState, useCallback, KeyboardEvent } from "react";

interface CommandBarProps {
  onCommand: (command: string) => void;
  activeModule: string;
}

export const CommandBar = forwardRef<HTMLInputElement, CommandBarProps>(
  function CommandBar({ onCommand, activeModule }, ref) {
    const [value, setValue] = useState("");
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);

    const handleKeyDown = useCallback(
      (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && value.trim()) {
          onCommand(value.trim());
          setHistory((prev) => [...prev, value.trim()]);
          setValue("");
          setHistoryIndex(-1);
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          const newIndex = historyIndex + 1;
          if (newIndex < history.length) {
            setHistoryIndex(newIndex);
            setValue(history[history.length - 1 - newIndex]);
          }
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          const newIndex = historyIndex - 1;
          if (newIndex >= 0) {
            setHistoryIndex(newIndex);
            setValue(history[history.length - 1 - newIndex]);
          } else {
            setHistoryIndex(-1);
            setValue("");
          }
        }
      },
      [value, history, historyIndex, onCommand]
    );

    return (
      <div className="bg-terminal-command border-b border-terminal-border flex items-center px-4 py-2 gap-3">
        {/* Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2 h-2 rounded-full bg-terminal-green animate-pulse" />
          <span className="font-mono text-terminal-green font-bold text-sm tracking-wider">
            PREDICTTERM
          </span>
        </div>

        {/* Separator */}
        <div className="w-px h-5 bg-terminal-border" />

        {/* Active module indicator */}
        <span className="font-mono text-terminal-orange text-xs tracking-wider shrink-0">
          {activeModule}
        </span>

        {/* Separator */}
        <div className="w-px h-5 bg-terminal-border" />

        {/* Command input */}
        <div className="flex-1 flex items-center">
          <span className="font-mono text-terminal-green mr-2 text-sm">
            {">"}{" "}
          </span>
          <input
            ref={ref}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type command... (TRADER, MICRO, PRED, COMP, MACRO, BEHAV, /search)"
            className="flex-1 bg-transparent font-mono text-terminal-green text-sm
              outline-none placeholder:text-terminal-dim caret-terminal-green"
            autoFocus
            spellCheck={false}
          />
        </div>

        {/* Keyboard shortcut hint */}
        <div className="shrink-0 flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 text-xxs font-mono bg-terminal-surface border border-terminal-border rounded text-terminal-dim">
            Ctrl+K
          </kbd>
        </div>
      </div>
    );
  }
);
