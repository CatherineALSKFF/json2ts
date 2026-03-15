/**
 * Converts a parsed JSON value into TypeScript interface definitions.
 *
 * Handles nested objects, arrays (homogeneous, heterogeneous, empty),
 * null unions, and optional fields detected across inconsistent object
 * shapes inside arrays.
 */

// ---------------------------------------------------------------------------
// Types used internally during conversion
// ---------------------------------------------------------------------------

interface InterfaceEntry {
  name: string;
  fields: Map<string, FieldInfo>;
}

interface FieldInfo {
  types: Set<string>;
  optional: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** PascalCase a string: "foo_bar" | "foo-bar" | "fooBar" → "FooBar" */
function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .replace(/(?:^|\s)\S/g, (c) => c.toUpperCase())
    .replace(/\s+/g, "");
}

/** Return a safe TypeScript identifier for an interface name. */
function safeName(raw: string): string {
  const pascal = toPascalCase(raw);
  // Ensure it starts with an uppercase letter
  if (!pascal || !/^[A-Z]/.test(pascal)) {
    return "I" + pascal;
  }
  return pascal;
}

/**
 * Check whether a property key is a valid JS identifier so we can
 * decide if it needs quoting in the interface output.
 */
function needsQuotes(key: string): boolean {
  return !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key);
}

// ---------------------------------------------------------------------------
// Core converter class
// ---------------------------------------------------------------------------

class JsonToTsConverter {
  private interfaces: InterfaceEntry[] = [];
  private nameCounters = new Map<string, number>();

  /**
   * Allocate a unique interface name. If "User" is already taken we
   * yield "User2", "User3", etc.
   */
  private allocateName(desired: string): string {
    const base = safeName(desired);
    const count = this.nameCounters.get(base) ?? 0;
    this.nameCounters.set(base, count + 1);
    return count === 0 ? base : `${base}${count + 1}`;
  }

  // -----------------------------------------------------------------------
  // Public entry point
  // -----------------------------------------------------------------------

  convert(value: unknown, rootName: string): string {
    const rootType = this.resolveType(value, rootName);

    if (this.interfaces.length === 0) {
      // Primitive or simple array — just emit a type alias
      return `type ${safeName(rootName)} = ${rootType};\n`;
    }

    // Build output: interfaces in the order they were created (root first)
    const lines: string[] = [];
    for (const entry of this.interfaces) {
      lines.push(this.renderInterface(entry));
      lines.push("");
    }

    // If the root type is not the name of the first interface (e.g. it's
    // an array of interfaces), emit a type alias at the top.
    const rootInterfaceName = this.interfaces[0].name;
    if (rootType !== rootInterfaceName) {
      return `type ${safeName(rootName)} = ${rootType};\n\n${lines.join("\n").trimEnd()}\n`;
    }

    return lines.join("\n").trimEnd() + "\n";
  }

  // -----------------------------------------------------------------------
  // Type resolution — recursively walks the JSON value
  // -----------------------------------------------------------------------

  private resolveType(value: unknown, hint: string): string {
    if (value === null) return "null";
    if (value === undefined) return "undefined";

    switch (typeof value) {
      case "string":
        return "string";
      case "number":
        return "number";
      case "boolean":
        return "boolean";
      default:
        break;
    }

    if (Array.isArray(value)) {
      return this.resolveArrayType(value, hint);
    }

    if (typeof value === "object") {
      return this.resolveObjectType(value as Record<string, unknown>, hint);
    }

    return "unknown";
  }

  // -----------------------------------------------------------------------
  // Object handling
  // -----------------------------------------------------------------------

  private resolveObjectType(
    obj: Record<string, unknown>,
    hint: string
  ): string {
    const name = this.allocateName(hint);
    const fields = new Map<string, FieldInfo>();

    for (const [key, val] of Object.entries(obj)) {
      const childHint = toPascalCase(key) || "Value";
      const tsType = this.resolveType(val, childHint);

      if (val === null) {
        // For null values, the actual type is unknown but we mark it as nullable
        fields.set(key, {
          types: new Set([`${tsType}`]),
          optional: false,
        });
      } else {
        fields.set(key, {
          types: new Set([tsType]),
          optional: false,
        });
      }
    }

    this.interfaces.push({ name, fields });
    return name;
  }

  // -----------------------------------------------------------------------
  // Array handling
  // -----------------------------------------------------------------------

