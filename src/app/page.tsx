"use client";

import { useState, useMemo } from "react";
import { Header } from "@/components/header";
import { JsonInput } from "@/components/json-input";
import { TsOutput } from "@/components/ts-output";
import { jsonToTs } from "@/lib/json-to-ts";

const EXAMPLE_JSON = `{
  "id": 1,
  "name": "Catherina",
  "email": "hello@example.com",
  "isActive": true,
  "address": {
    "street": "123 Main St",
    "city": "Beirut",
    "country": "Lebanon"
  },
  "roles": ["admin", "editor"],
  "posts": [
    {
      "title": "Hello World",
      "published": true,
      "tags": ["intro", "welcome"]
    },
    {
      "title": "Second Post",
      "published": false,
      "views": 42
    }
  ]
}`;

export default function Home() {
  const [jsonInput, setJsonInput] = useState(EXAMPLE_JSON);
  const [rootName, setRootName] = useState("Root");

  const { output, error } = useMemo(() => {
    const trimmed = jsonInput.trim();
    if (!trimmed) {
      return { output: "", error: null };
    }

    try {
      const parsed = JSON.parse(trimmed);
      const name = rootName.trim() || "Root";
      return { output: jsonToTs(parsed, name), error: null };
    } catch (e) {
      const message =
        e instanceof SyntaxError
          ? e.message.replace("JSON.parse: ", "")
          : "Invalid JSON";
      return { output: "", error: message };
    }
  }, [jsonInput, rootName]);

  return (
    <div className="flex h-screen flex-col bg-zinc-950">
      <Header rootName={rootName} onRootNameChange={setRootName} />

      <main className="flex flex-1 overflow-hidden">
        {/* Left panel — JSON input */}
        <div className="flex w-1/2 flex-col border-r border-zinc-800">
          <JsonInput
            value={jsonInput}
            onChange={setJsonInput}
            error={error}
          />
        </div>

        {/* Right panel — TypeScript output */}
        <div className="flex w-1/2 flex-col bg-zinc-900/50">
          <TsOutput value={output} />
        </div>
      </main>

      <footer className="border-t border-zinc-800 px-4 py-2 text-center text-xs text-zinc-600">
        Built by{" "}
        <a
          href="https://github.com/CatherineALSKFF"
          target="_blank"
          rel="noopener noreferrer"
          className="text-zinc-500 underline decoration-zinc-700 hover:text-zinc-400"
        >
          Catherina Al Skaff
        </a>
        {" "}&middot;{" "}
        <a
          href="https://github.com/CatherineALSKFF/json2ts"
          target="_blank"
          rel="noopener noreferrer"
          className="text-zinc-500 underline decoration-zinc-700 hover:text-zinc-400"
        >
          Source on GitHub
        </a>
      </footer>
    </div>
  );
}
