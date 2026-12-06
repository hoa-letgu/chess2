# BLOCK HAVEN Community Maps

Community Maps is a self-hosted catalog built on `.bhmap` v1, the existing Arena accounts and the existing WebCraft/importer/storage adapters. It does not replace native saves or the private legacy importer library. Start the backend normally and open **`/blockhaven/community/`**, or use **Community Maps** on the game title screen. No map is published automatically.

## Player workflow

1. Sign in using the same account as BLOCK HAVEN. Browse/search the public catalog anonymously; own maps and favorites require login.
2. **Đưa map lên kho** accepts only validated `.bhmap`, up to 8 MiB. Choose a category, describe the map and confirm permission to store/share it. The entry starts **private**. Failed uploads leave a private draft so the owner can retry without changing another map.
3. Open the entry to view its public author/license, file size, compatibility warning and a sampled voxel preview. Drag the preview to rotate. This is a geometry preview, not an asset/texture renderer or complete screenshot.
4. Change visibility to **Công khai**, confirm rights and save. Every stored version must have a supported sharing license. A map containing any `LicenseRef-All-Rights-Reserved` version stays private; create a new entry containing only permitted versions if necessary. File attribution/license is not silently changed by the catalog.
5. Append versions with a changelog. Older version files are immutable. Shared links pin map ID and version; making a map private or hiding/deleting it revokes public access to **all** versions, details, preview and download. A private link does not grant access.

Files already downloaded or copied to a recipient-owned world cannot be recalled by changing the original entry's visibility.
6. Other users may favorite a map or rate it 1–5; one score per user is updated rather than duplicated. Owners cannot rate their own map. Favorite lists do not disclose maps that have since become inaccessible.
7. **Tải và chơi** creates a recipient-owned copy. World maps open as a new private world. Structures create a new private world and open the existing placement preview, where the user chooses coordinates/rotation and acknowledges unsupported data before applying. The original map/version is unchanged. UUID request receipts prevent duplicate worlds after retry.
8. In the game Import/Export panel, set the public title/alias/license, then **Đưa world vào kho riêng để chia sẻ**. It saves the current world, exports sanitized `.bhmap`, uploads a private entry and opens the catalog for review. Use the existing export-region workflow for structures. Player/inventory/account/plugin data never enters `.bhmap`.
9. Copyright/security reports are private. Existing Arena administrators use **Kiểm duyệt** to inspect reports and hide/restore an entry. Moderation applies to every version and is audited. Upload declarations/license checks cannot prove legal authorship; the operator must review evidence and enforce their content policy.

Categories: building, adventure, survival, parkour, puzzle, minigame, other. Search matches title/description; pages contain 24 entries. `Map của tôi` includes private drafts. Deletion is a soft delete; file retention and backups continue to count toward storage quota.

## Deployment and repositories

No new database service is required. Community metadata uses the same SQLite connection as Arena/world storage, in `bhc_*` tables. **Map bytes are not stored in those tables.** The existing private importer `bh_maps` table remains unchanged for compatibility; community uploads/downloads/play do not copy blobs into it.

Default storage is `blockhaven-maps/` alongside the SQLite database. Override with an absolute server-local directory **outside every static/web root**, readable/writable only by the service account:

```dotenv
BH_MAP_STORAGE_DIR=D:/BlockHavenData/maps
BH_MAP_REPOSITORIES_FILE=D:/BlockHavenConfig/repositories.json
BH_MAP_CORS_ORIGINS=https://play.example.org,https://tools.example.org
```

Example operator-controlled repository file:

```json
[
  {"id":"friends","name":"Friends' Maps","api":"https://maps.example.org/api/blockhaven/community/v1"},
  {"id":"lan","name":"LAN Repository","api":"http://192.168.1.20:3001/api/blockhaven/community/v1"}
]
```

Alternatively `BH_MAP_REPOSITORIES` may contain that JSON array. The local repository is always added automatically. Configuration is read at startup, up to 20 additional repositories; IDs are unique, endpoints must be HTTP(S) and cannot contain credentials, query parameters or fragments. Repository configuration is operator-only, never accepted from user upload/query parameters.

