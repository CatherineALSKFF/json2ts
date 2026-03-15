# json2ts

A fast, dependency-free JSON to TypeScript converter. Paste JSON on the left, get clean TypeScript interfaces on the right.

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- **Live conversion** — TypeScript output updates as you type
- **Nested objects** — Generates separate named interfaces for nested structures
- **Array detection** — Handles homogeneous, heterogeneous, and empty arrays
- **Null handling** — Produces `Type | null` union types automatically
- **Optional fields** — Detects inconsistent keys across objects in arrays and marks them with `?`
- **Custom root name** — Rename the root interface from the header
- **Copy to clipboard** — One-click copy for the generated TypeScript
- **Dark UI** — Clean, minimal dark theme built with Tailwind CSS

## Tech Stack

- [Next.js 14](https://nextjs.org/) with App Router
- [TypeScript](https://www.typescriptlang.org/) in strict mode
- [Tailwind CSS](https://tailwindcss.com/) for styling
- Zero external dependencies for the conversion logic

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
git clone https://github.com/CatherineALSKFF/json2ts.git
cd json2ts
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout with metadata and fonts
│   ├── page.tsx            # Main page with split-view editor
│   └── globals.css         # Global styles and dark theme
├── components/
│   ├── header.tsx          # App header with root name input
│   ├── json-input.tsx      # JSON textarea with error display
│   └── ts-output.tsx       # TypeScript output with copy button
└── lib/
    └── json-to-ts.ts       # Pure conversion logic (no dependencies)
```

## How the Converter Works

The conversion engine (`src/lib/json-to-ts.ts`) is a single pure function with no external dependencies:

1. **Type detection** — Identifies primitives, objects, arrays, and null values
2. **Object mapping** — Creates an `interface` for each object, with recursion for nested structures
3. **Array merging** — When an array contains objects, all shapes are merged into one interface with optional fields for keys that don't appear in every element
4. **Name generation** — Interface names are derived from property keys (PascalCased) with automatic deduplication
5. **Null unions** — Any `null` value produces a `| null` union type

## Example

Input:
```json
{
  "user": {
    "name": "Catherina",
    "posts": [
      { "title": "Hello", "draft": true },
      { "title": "World", "views": 100 }
    ]
  }
}
```

Output:
```typescript
interface Root {
  user: User;
}

interface User {
  name: string;
  posts: Post[];
}

interface Post {
  title: string;
  draft?: boolean;
  views?: number;
}
```

## License

MIT
