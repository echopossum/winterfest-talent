---
status: superseded by ADR-0006
---

# Audio Tracks stored on a Docker volume, not object storage

Audio Tracks are written to a Docker volume mounted into the app container, accessed only through a small storage module (put/get/delete/list). At the scale of one show (~100 files, single host, deployment deleted after the event) an S3-compatible service would add a container, credentials, and bucket bootstrapping for no benefit.

## Considered Options

- **MinIO**: rejected; its community edition was stripped of the admin console, stopped shipping Docker images, and entered maintenance mode during 2025.
- **Garage**: the preferred choice if S3 is ever wanted. The storage module is the seam for swapping it in.
- **SeaweedFS / RustFS**: more moving parts than needed, or too young.
