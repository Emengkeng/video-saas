# Assets, cache and assembly

Manifest keys include tenant/project/episode/plan-version/operation/attempt scope. Asset records include object key, sha256, byte length, MIME, dimensions, duration, codec/frame-rate/audio metadata where relevant, provider receipt, engine version and validation status. Only server-generated keys are allowed.

Fingerprint entry-state, rig, set, cue and action hashes plus semantic inputs: normalized prompt/script, approved references and hashes, model/transport/version, parameters, render mode, voice/style, algorithm revision and upstream dependency versions. Changing an input invalidates downstream dependencies while retaining prior immutable versions. One successful cache hit reuses an already-accounted asset; it does not refund historical spend or create a new billable generation.

Write temporary local files then atomic rename after probe. Upload temporary object, verify hash/metadata, then commit manifest and accepted pointer. On interruption reconcile staged objects rather than redownloading/regenerating everything. Expired provider URLs are not durable storage; copy completed outputs promptly. A zero-byte/truncated file or HTTP error page is not a video.

Private S3-compatible storage with signed downloads and ownership checks. Sanitize uploads; bound bytes, pixels, duration, decoding and decompression. Reject traversal/symlinks and arbitrary private-network URLs. Transcode untrusted media in isolated containers; disable unneeded external protocols.

Checkpoint registries can contain absolute paths. Use stable workspace mount topology or explicit versioned path migration; never substitute an object URL where the renderer expects a local path.

Assembly has a timed scene/shot manifest, codec normalization and explicit audio timeline. Stream copy only when compatibility is verified; otherwise bounded transcode. Close readers/processes, bound RAM/PIDs/disk and assemble incrementally instead of opening hundreds of videos at once. Subtitles, music licenses and speech timing require explicit tracks. Exact 50-minute output needs planned durations and trimming, not just a free-text request.

Retention defaults are configurable assumptions: exports 90 days, transient intermediates seven days. Preserve checkpoints promised for paused projects until the displayed retention deadline. Warn before expiry; archive/delete using tenant policy. Do not delete financial records with media. Remove orphan/multipart uploads through a delayed sweeper that excludes active leases.
