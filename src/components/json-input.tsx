"use client";

interface JsonInputProps {
  value: string;
  onChange: (value: string) => void;
  error: string | null;
}

export function JsonInput({ value, onChange, error }: JsonInputProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          JSON Input
        </span>
        {error && (
          <span className="max-w-[60%] truncate text-xs text-red-400">
            {error}
          </span>
        )}
      </div>
      <div className="relative flex-1">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder='Paste your JSON here...\n\n{\n  "name": "John",\n  "age": 30\n}'
          spellCheck={false}
          className={`h-full w-full resize-none bg-zinc-950 p-4 text-sm leading-relaxed text-zinc-300 placeholder-zinc-700 outline-none ${
            error ? "ring-1 ring-inset ring-red-500/30" : ""
          }`}
        />
      </div>
    </div>
  );
}
