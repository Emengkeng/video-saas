# Decision 001: adopt and own source

Historical decision, 5 December 2026. See [decision 002](002-animation.md) for the active engine.

LastSaaS and ViMax are copied into this repository as ordinary source directories. They are not submodules. We may edit core code when it helps the product. Do not invest in maintaining upstream compatibility or routine merging. Original commit hashes and file hashes are historical provenance, not a synchronization contract.

Preserve licenses and attribution. Record local modifications. Security/dependency updates remain our responsibility; source ownership does not mean freezing vulnerable packages. Saved project and internal contract compatibility are our own obligations.

Keep Go + React/Vite + MongoDB to maximize reuse. Add an established Go queue library instead of a custom queue. Provider integration is private and versioned. Use the component roles in ../architecture/SYSTEM.md.