Remote browsing/download uses **browser requests with `credentials: omit` and redirects disabled**. The local server does not fetch arbitrary remote URLs, proxy LAN services or forward cookies/API tokens. The remote operator must allow the local website's origin through its own `BH_MAP_CORS_ORIGINS`. Use HTTPS for Internet repositories; HTTP is suitable only for a trusted LAN/development. A malicious remote file is still validated by the local importer before any local version/world is created.

The repository selector reads remote **public** maps. Remote account management/upload/rating/favorites are performed at that repository's own website/API with separate credentials. Local “Play” downloads the remote map, creates a private local catalog copy retaining its attribution/license, then opens a private destination world. It does not synchronize private libraries, ratings, accounts or ownership across servers.

Serve the application and local API on the same origin. Cookie writes require the exact scheme/host/port and `X-Arena-Request: 1`. If terminating TLS at a reverse proxy, configure Express's trusted proxy setting correctly so `req.protocol` reflects HTTPS; never trust arbitrary forwarded headers from the Internet. CORS is an exact-origin allowlist, never `*`, and does not enable cross-origin session cookies. External apps should use scoped bearer tokens over HTTPS instead.

Use NTFS ACLs on Windows or service-only permissions on Unix. Do not configure the storage root through a symlink/junction. Blob filenames are generated SHA-256 hashes, never client filenames/paths. The server opens temporary files exclusively, fsyncs them, then renames before committing metadata. Downloads check actual file size/hash and recheck visibility after asynchronous I/O. No static download route exposes a blob by hash.

## OpenAPI and external applications

Live machine-readable description: **`GET /api/blockhaven/community/v1/openapi.json`**, OpenAPI 3.1.1. It includes request bodies, parameters, response models and security requirements. The canonical description is generated by `openapi.js`, so the running server and source share one description.

Main endpoints, relative to `/api/blockhaven/community/v1`:

| Method | Path | Access / behavior |
| --- | --- | --- |
| GET | `/repositories`, `/openapi.json` | Public configuration/documentation; no server paths/secrets |
| GET | `/session` | Current flags only, no account identity |
| GET | `/maps?q=&category=&scope=public&page=1` | Public catalog; `mine` / `favorites` require a session/read scope |
| POST | `/maps` | Create metadata; write scope, rights declaration |
| GET/PATCH/DELETE | `/maps/{id}` | Detail / owner revision-CAS edit / owner soft delete |
| GET | `/maps/{id}/versions` | Version list with the same visibility checks |
| PUT | `/maps/{id}/versions?expectedRevision=N&rightsConfirmed=true&changelog=...` | Append binary `.bhmap`, `Content-Type: application/octet-stream`, `X-Filename: map.bhmap` |
| GET | `/maps/{id}/versions/{version}/download` | Exact bytes; checks current ACL and disk hash |
| GET | `/maps/{id}/versions/{version}/placement` | Authenticated structure/summary for the existing game importer |
| POST | `/maps/{id}/play` | `{version, requestId: UUID}`; read+write scope; returns recipient world ID/kind |
| PUT | `/maps/{id}/rating`, `/maps/{id}/favorite` | `{score}` / `{favorite}`; interact scope |
| POST | `/maps/{id}/reports` | `{version,reason}`; interact scope; report remains private |
| GET/POST | `/tokens` | Same-origin cookie session only; list metadata / issue once |
| DELETE | `/tokens/{id}` | Same-origin cookie; revoke own token |
| GET | `/moderation/reports` | Existing admin cookie session only |
| POST | `/moderation/maps/{id}` | Admin `{hidden:true|false}`, audited |

Private and absent maps both return 404. Other statuses: 400 validation, 401 login/token, 403 origin/scope/permission, 409 revision/license conflict, 413 size/quota, 429 rate/worker concurrency, 503 file storage corruption/unavailability. Original worlds, old versions and existing account balances are unaffected by rejected requests.

API tokens are opaque `bhm_...`, shown once under **API token**, expire after 90 days and can be revoked immediately. Only SHA-256 hashes are stored. Names/scopes/expiry can be listed, token secrets cannot. Tokens cannot mint/revoke other tokens or use moderation endpoints. Scopes are application-defined `read`, `write`, `interact` (documented as `x-required-token-scopes`, not OAuth grants). No JWT/OAuth integration is claimed. Never put bearer credentials in URLs, map files or repository configuration.

