# Private production worker (planned)

T05 owns durable dispatch. T06 connects a leased operation to the 2D renderer in ../animation. The demo scripts have fixed filenames and require trusted local inputs. Do not expose them as a public API.

Load the approved v2 scene manifest and verify its digest, tenant, budget, current lease and allowed actions. Stage only referenced assets under a unique attempt root. Restrict CPU, memory, disk, subprocesses and networking. Use a pinned engine and server-controlled arguments, validate output media, then conditionally commit the result. Stale attempts cannot publish. See ../../contracts/README.md.
