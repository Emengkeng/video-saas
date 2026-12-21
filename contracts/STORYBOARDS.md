# Series and storyboard API

Use the [P02 setup](PRODUCTIONS.md) with a private shared MEDIA_ROOT. Start one additional consumer from the repository root with the same REDIS_URL and MEDIA_ROOT.

```sh
node services/toonflow/worker.ts storyboard
```

No provider account is needed for manual planning or tests. The live planning option sends the screenplay, cast descriptions and setting descriptions to the selected planner. Voice IDs remain local during planning. Only send authorized material.

## Create a series revision

See [casting and Story Bible](CASTING.md) for optional revision fields, roles, appearance and the exception to the voice requirement for groups.

Use the same Bearer token and X-Tenant-ID as P02. All paths start with /api. POST /series with the following body. The approved flag means the submitting member confirms the cast and setting references. It does not certify rights to a likeness or voice.

```json
{
  "title":"Rain Over Buea",
  "approved":true,
  "cast":[{"id":"lea","description":"Lea wears a rust jacket and carries a blue envelope.","voice":"voice1"}],
  "settings":[{"id":"cafe","description":"A quiet hillside cafe. The window faces the road."}]
}
```

The 201 response includes the new id. GET /series/{id} reads the exact snapshot. For edits POST another full snapshot including parent set to the prior id. Each shot pins the complete series revision. IDs are local to each snapshot. Reuse that snapshot across episodes. Cast and settings each accept 1–50 unique entries. Each reference may include a display name in the name field (up to 120 UTF-8 bytes, trimmed, no CR, LF or NUL). Older snapshots use the ID for display. Shot links continue to use IDs. Captions use the speaker name. Voice is a logical alias mapped by operators to an authorized voice for each service.

## Request a shot plan

POST /series/{id}/storyboards with a fresh Idempotency-Key header. This example runs without credentials.

```json
{
  "provider":"manual",
  "script":"Lea opens the envelope. She says, 'The date is tomorrow.'",
  "shots":[
    {"setting":"cafe","cast":["lea"],"speaker":"","line":"","action":"Lea opens the envelope.","framing":"wide","seconds":4},
    {"setting":"cafe","cast":["lea"],"speaker":"lea","line":"The date is tomorrow.","action":"She looks up at the door.","framing":"close-up","seconds":6}
  ]
}
```

For automatic planning, [quote a plan](GENERATION.md) and submit its reviewed output as a manual storyboard. The old direct OpenAI request now returns 403.

The API returns 202 and Location. Poll GET /productions/{id}. A storyboard uses one Redis work item on video:v1:storyboard with group storyboard-v1. The private input file contains the script and series snapshot. Toonflow validates the references and assigns timeline positions. ViMax groups camera setups without changing order. Each board supports 1–75 shots lasting 4, 6 or 8 seconds. Split longer productions into chapters.

The completed job contains story and board. Review board.shots in order, including start, seconds, camera and revision. No MP4 is expected at this stage. POST /productions/{id}/approve to mark the completed board approved. Save the returned job JSON inside a private directory for the operator commands below. Editing requires a new storyboard submission with parent set to the previous job ID and a new idempotency key. For manual edits submit just the seven shot input fields shown above. The original approval and shot list remain unchanged.

## Provider configuration

| Operation | Activation | Adapter |
| --- | --- | --- |
| Automatic planning | [Managed quotes](GENERATION.md) | OpenAI or Google |
| Motion | Operator sets FAL_KEY and ALLOW_PAID_TAKE=true for one command | [fal Veo 3.1 Lite](https://fal.ai/models/fal-ai/veo3.1/lite/api), 720p silent text-to-video or [image-to-video](https://fal.ai/models/fal-ai/veo3.1/lite/image-to-video/api) |
| Dialogue | Operator sets ELEVENLABS_API_KEY and ALLOW_PAID_TAKE=true for one command | [ElevenLabs speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert), eleven_multilingual_v2, MP3 converted to PCM WAV |

All paid operations are disabled by default. Legacy motion and dialogue commands bypass the managed ledger. Keep them isolated from customer traffic. Keep live options off until a budget and a trusted operator are available. Never put keys in a request, browser or repository. Keep the worker volume private and persistent. All secrets should come from the runtime environment.

## Operator takes

Only use an approved job exported directly from your trusted server. The operator CLI reads a local file and does not authenticate an arbitrary export. Do not expose this CLI as an upload service. These commands require the explicit paid switch and credentials above. Each may incur a charge.

```sh
node services/toonflow/take.ts runtime/approved.json 0 fal runtime/takes
node services/toonflow/take.ts runtime/approved.json 1 fal runtime/takes runtime/lea.png
node services/toonflow/take.ts runtime/approved.json 1 elevenlabs runtime/takes
```

The optional frame is a PNG up to 10 MiB. Supply a suitable first frame to guide appearance. The CLI polls fal and downloads MP4 files from fal.media hosts. Other media hosts require manual review. Speech is a replacement soundtrack, without facial animation. Once every shot has its MP4 and every speaking shot has its WAV, use runtime/takes/JOB_ID as the source directory for the [P02 directed importer](PRODUCTIONS.md). Inspect the result before distribution.

## Recovery and testing

Each operator CLI billed POST creates an exclusive local submission marker first. A saved response is reused. Re-run fal with the identical command and directory to resume polling a known request ID. If a marker exists without a response, reconcile it with the provider before making a new request. A different job ID, new directory or lost volume can produce a new charge. This is a pilot safeguard and does not replace P04 accounting.

Run make install verify smoke production-test. Provider contract tests use a loopback HTTP server and test doubles. The assembly test decodes synthetic MP3 and MP4 using FFmpeg. No live provider authorization, pricing, quality or output rights were tested.