Example external request (read token supplied from the application's secret store):

```http
GET /api/blockhaven/community/v1/maps?scope=mine HTTP/1.1
Authorization: Bearer bhm_REPLACE_WITH_YOUR_SECRET_TOKEN
```

Create metadata first, then append the file using the returned `revision`. Each append/update advances the revision. On 409, fetch current state before retrying; do not silently overwrite. Download `version.sha256` is SHA-256 of the exact file bytes, distinct from `.bhmap`'s internal canonical envelope/chunk checksums. A license statement/hash does not authenticate the author.

## Security, limits and recovery

- Community accepts `.bhmap` v1 only, not arbitrary JSON/native backups, executable plugins, images, archives, paths or embedded source files. Convert existing WebCraft/Minecraft formats privately with the existing importer before sharing. Full schema/privacy/hash/decompression/coverage checks happen in the bounded Node worker pool.
- Current format limit stays **8 MiB per file**; this task separates file storage from metadata, not an untested unlimited upload feature. Existing `.bhmap` cell/chunk/palette limits remain. Preview samples are capped at 2048. Search/category/scope/pagination are bounded and SQL parameters are bound.
- Quotas: 200 active entries per user, 50 versions per entry, 256 MiB cumulative version bytes per user (including deleted versions). Same file bytes are deduplicated on disk; quota accounting remains conservative per version. Upload 10 files/minute/user; mutations 60/minute/user/IP for unauthenticated requests. Parser pool is 2 workers, 20-second deadline, 256 MiB heap each. Limits are not frame-rate guarantees.
- Public/private checks apply to list/detail/versions/preview/download/play/ratings/favorites. Owners may view their own moderated entry, but cannot remove its hidden flag. Only the existing admin role can restore it. Shared private URLs do not act as access tokens.
- Schema/type/length checks, escaping and `textContent` prevent metadata from becoming HTML/code. No arbitrary texture URL, SVG or script is loaded from map data. Browser WebGL preview uses built-in geometry, bounded instances and disposes buffers/context between maps. This is structured-file validation, not a claim to perform legal verification or general-purpose antivirus scanning.
- Version/file publication follows durable-file → SQLite-transaction order. Failed/conflicting/crashed uploads may leave an unreferenced content-addressed file; they cannot leave a published version pointing to an incomplete upload. Do not delete blobs live based only on a directory scan; another upload may be in progress. Review orphan cleanup offline after backup. Storage-wide capacity/retention, filesystem access and account-abuse policies remain operator responsibilities.
- **Back up both SQLite and the map storage directory.** Existing SQLite backup CLI does not automatically copy map files. For a simple consistent backup, stop writers and copy both. An online approach is SQLite snapshot first, then copy all immutable hash-named blobs while live GC is disabled; retaining extra blobs is safe. Verify hashes on restore, restore to new paths, point the server at the matching DB/storage, then start. Do not overwrite the active DB or run two writers against the same data from separate deployments.
- Ratings/favorites/report ownership and moderation audit are private metadata in SQLite; they are never inserted into downloadable `.bhmap`. Keep DB backups protected. There is no automatic upload to third-party repositories or background federation.

## Tests and scope

Run `node --test api/blockhaven/community.test.js` from the workspace (localhost permitted). Tests use temporary file directories and in-memory SQLite: ACLs, immutable downloads, search, versions/CAS, ratings/favorites, token scope/revocation, CORS/CSRF, repository configuration, reports/takedown, file tampering, quotas and concurrent idempotent Play. Run importer/storage/locale regressions listed in CURRENT_STATUS.md as well.

Playwright MCP: `qa/webcraft/community-browser.js` runs through UI in isolated contexts against two QA repositories (127.0.0.1:5187 and localhost:5188). `community-repository-preview.mjs` is QA-only; do not use its temporary DB/files as production. Results/screenshots and limitations are recorded in CURRENT_STATUS.md.

This release provides a self-hosted community catalog and multiple configured repositories. It does not add real-time multiplayer, account federation, server-side crawling, automatic legal judgment, signed author identities, map monetization or extra Minecraft formats. No upstream game engine, Block/Item ID or saved-world format was changed.
