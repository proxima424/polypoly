"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { CommandBar } from "@/components/terminal/CommandBar";
import { ModuleNav } from "@/components/terminal/ModuleNav";
import { StatusBar } from "@/components/terminal/StatusBar";
import { DashboardHome } from "@/components/modules/DashboardHome";
import { TraderModule } from "@/components/modules/TraderModule";
import { MicroModule } from "@/components/modules/MicroModule";
import { PredModule } from "@/components/modules/PredModule";
import { CompModule } from "@/components/modules/CompModule";
import { MacroModule } from "@/components/modules/MacroModule";
import { BehavModule } from "@/components/modules/BehavModule";
import { SearchResults } from "@/components/modules/SearchResults";

const MODULES = [
  { code: "HOME", name: "Dashboard", shortcut: "0" },
  { code: "TRADER", name: "Trader Analytics", shortcut: "1" },
  { code: "MICRO", name: "Microstructure", shortcut: "2" },
  { code: "PRED", name: "Predictive Power", shortcut: "3" },
  { code: "COMP", name: "Platform Compare", shortcut: "4" },
  { code: "MACRO", name: "Macro Trends", shortcut: "5" },
  { code: "BEHAV", name: "Behavioral", shortcut: "6" },
] as const;

type ModuleCode = (typeof MODULES)[number]["code"] | "SEARCH";

export default function Terminal() {
  const [activeModule, setActiveModule] = useState<ModuleCode>("HOME");
  const [searchQuery, setSearchQuery] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const commandBarRef = useRef<HTMLInputElement>(null);

  const handleCommand = useCallback((command: string) => {
    const cmd = command.trim().toUpperCase();
    setCommandHistory((prev) => [...prev.slice(-50), command]);

    // Module navigation
    const moduleMatch = MODULES.find(
      (m) => m.code === cmd || cmd.startsWith(m.code + " ")
    );
    if (moduleMatch) {
      setActiveModule(moduleMatch.code);
      return;
    }

    // Search
    if (cmd.startsWith("SEARCH ") || cmd.startsWith("/")) {
      const query = cmd.startsWith("/") ? command.slice(1) : command.slice(7);
      setSearchQuery(query.trim());
      setActiveModule("SEARCH");
      return;
    }

    // Shortcuts
    if (cmd === "H" || cmd === "HOME") {
      setActiveModule("HOME");
    }
  }, []);

  // Keyboard shortcuts: Ctrl+number for modules
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key >= "0" && e.key <= "6") {
        e.preventDefault();
        const mod = MODULES.find((m) => m.shortcut === e.key);
        if (mod) setActiveModule(mod.code);
      }
      // Ctrl+K to focus command bar
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault();
        commandBarRef.current?.focus();
      }
      // Escape to go home
      if (e.key === "Escape") {
        setActiveModule("HOME");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const renderModule = () => {
    switch (activeModule) {
      case "HOME":
        return <DashboardHome onNavigate={setActiveModule} />;
      case "TRADER":
        return <TraderModule />;
      case "MICRO":
        return <MicroModule />;
      case "PRED":
        return <PredModule />;
      case "COMP":
        return <CompModule />;
      case "MACRO":
        return <MacroModule />;
      case "BEHAV":
        return <BehavModule />;
      case "SEARCH":
        return <SearchResults query={searchQuery} />;
      default:
        return <DashboardHome onNavigate={setActiveModule} />;
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Top: Command Bar */}
      <CommandBar
        ref={commandBarRef}
        onCommand={handleCommand}
        activeModule={activeModule}
      />

      {/* Module Navigation */}
      <ModuleNav
        modules={MODULES}
        active={activeModule}
        onSelect={(code) => setActiveModule(code as ModuleCode)}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-3">{renderModule()}</main>

      {/* Bottom: Status Bar */}
      <StatusBar activeModule={activeModule} />
    </div>
  );
}
