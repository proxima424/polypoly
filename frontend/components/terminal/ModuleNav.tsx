"use client";

interface Module {
  code: string;
  name: string;
  shortcut: string;
}

interface ModuleNavProps {
  modules: readonly Module[];
  active: string;
  onSelect: (code: string) => void;
}

const MODULE_COLORS: Record<string, string> = {
  HOME: "text-terminal-text",
  TRADER: "text-terminal-green",
  MICRO: "text-terminal-blue",
  PRED: "text-terminal-cyan",
  COMP: "text-terminal-purple",
  MACRO: "text-terminal-orange",
  BEHAV: "text-terminal-red",
};

export function ModuleNav({ modules, active, onSelect }: ModuleNavProps) {
  return (
    <nav className="bg-terminal-surface border-b border-terminal-border px-2 py-0.5 flex items-center gap-0.5 overflow-x-auto">
      {modules.map((mod) => {
        const isActive = active === mod.code;
        const color = MODULE_COLORS[mod.code] || "text-terminal-text";

        return (
          <button
            key={mod.code}
            onClick={() => onSelect(mod.code)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs
              transition-colors duration-100 whitespace-nowrap
              ${
                isActive
                  ? `bg-terminal-border/80 ${color} font-semibold`
                  : `text-terminal-muted hover:text-terminal-text hover:bg-terminal-border/40`
              }
            `}
          >
            <span className="text-xxs text-terminal-dim">{mod.shortcut}</span>
            <span>{mod.code}</span>
            {isActive && (
              <span className="text-xxs text-terminal-dim hidden sm:inline">
                {mod.name}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
