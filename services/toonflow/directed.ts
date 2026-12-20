import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { readFile, writeFile, lstat, link, unlink } from "node:fs/promises";
import { prepareVoice } from "../aidrama/wav.ts";

const exec = promisify(execFile);
const planner = fileURLToPath(new URL("../vimax/plan.py", import.meta.url));
type Shot = { clip: number; camera: number; dialogue: boolean };

async function checkFile(file: string, max = Infinity) {
  const info = await lstat(file);
  if (!info.isFile() || info.size > max) throw Error("invalid local input");
}
export async function publish(file: string, bytes: Buffer) {
  const temp = file + "." + randomUUID();
  await writeFile(temp, bytes, { flag: "wx" });
  try {
    await link(temp, file);
  } catch (e: any) {
    if (e.code !== "EEXIST") throw e;
    await checkFile(file, bytes.length);
    if (!bytes.equals(await readFile(file)))
      throw Error("immutable artifact conflict");
  } finally {
    await unlink(temp);
  }
}

export async function plan(dir: string, clips: string) {
  await checkFile(join(dir, "shots.json"), 65536);
  const { stdout } = await exec("python3", ["-I", planner, clips], {
    cwd: dir,
    timeout: 10000,
  });
  await publish(join(dir, "plan.json"), Buffer.from(stdout));
}

export async function readPlan(dir: string, count: number): Promise<Shot[]> {
  const file = join(dir, "plan.json");
  await checkFile(file, 65536);
  const { shots } = JSON.parse(await readFile(file, "utf8"));
  if (
    !Array.isArray(shots) ||
    shots.length !== count ||
    shots.some(
      (s) =>
        !Number.isInteger(s.clip) ||
        s.clip < 0 ||
        s.clip >= count ||
        typeof s.dialogue !== "boolean",
    ) ||
    new Set(shots.map((s) => s.clip)).size !== count
  )
    throw Error("invalid plan");
  return shots;
}

export async function dialogue(dir: string, clips: string) {
  for (const { clip, dialogue } of await readPlan(dir, Number(clips))) {
    if (!dialogue) continue;
    const video = join(dir, clip + ".mp4"),
      wav = join(dir, clip + ".wav");
    await checkFile(video);
    await checkFile(wav, 24 * 1024 * 1024);
    const { stdout } = await exec(
      "ffprobe",
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-f",
        "mov",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=duration",
        "-of",
        "csv=p=0",
        video,
      ],
      { timeout: 15000 },
    );
    const voice = prepareVoice(
      await readFile(wav),
      Math.round(Number(stdout) * 1000),
    );
    await publish(join(dir, clip + ".voice.wav"), voice);
  }
}
