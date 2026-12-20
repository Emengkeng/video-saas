import { readPlan } from "./directed.ts";
// Adapted from Toonflow videoTimeline.ts and videoToolJob.ts. See LICENSE.toonflow.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { link, lstat, realpath, unlink } from "node:fs/promises";
import { join } from "node:path";
import { createReadStream } from "node:fs";
import { createHash, randomUUID } from "node:crypto";

const execute = promisify(execFile);
export function valid(tenant: string, job: string, clips: string) {
  const id = /^[A-Za-z0-9_-]{1,64}$/;
  return (
    id.test(tenant) &&
    id.test(job) &&
    /^[1-9][0-9]?$/.test(clips) &&
    Number(clips) <= 75
  );
}
export function fitSize(width: number, height: number) {
  return `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1`;
}
function audioClip(
  index: number,
  duration: number,
  hasAudio: boolean,
  output: number,
) {
  const input = hasAudio
    ? `[${index}:a:0]aresample=48000,aformat=channel_layouts=stereo,apad`
    : "anullsrc=r=48000:cl=stereo";
  return `${input},atrim=duration=${duration},asetpts=PTS-STARTPTS[a${output}]`;
}

async function digest(file: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

// Only trusted, immutable local MP4 inputs. Keep all filenames server-derived.
export async function assemble(
  root: string,
  tenant: string,
  job: string,
  clips: string,
  directed = false,
) {
  if (!valid(tenant, job, clips)) throw Error("invalid request");
  const dir = join(await realpath(root), tenant, job);
  if ((await realpath(dir)) !== dir) throw Error("unexpected directory");
  const shots = directed ? await readPlan(dir, Number(clips)) : null;
  let index = 0;
  const args: string[] = [];
  const graph: string[] = [];
  const order: string[] = [];
  let width = 0,
    height = 0;
  const input = ["-protocol_whitelist", "file", "-f", "mov"];
  for (let i = 0; i < Number(clips); i++) {
    const source = shots?.[i].clip ?? i;
    const file = join(dir, source + ".mp4");
    if (!(await lstat(file)).isFile()) throw Error("missing clip");
    const { stdout } = await execute(
      "ffprobe",
      [
        "-v",
        "error",
        ...input,
        "-show_entries",
        "stream=codec_type,width,height:format=duration",
        "-of",
        "json",
        file,
      ],
      { timeout: 15000 },
    );
    const { streams, format } = JSON.parse(stdout);
    const video = streams.find((s: any) => s.codec_type === "video");
    const duration = Number(format.duration);
    if (!video || !(duration > 0 && duration <= 3600))
      throw Error("invalid clip");
    if (i === 0) {
      width = Math.floor(video.width / 2) * 2;
      height = Math.floor(video.height / 2) * 2;
    }
    args.push(...input, "-threads", "1", "-i", file);
    const vi = index++;
    graph.push(
      "[" +
        vi +
        ":v:0]" +
        fitSize(width, height) +
        ",fps=24,format=yuv420p,setpts=PTS-STARTPTS[v" +
        i +
        "]",
    );
    let ai = vi,
      sound = streams.some((s: any) => s.codec_type === "audio");
    if (shots?.[i].dialogue) {
      const voice = join(dir, source + ".voice.wav");
      if (!(await lstat(voice)).isFile()) throw Error("missing dialogue");
      args.push("-protocol_whitelist", "file", "-f", "wav", "-i", voice);
      ai = index++;
      sound = true;
    }
    graph.push(audioClip(ai, duration, sound, i));
    order.push("[v" + i + "][a" + i + "]");
  }
  graph.push(order.join("") + "concat=n=" + clips + ":v=1:a=1[v][a]");
  const tmp = join(dir, randomUUID() + ".mp4");
  try {
    await execute(
      "ffmpeg",
      [
        "-nostdin",
        "-v",
        "error",
        ...args,
        "-filter_complex_threads",
        "1",
        "-filter_complex",
        graph.join(";"),
        "-map",
        "[v]",
        "-map",
        "[a]",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "19",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        tmp,
      ],
      { timeout: 1800000 },
    );
    // No overwrites. A recovered job may encounter its own completed output.
    try {
      await link(tmp, join(dir, "movie.mp4"));
    } catch (e: any) {
      if (e.code !== "EEXIST") throw e;
      const existing = join(dir, "movie.mp4");
      if (!(await lstat(existing)).isFile()) throw e;
      if ((await digest(tmp)) !== (await digest(existing)))
        throw Error("output conflict");
    }
  } finally {
    await unlink(tmp).catch(() => {});
  }
}
