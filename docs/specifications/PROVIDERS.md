# Provider qualification and routing

Support Agnes, Google Veo and MiniMax as independent options. Model/provider/transport are different: MiniMax chat is not Hailuo video; OpenRouter is a transport/provider gateway. Never assume same model names mean equal capabilities or pricing across gateways.

## Registry

Each enabled model records transport, exact model id, API version, credential scope, allowed resolutions/aspect ratios/durations, first/last-frame/reference/audio support, output/audio format, content restrictions, quota group, verified price version, and qualification timestamp. Credentials are server-managed. Model availability is checked before quotes and dispatch.

Existing ViMax Google/OpenRouter implementations can be adapted. Implement current Agnes 2.5 with seconds/mode and video_id retrieval; do not import the old Agnes fork. Direct MiniMax video is an additional adapter, not an existing capability. Start with one provider, then qualify each additional adapter separately in T13.

## Route selection

Filter by approved mode, tenant entitlement, requested capabilities, privacy/geography and reference compatibility. Estimate full landed cost including reference processing, audio, transitions, rejected candidates and retry allowance. Consider queue delay, reliability and current quota. Choose cheapest qualifying option within the quality tier and user-approved ceiling; cheap alone is insufficient.

Persist route and tariff versions per approved plan/scene. Keep the provider stable within a scene; changing style across adjacent scenes/episodes requires an explicit continuity review. Use the same canonical cast assets, and only transfer references in supported formats. Model seeds are not portable identity guarantees.

## Fallback

Before remote submission, a compatible route change may proceed only inside the approved capabilities, privacy constraints, maximum spend and disclosed fallback policy. After an uncertain submission, reconcile before switching provider. After a billed result rejected for quality, fallback is a new paid attempt. Never silently convert full motion to illustrated output, remove audio, lower resolution, raise cost, or change regional processing.

Provider account limits are shared across workers. Coordinate request rates, tokens, simultaneous remote tasks, polling and daily spend by quota group; more containers/keys do not imply more quota. Open a circuit after sustained auth/quota/outage failures. Apply retry-after and bounded jitter; avoid storms. Administrative override must still respect provider terms.

Use list-price scenarios for durable economics; promotions are separate temporary inputs. On 2026-12-05 Agnes lists video 2.5 720p at $0.025/s and eligible Flash promotion at $0; verify account billing before enabling. Prices/quotas here are historical research, not runtime constants.

Sources: https://agnes-ai.com/en/docs/pricing ; https://agnes-ai.com/en/docs/agnes-video-25-flash ; https://ai.google.dev/gemini-api/docs/video ; https://platform.minimax.io/docs/pricing/overview ; https://openrouter.ai/api/v1/videos/models
