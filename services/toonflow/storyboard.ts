import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { direct } from "./providers.ts";
import { plan, publish } from "./directed.ts";

// A hand-authored board and an OpenAI draft use the same validation and camera pass.
export async function storyboard(dir: string, tenant: string) {
  const input = JSON.parse(await readFile(join(dir, "story.json"), "utf8"));
  const { series, script, provider } = input;
  let shots = input.shots;
  if (provider === "openai") {
    if (process.env.OPENAI_PLANNING_TENANT !== tenant)
      throw Error("planning disabled for tenant");
    const { title, settings, cast } = series;
    shots = await direct(dir, {
      script,
      title,
      settings,
      cast: cast.map(({ id, description }: any) => ({ id, description })),
    });
  } else if (provider !== "manual") throw Error("invalid provider");
  if (!Array.isArray(shots) || !shots.length || shots.length > 75)
    throw Error("invalid shot count");
  const cameras = new Map<string, number>();
  let elapsed = 0;
  const timeline = shots.map((s, i) => {
    if (
      !series.settings.some((a: any) => a.id === s.setting) ||
      !Array.isArray(s.cast) ||
      new Set(s.cast).size !== s.cast.length ||
      s.cast.some((id: string) => !series.cast.some((a: any) => a.id === id))
    )
      throw Error("unknown reference");
    if (
      ![s.speaker, s.line, s.action, s.framing].every(
        (x) => typeof x === "string" && x.length <= 2000,
      ) ||
      !s.action.trim() ||
      !s.framing.trim() ||
      ![4, 6, 8].includes(s.seconds)
    )
      throw Error("invalid shot");
    if (
      s.speaker ? !s.cast.includes(s.speaker) || !s.line.trim() : s.line !== ""
    )
      throw Error("invalid dialogue");
    const key = JSON.stringify([s.setting, s.framing, s.speaker]);
    if (!cameras.has(key)) cameras.set(key, cameras.size);
    s.camera = cameras.get(key);
    s.start = elapsed;
    elapsed += s.seconds;
    s.revision = series.id;
    return { clip: i, camera: s.camera, dialogue: !!s.speaker };
  });
  await publish(join(dir, "shots.json"), Buffer.from(JSON.stringify(timeline)));
  await plan(dir, String(shots.length));
  const { cameras: groups } = JSON.parse(
    await readFile(join(dir, "plan.json"), "utf8"),
  );
  await publish(
    join(dir, "board.json"),
    Buffer.from(JSON.stringify({ shots, cameras: groups, seconds: elapsed })),
  );
}
