import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { video, voice, direct } from "./providers.ts";
import { storyboard } from "./storyboard.ts";

test("local HTTP provider contracts, plan validation and replay", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "studio-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const key of [
    "OPENAI_API_KEY",
    "FAL_KEY",
    "ELEVENLABS_API_KEY",
    "OPENAI_PLANNING_TENANT",
  ])
    process.env[key] = "test";
  const calls: any[] = [];
  const shot = {
    setting: "cafe",
    speaker: "lea",
    cast: ["lea"],
    line: "Wait.",
    action: "Lea turns.",
    framing: "medium",
    seconds: 4,
  };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length
      ? JSON.parse(Buffer.concat(chunks).toString())
      : null;
    calls.push({ url: req.url, headers: req.headers, body });
    const json = (v: any) => res.end(JSON.stringify(v));
    if (req.url === "/v1/chat/completions")
      return json({
        choices: [
          {
            finish_reason: "stop",
            message: { content: JSON.stringify({ shots: [shot, shot] }) },
          },
        ],
      });
    if (req.url?.startsWith("/v1/text-to-speech/")) {
      res.setHeader("Content-Type", "audio/mpeg");
      return res.end("MP3");
    }
    if (req.method === "POST") return json({ request_id: "test-id" });
    if (req.url?.endsWith("/status")) return json({ status: "COMPLETED" });
    return json({ video: { url: "https://media.invalid/movie.mp4" } });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const addr = server.address() as { port: number };
  const real = globalThis.fetch;
  t.mock.method(globalThis, "fetch", (input: string, options: any) => {
    const url = new URL(input);
    assert.ok(
      ["api.openai.com", "api.elevenlabs.io", "queue.fal.run"].includes(
        url.hostname,
      ),
    );
    return real(
      "http://127.0.0.1:" + addr.port + url.pathname + url.search,
      options,
    );
  });
  const input = {
    provider: "openai",
    script: "Lea turns. Wait.",
    series: {
      title: "Rain",
      id: "rev1",
      cast: [{ id: "lea", description: "red coat", voice: "private-id" }],
      settings: [{ id: "cafe", description: "Corner cafe" }],
    },
  };
  await writeFile(join(root, "story.json"), JSON.stringify(input));
  await assert.rejects(storyboard(root, "other"));
  assert.equal(calls.length, 0);
  await storyboard(root, "test");
  await storyboard(root, "test");
  const board = JSON.parse(await readFile(join(root, "board.json"), "utf8"));
  assert.equal(board.seconds, 8);
  assert.deepEqual(board.cameras, [{ idx: 0, active_shot_idxs: [0, 1] }]);
  assert.equal(board.shots[1].start, 4);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.response_format.json_schema.strict, true);
  assert.ok(!JSON.stringify(calls[0].body).includes("private-id"));
  assert.equal(calls[0].headers.authorization, "Bearer test");
  await voice(root, "voiceId", "Wait.");
  await voice(root, "voiceId", "Wait.");
  assert.equal(calls[1].headers["xi-api-key"], "test");
  assert.equal(calls[1].body.text, "Wait.");
  for (let i = 0; i < 2; i++)
    assert.equal(
      await video(root, "Turn", "data:image/png;base64,YQ==", 4, 0),
      "https://media.invalid/movie.mp4",
    );
  assert.equal(calls[2].url, "/fal-ai/veo3.1/lite/image-to-video");
  assert.equal(calls[2].body.duration, "4s");
  assert.equal(calls[2].headers.authorization, "Key test");
  assert.equal(calls[3].url, "/fal-ai/veo3.1/requests/test-id/status");
  assert.equal(calls.filter((c) => c.body).length, 3);
});

test("an uncertain POST blocks another submission", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "retry-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  process.env.OPENAI_API_KEY = "test";
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw Error("timeout");
  });
  await assert.rejects(direct(dir, {}), /timeout/);
  await assert.rejects(direct(dir, {}), /EEXIST/);
  assert.equal(mock.mock.callCount(), 1);
});

import { take } from "./take.ts";
import { execFileSync } from "node:child_process";
import { dialogue, plan } from "./directed.ts";
import { assemble } from "./assemble.ts";
import { mkdir } from "node:fs/promises";

test("operator takes produce inputs accepted by the real directed assembly worker", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "take-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const folder = join(root, "studio");
  await mkdir(folder);
  const file = join(root, "approved.json");
  const job = {
    approved: true,
    id: "0123456789abcdef01234567",
    mode: "storyboard",
    status: "completed",
    story: {
      series: {
        id: "rev",
        settings: [{ id: "cafe", description: "A cafe" }],
        cast: [{ id: "lea", description: "Lea", voice: "voice1" }],
      },
    },
    board: {
      shots: [
        {
          setting: "cafe",
          framing: "close",
          speaker: "lea",
          line: "Wait.",
          action: "Lea turns.",
          seconds: 4,
          camera: 0,
          revision: "rev",
          cast: ["lea"],
        },
      ],
    },
  };
  await writeFile(file, JSON.stringify(job));
  const mp4 = join(root, "clip.mp4");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=blue:s=160x90:r=24:d=4",
    "-c:v",
    "libx264",
    mp4,
  ]);
  const audio = execFileSync("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=duration=1",
    "-f",
    "mp3",
    "pipe:1",
  ]);
  process.env.FAL_KEY = process.env.ELEVENLABS_API_KEY = "test";
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: any) => {
      const url = new URL(input);
      if (url.hostname === "cdn.fal.media") {
        assert.equal(init.headers, undefined);
        return new Response(await readFile(mp4));
      }
      if (url.hostname === "api.elevenlabs.io")
        return new Response(audio, {
          headers: { "content-type": "audio/mpeg" },
        });
      if (init.method === "POST") {
        assert.equal(url.pathname, "/fal-ai/veo3.1/lite");
        return Response.json({ request_id: "take" });
      }
      return Response.json(
        url.pathname.endsWith("/status")
          ? { status: "COMPLETED" }
          : { video: { url: "https://cdn.fal.media/take.mp4" } },
      );
    },
  );
  delete process.env.ALLOW_PAID_TAKE;
  await assert.rejects(take([file, "0", "fal", folder]));
  assert.equal(mock.mock.callCount(), 0);
  process.env.ALLOW_PAID_TAKE = "true";
  for (const provider of ["elevenlabs", "fal"])
    await take([file, "0", provider, folder]);
  const workspace = join(folder, job.id);
  await plan(workspace, "1");
  await dialogue(workspace, "1");
  await assemble(root, "studio", job.id, "1", true);
  assert.ok((await readFile(join(workspace, "movie.mp4"))).length > 1000);
});
