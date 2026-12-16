import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { deserialize, serialize } from "node:v8";
import { crc32 } from "node:zlib";

const MAGIC = Buffer.from("SCCH"); // "Site Cache"
const HEADER_SIZE = 16;
const SCHEMA_VERSION = 1; // Bump this when your data structure changes

// Extract major V8 version number (e.g., "12.4.254.21" -> 12)
const V8_MAJOR =
	Number.parseInt(process.versions.v8.split(".")[0] as string, 10) || 0;

/**
 * Atomically writes site data with a binary validation header.
 */
async function writeSiteCache(filePath: string, data: any) {
	await mkdir(dirname(filePath), { recursive: true });

	const payload = serialize(data);
	const checksum = crc32(payload);

	// Build 16-byte header
	const header = Buffer.alloc(HEADER_SIZE);
	MAGIC.copy(header, 0); // Bytes 0–3: Magic
	header.writeUInt16LE(SCHEMA_VERSION, 4); // Bytes 4–5: Schema version
	header.writeUInt16LE(V8_MAJOR, 6); // Bytes 6–7: V8 major version
	header.writeUInt32LE(checksum, 8); // Bytes 8–11: CRC32 checksum

	const finalBuffer = Buffer.concat([header, payload]);

	// Write to a unique temp file in the same directory (required for atomic rename)
	const tmpPath = `${filePath}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;

	try {
		await writeFile(tmpPath, finalBuffer);
		await rename(tmpPath, filePath); // Atomic swap on POSIX & Windows
	} catch (err) {
		// Clean up orphaned temp file if write or rename fails
		await unlink(tmpPath).catch(() => {});
		throw err;
	}
}

/**
 * Reads and validates the binary cache. Returns `null` on cache miss or corruption.
 */
async function readSiteCache(filePath: string) {
	let fileBuffer: Buffer;
	try {
		fileBuffer = await readFile(filePath);
	} catch (err) {
		if (
			err !== null &&
			typeof err === "object" &&
			"code" in err &&
			err.code === "ENOENT"
		)
			return null; // Cache miss
		throw err;
	}

	// 1. Check minimum header length
	if (fileBuffer.length < HEADER_SIZE) {
		await invalidateCache(filePath);
		return null;
	}

	// 2. Validate magic bytes, schema version, and V8 version
	const magic = fileBuffer.subarray(0, 4);
	const schemaVersion = fileBuffer.readUInt16LE(4);
	const v8Major = fileBuffer.readUInt16LE(6);
	const expectedChecksum = fileBuffer.readUInt32LE(8);

	if (
		!magic.equals(MAGIC) ||
		schemaVersion !== SCHEMA_VERSION ||
		v8Major !== V8_MAJOR
	) {
		await invalidateCache(filePath);
		return null;
	}

	// 3. Verify CRC32 checksum before calling deserialize()
	const payload = fileBuffer.subarray(HEADER_SIZE);
	if (crc32(payload) !== expectedChecksum) {
		await invalidateCache(filePath);
		return null;
	}

	// 4. Deserialize safely
	try {
		return deserialize(payload);
	} catch {
		await invalidateCache(filePath);
		return null;
	}
}

async function invalidateCache(filePath: string) {
	await unlink(filePath).catch(() => {});
}

export { readSiteCache, writeSiteCache };
