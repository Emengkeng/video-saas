import { storyboard } from "./storyboard.ts";
import { Redis } from "ioredis";
import { randomUUID } from "node:crypto";
import { assemble, valid } from "./assemble.ts";

import { plan, dialogue } from "./directed.ts";
import { join } from "node:path";
import { realpath } from "node:fs/promises";

const stage = process.argv[2] ?? "assemble";
const groups = new Map([
  ["assemble", "toonflow-v1"],
  ["plan", "vimax-v1"],
  ["storyboard", "storyboard-v1"],
  ["dialogue", "aidrama-v1"],
  ["cut", "toonflow-cut-v1"],
]);
if (!groups.has(stage)) throw Error("unknown worker stage");
const redis = new Redis(process.env.REDIS_URL || "redis://127.0.0.1:6379");
const stream = "video:v1:" + stage,
  group = groups.get(stage)!,
  worker = randomUUID();
const root = process.env.MEDIA_ROOT || "runtime";
const idle = 60000;
const finish = `
local row=redis.call('XPENDING',KEYS[1],ARGV[1],ARGV[2],ARGV[2],1)
if #row==0 or row[1][2]~=ARGV[3] then return 0 end
if redis.call('SETNX',KEYS[2],ARGV[4])==1 then
 redis.call('XADD',KEYS[3],'*','tenant',ARGV[5],'job',ARGV[6],'stage',ARGV[7],'status',ARGV[4])
end
return redis.call('XACK',KEYS[1],ARGV[1],ARGV[2])`;
const renew = `
local row=redis.call('XPENDING',KEYS[1],ARGV[1],ARGV[2],ARGV[2],1)
if #row>0 and row[1][2]==ARGV[3] then
 redis.call('XCLAIM',KEYS[1],ARGV[1],ARGV[3],0,ARGV[2],'JUSTID')
end
return 1`;

async function handle([id, fields]: [string, string[]]) {
  const data: Record<string, string> = Object.create(null);
  for (let i = 0; i < fields.length; i += 2) data[fields[i]] = fields[i + 1];
  const { tenant = "", job = "", clips = "" } = data;
  const key =
    "video:v1:" +
    tenant +
    ":" +
    job +
    (stage === "assemble" ? "" : ":" + stage);
  if (
    !valid(tenant, job, clips) ||
    (await redis.get(key + ":request")) !== clips
  ) {
    await redis
      .multi()
      .xadd("video:v1:rejected", "*", "id", id, "stage", stage)
      .xack(stream, group, id)
      .exec();
    return;
  }
  const timer = setInterval(
    () => redis.eval(renew, 1, stream, group, id, worker).catch(console.error),
    idle / 3,
  );
  try {
    let status = await redis.get(key + ":result");
    if (!status) {
      try {
        const dir = join(await realpath(root), tenant, job);
        if ((await realpath(dir)) !== dir) throw Error("unexpected directory");
        if (stage === "storyboard") await storyboard(dir, tenant);
        else if (stage === "plan") await plan(dir, clips);
        else if (stage === "dialogue") await dialogue(dir, clips);
        else await assemble(root, tenant, job, clips, stage === "cut");
        status = "done";
      } catch (error) {
        console.error(id, error);
        status = "failed";
      }
    }
    await redis.eval(
      finish,
      3,
      stream,
      key + ":result",
      "video:v1:results",
      group,
      id,
      worker,
      status,
      tenant,
      job,
      stage,
    );
  } finally {
    clearInterval(timer);
  }
}

async function ensureGroup() {
  try {
    await redis.xgroup("CREATE", stream, group, "0", "MKSTREAM");
  } catch (e: any) {
    if (!e.message.includes("BUSYGROUP")) throw e;
  }
}
await ensureGroup();
async function consume() {
  let cursor = "0-0";
  for (;;) {
    const [next, claimed] = (await redis.xautoclaim(
      stream,
      group,
      worker,
      idle,
      cursor,
      "COUNT",
      1,
    )) as [string, [string, string[]][]];
    cursor = next;
    if (claimed.length) {
      await handle(claimed[0]);
      continue;
    }
    const items = await redis.xreadgroup(
      "GROUP",
      group,
      worker,
      "COUNT",
      1,
      "BLOCK",
      2000,
      "STREAMS",
      stream,
      ">",
    );
    if (items) await handle(items[0][1][0] as [string, string[]]);
  }
}
for (;;) {
  try {
    await consume();
  } catch (err: any) {
    if (!err.message.includes("NOGROUP")) throw err;
    await ensureGroup();
  }
}
