import { yaml } from "peisar-utils";

type DataProps = {
	/** All lines in the source document, in their original order. */
	lines: string[];
	/** Indices of metadata delimiter lines. */
	metaIndices: number[];
};

/** Parsed front matter and the remaining document content. */
export type MatterResult = {
	/** Text after the closing metadata delimiter. */
	content: string;
	/** Metadata text exactly as written between the delimiters. */
	rawData?: string;
	/** Metadata converted from YAML into a key/value record. */
	data?: Record<string, any>;
};

/**
 * Records the position of a line that starts with a metadata delimiter.
 *
 * This function is used as an `Array.reduce` callback. Callers should pass
 * the array of previously found indices as `mem`.
 *
 * @param mem - Indices collected by previous reduce iterations.
 * @param item - The source line being inspected.
 * @param i - The source line's index.
 * @returns The same index array, with `i` appended when a delimiter is found.
 */
function findMetaIndices(mem: number[], item: string, i: number): number[] {
	if (/^---/.test(item)) {
		mem.push(i);
	}

	return mem;
}

/**
 * Parses YAML metadata between the first two delimiter lines.
 *
 * When fewer than two delimiters are present, or when parsing produces no
 * value, an empty object is returned.
 *
 * @param linesProps - Source lines and their metadata delimiter indices.
 * @returns Parsed metadata, or an empty object when metadata is unavailable.
 */
function getData(linesProps: DataProps): Record<string, any> {
	const { lines, metaIndices } = linesProps;
	if (metaIndices.length >= 2) {
		const dat = lines.slice((metaIndices[0] as number) + 1, metaIndices[1]);
		const data = yaml.yamlParser(dat.join("\n"));
		return data ?? {};
	}
	return {};
}

/**
 * Gets document content after the closing metadata delimiter.
 *
 * @param linesProps - Source lines and their metadata delimiter indices.
 * @returns The content text, or all source lines if metadata has no pair.
 */
function getContent(linesProps: DataProps): string {
	const { lines, metaIndices } = linesProps;
	return metaIndices.length >= 2
		? lines.slice((metaIndices[1] as number) + 1).join("\n")
		: lines.join("\n");
}

/**
 * Gets the original YAML text without the metadata delimiter lines.
 *
 * @param linesProps - Source lines and their metadata delimiter indices.
 * @returns The raw metadata text, or an empty string if metadata is unavailable.
 */
function getRawData(linesProps: DataProps): string {
	const { lines, metaIndices } = linesProps;
	return metaIndices.length >= 2
		? lines.slice((metaIndices[0] as number) + 1, metaIndices[1]).join("\n")
		: "";
}

/**
 * Splits a document into YAML front matter and body content.
 *
 * Front matter starts with a line beginning `---`, ends at the next such line,
 * and is parsed as YAML. The body is all text after the closing delimiter.
 *
 * @param rawContent - Complete source document.
 * @returns Parsed metadata, raw metadata text, and body content.
 *
 * @example
 * ```ts
 * const result = matter("---\ntitle: Hello\n---\nBody text");
 * // result.data = { title: "Hello" }
 * // result.rawData = "title: Hello"
 * // result.content = "Body text"
 * ```
 */
function matter(rawContent: string): MatterResult {
	const lines = rawContent.split("\n");
	const metaIndices = lines.reduce(findMetaIndices, []);
	const data = getData({ lines, metaIndices });
	const content = getContent({ lines, metaIndices });
	const rawData = getRawData({ lines, metaIndices });
	return { data, rawData, content };
}

export { matter };
