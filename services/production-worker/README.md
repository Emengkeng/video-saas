# Private production worker adapter

Planned implementation location; no runnable server exists here yet.

T06 builds a bounded Python adapter around ../vimax after fake execution, storage and durable dispatch are verified. Read ../../contracts/README.md and ../../docs/specifications/JOBS.md. The Go job consumer supervises the adapter. The browser must never invoke this service directly.

Do not install a second independent ViMax copy or expose its local Web/MCP server. Run isolated workspaces, explicit approved model config, scoped storage access and bounded resources. Paid provider access remains disabled until the authorized smoke-test gate.
