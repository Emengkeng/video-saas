// Operator-only, one billable operation per approved shot and provider.
// This CLI runs separately from automatic Redis delivery.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { video, voice } from "./providers.ts";

import { publish } from "./directed.ts";
import { pathToFileURL } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
export async function take([source, index, provider, root, image]: string[]) {
  if (
    process.env.ALLOW_PAID_TAKE !== "true" ||
    !root ||
    !/^([0-9]|[1-6][0-9]|7[0-4])$/.test(index) ||
    !["fal", "elevenlabs"].includes(provider)
  )
    throw Error(
      "Set ALLOW_PAID_TAKE=true and pass approved.json SHOT_INDEX fal|elevenlabs PRIVATE_DIR [FRAME.png]",
    );
  const job = JSON.parse(await readFile(source, "utf8"));
  if (
    job.approved !== true ||
    job.mode !== "storyboard" ||
    job.status !== "completed" ||
    !/^[0-9a-f]{24}$/.test(job.id)
  )
    throw Error("expected approved storyboard");
  const shot = job.board.shots[Number(index)],
    series = job.story.series;
  if (!shot || shot.revision !== series.id)
    throw Error("shot revision mismatch");
  const dir = join(root, job.id, index, provider);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const frame = provider === "fal" && image ? await readFile(image) : null;
  const hash = createHash("sha256")
    .update(JSON.stringify({ shot, series }))
    .update(frame ?? "")
    .digest("hex");
  const manifest = join(dir, "input.sha256");
  try {
    await writeFile(manifest, hash, { flag: "wx", mode: 0o600 });
  } catch (e: any) {
    if (e.code !== "EEXIST" || (await readFile(manifest, "utf8")) !== hash)
      throw Error("take input conflict");
  }
  if (provider === "fal") {
    if (
      frame &&
      (frame.length > 10 * 1024 * 1024 ||
        !frame.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
    )
      throw Error("expected PNG up to 10 MiB");
    const setting = series.settings.find((s: any) => s.id === shot.setting);
    const cast = shot.cast.map(
      (id: string) => series.cast.find((c: any) => c.id === id).description,
    );
    const prompt = [
      setting.description,
      ...cast,
      shot.framing,
      shot.action,
    ].join(". ");
    const url = await video(
      dir,
      prompt,
      frame ? "data:image/png;base64," + frame.toString("base64") : "",
      shot.seconds,
    );
    await writeFile(join(dir, "video-url.txt"), url, { mode: 0o600 });
    const location = new URL(url);
    if (
      location.hostname !== "fal.media" &&
      !location.hostname.endsWith(".fal.media")
    )
      throw Error(
        "Unexpected media host; inspect private video-url.txt before downloading",
      );
    const media = await fetch(location, {
      redirect: "error",
      signal: AbortSignal.timeout(90000),
    });
    if (!media.ok || !media.body) throw Error("could not retrieve video");
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of media.body) {
      size += chunk.length;
      if (size > 128 * 1024 * 1024) throw Error("oversized video");
      chunks.push(Buffer.from(chunk));
    }
    const bytes = Buffer.concat(chunks);
    if (bytes.toString("ascii", 4, 8) !== "ftyp") throw Error("expected MP4");
    await publish(join(root, job.id, index + ".mp4"), bytes);
  } else {
    const speaker = series.cast.find((s: any) => s.id === shot.speaker);
    if (!speaker?.voice) throw Error("no voice for this shot");
    await voice(dir, speaker.voice, shot.line);
    const wav = join(dir, "speech.wav");
    await promisify(execFile)(
      "ffmpeg",
      [
        "-nostdin",
        "-y",
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-f",
        "mp3",
        "-i",
        join(dir, "speech.mp3"),
        "-ac",
        "1",
        "-ar",
        "24000",
        "-c:a",
        "pcm_s16le",
        wav,
      ],
      { timeout: 30000 },
    );
    const stdout = await readFile(wav);
    await publish(join(root, job.id, index + ".wav"), stdout);
  }

  const shots = job.board.shots.map((s: any, clip: number) => ({
    clip,
    camera: s.camera,
    dialogue: !!s.speaker,
  }));
  await publish(
    join(root, job.id, "shots.json"),
    Buffer.from(JSON.stringify(shots)),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await take(process.argv.slice(2));
