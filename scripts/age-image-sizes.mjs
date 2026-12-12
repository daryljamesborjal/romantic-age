import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imagesRoot = path.join(projectRoot, "public", "images", "age");
const outputFile = path.join(projectRoot, "src", "data", "age-image-sizes.js");
const jpegExtensions = new Set([".jpg", ".jpeg"]);
const sofMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

async function listImages(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	const files = await Promise.all(entries.map(async (entry) => {
		const fullPath = path.join(directory, entry.name);
		return entry.isDirectory() ? listImages(fullPath) : jpegExtensions.has(path.extname(entry.name).toLowerCase()) ? [fullPath] : [];
	}));
	return files.flat();
}

function readJpegSize(buffer, filePath) {
	if (buffer.toString("hex", 0, 8) === "89504e470d0a1a0a" && buffer.toString("ascii", 12, 16) === "IHDR") {
		return { w: buffer.readUInt32BE(16), h: buffer.readUInt32BE(20) };
	}
	if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
		const chunk = buffer.toString("ascii", 12, 16);
		if (chunk === "VP8X") return { w: 1 + buffer.readUIntLE(24, 3), h: 1 + buffer.readUIntLE(27, 3) };
		if (chunk === "VP8 " && buffer[23] === 0x9d && buffer[24] === 0x01 && buffer[25] === 0x2a) {
			return { w: buffer.readUInt16LE(26) & 0x3fff, h: buffer.readUInt16LE(28) & 0x3fff };
		}
		if (chunk === "VP8L" && buffer[20] === 0x2f) {
			return { w: 1 + (((buffer[22] & 0x3f) << 8) | buffer[21]), h: 1 + (((buffer[23] & 0x0f) << 10) | (buffer[22] << 2) | ((buffer[21] & 0xc0) >> 6)) };
		}
		throw new Error(`WebP dimensions not found: ${filePath}`);
	}
	if (buffer[0] !== 0xff || buffer[1] !== 0xd8) throw new Error(`Unsupported image header: ${filePath}`);
	let offset = 2;
	while (offset < buffer.length) {
		if (buffer[offset] !== 0xff) { offset += 1; continue; }
		while (buffer[offset] === 0xff) offset += 1;
		const marker = buffer[offset++];
		if (marker === 0xd9 || marker === 0xda) break;
		if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
		const segmentLength = buffer.readUInt16BE(offset);
		if (sofMarkers.has(marker)) return { h: buffer.readUInt16BE(offset + 3), w: buffer.readUInt16BE(offset + 5) };
		offset += segmentLength;
	}
	throw new Error(`JPEG dimensions not found: ${filePath}`);
}

const files = (await listImages(imagesRoot)).sort();
const imageSizes = {};
for (const filePath of files) {
	const key = `/${path.relative(path.join(projectRoot, "public"), filePath).split(path.sep).join("/")}`;
	imageSizes[key] = readJpegSize(await readFile(filePath), filePath);
}
await writeFile(outputFile, `export const ageImageSizes = ${JSON.stringify(imageSizes, null, 2)};\n`);
console.table(Object.entries(imageSizes).map(([src, { w, h }]) => ({ src, w, h })));
