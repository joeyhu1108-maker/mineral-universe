import { readFile, rename, stat, writeFile } from "node:fs/promises";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const PRIVATE_CHUNKS = new Set(["tEXt", "zTXt", "iTXt", "eXIf"]);

for (const path of process.argv.slice(2)) {
  const input = await readFile(path);
  if (!input.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error(`${path}: not a PNG`);
  }

  const chunks = [input.subarray(0, 8)];
  const removed = [];
  let offset = 8;
  let sawEnd = false;

  while (offset < input.length) {
    const length = input.readUInt32BE(offset);
    const end = offset + length + 12;
    if (end > input.length) throw new Error(`${path}: truncated PNG chunk`);

    const type = input.toString("ascii", offset + 4, offset + 8);
    if (PRIVATE_CHUNKS.has(type)) {
      removed.push(type);
    } else {
      chunks.push(input.subarray(offset, end));
    }

    offset = end;
    if (type === "IEND") {
      sawEnd = true;
      break;
    }
  }

  if (!sawEnd) throw new Error(`${path}: missing IEND`);

  const mode = (await stat(path)).mode;
  const temporaryPath = `${path}.metadata-clean.tmp`;
  await writeFile(temporaryPath, Buffer.concat(chunks), { mode });
  await rename(temporaryPath, path);
  process.stdout.write(
    `${path}\tremoved=${removed.length}\ttypes=${[...new Set(removed)].join(",")}\n`,
  );
}
