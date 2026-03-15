"use client";

interface HeaderProps {
  rootName: string;
  onRootNameChange: (name: string) => void;
}

export function Header({ rootName, onRootNameChange }: HeaderProps) {
  return (
    <header className="border-b border-zinc-800 bg-zinc-950">
      <div className="mx-auto flex max-w-screen-2xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            json2ts
          </h1>
          <span className="hidden text-sm text-zinc-500 sm:inline">
            JSON to TypeScript converter
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="root-name"
            className="text-sm text-zinc-400"
          >
            Root name:
          </label>
          <input
            id="root-name"
            type="text"
            value={rootName}
            onChange={(e) => onRootNameChange(e.target.value)}
            placeholder="Root"
            spellCheck={false}
            className="h-8 w-36 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition-colors focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
          />
        </div>
      </div>
    </header>
  );
}