  private resolveArrayType(arr: unknown[], hint: string): string {
    if (arr.length === 0) return "unknown[]";

    // Collect the TS type string for every element
    const elementTypes = new Set<string>();
    // For arrays of objects we need to merge their shapes
    const objectItems: Record<string, unknown>[] = [];

    for (const item of arr) {
      if (item !== null && typeof item === "object" && !Array.isArray(item)) {
        objectItems.push(item as Record<string, unknown>);
      } else {
        const t = this.resolveType(item, this.singularize(hint));
        elementTypes.add(t);
      }
    }

    // If we have object items, merge them into a single interface
    if (objectItems.length > 0) {
      const mergedType = this.mergeObjectArray(
        objectItems,
        this.singularize(hint)
      );
      elementTypes.add(mergedType);
    }

    if (elementTypes.size === 1) {
      const single = [...elementTypes][0];
      return `${this.wrapIfUnion(single)}[]`;
    }

    // Heterogeneous array → union
    const union = [...elementTypes].sort().join(" | ");
    return `(${union})[]`;
  }

  /**
   * Merge multiple objects (from the same array) into one interface,
   * marking fields that don't appear in every object as optional.
   */
  private mergeObjectArray(
    objects: Record<string, unknown>[],
    hint: string
  ): string {
    const name = this.allocateName(hint);
    const fieldMap = new Map<string, FieldInfo>();
    const totalCount = objects.length;

    // First pass: collect all keys and their types across every object
    const keyCounts = new Map<string, number>();

    for (const obj of objects) {
      for (const [key, val] of Object.entries(obj)) {
        keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);

        const childHint = toPascalCase(key) || "Value";

        if (!fieldMap.has(key)) {
          fieldMap.set(key, { types: new Set(), optional: false });
        }

        const info = fieldMap.get(key)!;

        if (val === null) {
          info.types.add("null");
        } else if (
          typeof val === "object" &&
          !Array.isArray(val)
        ) {
          // Nested object inside an array element — we need to handle
          // this carefully. For simplicity we resolve each and let
          // deduplication happen via name allocation.
          const nestedType = this.resolveType(val, childHint);
          info.types.add(nestedType);
        } else {
          const t = this.resolveType(val, childHint);
          info.types.add(t);
        }
      }
    }

    // Second pass: mark fields not present in every object as optional
    for (const [key, count] of keyCounts.entries()) {
      if (count < totalCount) {
        fieldMap.get(key)!.optional = true;
      }
    }

    this.interfaces.push({ name, fields: fieldMap });
    return name;
  }

  // -----------------------------------------------------------------------
  // Rendering
  // -----------------------------------------------------------------------

  private renderInterface(entry: InterfaceEntry): string {
    const lines: string[] = [];
    lines.push(`interface ${entry.name} {`);

    for (const [key, info] of entry.fields) {
      const quoted = needsQuotes(key) ? `"${key}"` : key;
      const opt = info.optional ? "?" : "";
      const typeStr = this.renderFieldType(info);
      lines.push(`  ${quoted}${opt}: ${typeStr};`);
    }

    lines.push("}");
    return lines.join("\n");
  }

  private renderFieldType(info: FieldInfo): string {
    const types = [...info.types];

    if (types.length === 1) return types[0];

    // Sort for deterministic output, but keep "null" last for readability
    const nonNull = types.filter((t) => t !== "null").sort();
    const hasNull = types.includes("null");

    const parts = [...nonNull, ...(hasNull ? ["null"] : [])];
    return parts.join(" | ");
  }

  // -----------------------------------------------------------------------
  // Utilities
  // -----------------------------------------------------------------------

  /** Naively singularize a name: "Users" → "User", "items" → "item" */
  private singularize(name: string): string {
    if (name.endsWith("ies")) {
      return name.slice(0, -3) + "y";
    }
    if (name.endsWith("ses") || name.endsWith("xes") || name.endsWith("zes")) {
      return name.slice(0, -2);
    }
    if (name.endsWith("s") && !name.endsWith("ss")) {
      return name.slice(0, -1);
    }
    return name + "Item";
  }

  /**
   * If the type string contains a union (` | `) we need to wrap it in
   * parens before appending `[]`.
   */
  private wrapIfUnion(type: string): string {
    return type.includes(" | ") ? `(${type})` : type;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Convert a JSON value to TypeScript interface definitions.
 *
 * @param json  - The parsed JSON value (object, array, or primitive).
 * @param rootName - Name for the root type / interface. Defaults to "Root".
 * @returns A string containing TypeScript type definitions.
 */
export function jsonToTs(json: unknown, rootName: string = "Root"): string {
  const converter = new JsonToTsConverter();
  return converter.convert(json, rootName);
}
