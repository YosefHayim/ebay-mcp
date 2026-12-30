/** Makes up arguments that fit a tool's input schema, so a test can call every tool. */

export interface InputSchema {
  type?: string | undefined;
  enum?: unknown[] | undefined;
  const?: unknown;
  anyOf?: unknown[] | undefined;
  properties?: Record<string, InputSchema>;
  required?: string[];
  items?: InputSchema;
  minItems?: number;
  minimum?: number;
  format?: string;
}

function createSampleArgument(inputSchema: InputSchema): unknown {
  if (inputSchema.const != null) {
    return inputSchema.const;
  }

  if (inputSchema.enum != null) {
    return inputSchema.enum[0];
  }

  if (inputSchema.anyOf?.[0] != null) {
    return createSampleArgument(inputSchema.anyOf[0]);
  }

  switch (inputSchema.type) {
    case 'object':
      return createSampleArguments(inputSchema);
    case 'array':
      return createSampleList(inputSchema);
    case 'boolean':
      return true;
    case 'integer':
    case 'number':
      return Math.max(1, inputSchema.minimum ?? 1);
    default:
      return createSampleText(inputSchema);
  }
}

function createSampleText({ format }: InputSchema): string {
  if (format == 'uri') {
    return 'https://example.com/sample';
  }

  if (format == 'date-time') {
    return '2026-01-02T03:04:05.000Z';
  }

  return 'sample';
}

function createSampleList({ items, minItems }: InputSchema): unknown[] {
  if (items == null) {
    return [];
  }

  const sampleEntry = createSampleArgument(items);

  return Array.from({ length: minItems ?? 1 }).fill(sampleEntry);
}

/** Fills only the required arguments, which are enough to see which call a tool sends. */
export function createSampleArguments({
  properties = {},
  required = [],
}: InputSchema): Record<string, unknown> {
  const sampleArguments: Record<string, unknown> = {};

  for (const argumentName of required) {
    const argumentSchema = properties[argumentName];

    if (argumentSchema != null) {
      sampleArguments[argumentName] = createSampleArgument(argumentSchema);
    }
  }

  return sampleArguments;
}
