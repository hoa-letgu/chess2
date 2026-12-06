# BLOCK HAVEN Open Map Format — `.bhmap` v1

Status: implemented v1, 2026-12-03. This specification and its JSON Schema may be copied, implemented and redistributed under CC0-1.0. That grant applies to the format documentation/schema/examples only, **not** to maps, game code, textures or third-party content. WebCraft and dependency licenses remain unchanged.

Public endpoints when the BLOCK HAVEN server is running:

- `/blockhaven/map-format/MAP_FORMAT_SPEC.md` — this document, no authentication.
- `/blockhaven/map-format/bhmap.schema.json` — authoritative JSON Schema Draft 2020-12, ID `urn:blockhaven:bhmap:1`.
- `/blockhaven/map-format/example-structure.bhmap` — synthetic interoperable example, CC0-1.0.

No community hosting service, account sharing, multiplayer or new Minecraft formats are implied by this specification.

## 1. Purpose and compatibility

`.bhmap` is a public **geometry-only map interchange format**, not a player save or account backup. It carries namespaced blocks, their metadata, chunk coordinates, author alias and a license declaration. A world also carries its terrain seed and pinned generator revision. It does not embed assets, executable code, original source files, account/user IDs, sessions, cookies, tokens, chat, player identity, inventory, tile/container contents or arbitrary plugin metadata.

The existing `.webcraft`/WebCraft JSON backup format remains available for private, lossless saves. Exporting `.bhmap` never edits that source save. Importing a `.bhmap` world creates a new world ID with no saved player; it does not replace an existing world. Importing a structure uses the existing preview/mapping/checkpoint/undo workflow.

When first opening an imported public world, the WebCraft adapter creates a fresh Survival player with an empty inventory using the existing Player/spawn/enterWorld implementation. That new recipient state is saved privately to the destination world. It is never inserted into the public `.bhmap` file. Subsequent loads use the normal native save loader.

WebCraft data contract remains CS=16, CH=384, WORLD_VER=2, 460 Block IDs and 752 Item IDs at upstream revision `0107e601c3dfc03db509b15ee176b67ce6acee63`. This format does not renumber engine blocks or change engine chunk storage. Namespaces provide an explicit bridge across engines. Sponge `.schem` v1–3 and MCEdit Alpha `.schematic` use the existing PrismarineJS converters. `.nbt`, `.mca` and `.mcworld` remain unsupported.

## 2. File envelope

A `.bhmap` file is a single JSON object encoded as UTF-8, **without a BOM**, archive wrapper or whole-file gzip. Extension is `.bhmap`. Suggested media type is `application/vnd.blockhaven.map+json`; binary download is also allowed. Object keys must be unique. Producers MUST use integers for all numeric fields. Unknown properties are rejected at every object level in v1. Readers MUST reject unknown `formatVersion`; do not attempt to guess or silently downgrade.

Required root fields:

| Field | Value |
| --- | --- |
| `format` | `"blockhaven.bhmap"` |
| `formatVersion` | integer `1` |
| `manifest` | public metadata described below |
| `palette` | 1–4096 block entries |
| `chunks` | chunk records |
| `checksum` | whole-document checksum |

The JSON Schema defines the exact types and field whitelist. Schema validation alone is insufficient: the semantic validator MUST also check hashes, decompression bounds, palette references, geometry coverage and privacy restrictions.

## 3. Manifest

Required fields:

- `kind`: `"structure"` or `"world"`.
- `title`: nonblank public map title, at most 128 UTF-16 code units.
- `author`: exactly `{ "name": "Public Alias" }`, name at most 64 UTF-16 code units. It is an explicitly supplied public pseudonym, never the current account name/ID/email automatically.
- `license`: one of `CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `MIT`, `Apache-2.0`, `LicenseRef-All-Rights-Reserved`. This declares rights in the map, not permission to redistribute someone else's assets. Default is `LicenseRef-All-Rights-Reserved`; no redistribution license is assumed. More licenses require a future schema revision.
- `namespaces`: unique list of exactly the namespaces used by `palette`, no unused or undeclared namespaces. Namespace syntax: `[a-z][a-z0-9_.-]{0,63}`.
- `privacy`: exactly `"geometry-only"`.

For `structure`, require `size: [sizeX,sizeY,sizeZ]`; disallow `generator`. Each side is 1–512 and total volume at most 262144 cells. Local coordinates start at `[0,0,0]`. Source WorldEdit offset is not applied; placement is explicitly chosen by the recipient.

Structure manifests may additionally contain `minecraftDataVersion`, an integer recognized by the supported Prismarine minecraft-data tables. Preserve it when converting a Sponge map so named states are not relabeled with a different Minecraft version on export. It is prohibited for native worlds. Unknown DataVersion values are rejected, not guessed. WebCraft JSON carries it as `source.dataVersion` during intermediate conversions.

For `world`, require `generator: { "id":"webcraft", "revision":"0107e601c3dfc03db509b15ee176b67ce6acee63", "seed":123 }`; disallow `size`. Seed is a signed 32-bit integer. Only changed native columns are included, as in WebCraft; untouched terrain is generated using this exact revision and seed. Do not claim arbitrary forks/plugins generate identical terrain.

The v1 exporter omits biome arrays and plugin generation settings. Native columns reconstructed for this engine have 256 null biome entries; terrain blocks and metadata stay exact, while biome-dependent rendering may differ. Use native backups when that data must remain exact.

## 4. Block namespaces and palette

Each palette entry has only:

```json
{"block":"webcraft:stone","metadata":0,"nativeId":1}
```

or:

```json
{"block":"minecraft:oak_stairs[facing=north,half=bottom,shape=straight]","metadata":0}
```

- `block` is a namespaced technical identifier, at most 512 UTF-16 code units. Translation labels are never block IDs.
- For `webcraft`, require `nativeId` in 0–65535, native `metadata` in 0–255, and a plain block name with no bracketed states. The ID/name pair is checked against the pinned engine registry. Metadata is not truncated. Known names with a different ID are incompatible, not silently remapped. Unknown IDs can be represented as `webcraft:unknown_65535` with the original ID; they remain unsupported for gameplay.
- Other namespaces use names/states and require `metadata:0`; `nativeId` is forbidden. Minecraft property syntax is lowercase `[key=value,...]`. The importer only maps explicitly supported states. Mod namespaces remain reportable/round-trippable but are skipped during placement after explicit acknowledgment.
- Identical entry objects are forbidden. Entries may share a block name with different metadata. In a world, one native ID cannot have different names.
- v1 worlds use only `webcraft`; structure palettes may mix namespaces.
- Palette indices are local to this file and are **not engine Block IDs**. `nativeId` is a compatibility assertion, never an index into the file palette.

## 5. Chunk records

Every chunk has:

```json
{
  "origin":[0,0,0],
  "size":[2,1,1],
  "compression":"gzip",
  "encoding":"base64-u16le",
  "byteLength":4,
  "sha256":"<64 lowercase hexadecimal characters>",
  "data":"<base64 of compressed bytes>"
}
```

`origin` is `[x,y,z]`. Axes match WebCraft: +X east, +Y up, +Z south. Engine Y is internal 0–383; overworld HUD Y is internal Y minus 64. File coordinates use internal Y for worlds, local Y for structures. Supported world dimensions are `overworld`, `nether`, `end`.

Structure chunks partition the volume on a regular 16×16×16 grid. Every origin component is a nonnegative multiple of 16. Edge sizes MUST be `min(16, manifest.size[i] - origin[i])`. Chunks cannot extend outside the structure, overlap, duplicate or leave holes. There is no `dimension` field for structure chunks. These interchange chunks do not alter the engine's native column format.

World chunks require `dimension`, `size:[16,384,16]`, `origin:[cx*16,0,cz*16]`. Negative X/Z are allowed; coordinates are within ±1000000. Each dimension/column occurs at most once. A world may contain zero changed columns. Native save keys omit the `overworld:` prefix and use `nether:`/`end:` for other dimensions.

Decoded chunk bytes are **Uint16 little-endian palette indices**, exactly two bytes per cell, ordered:

```
linearIndex = localX + localZ*sizeX + localY*sizeX*sizeZ
byteOffset = linearIndex*2
```

Every index MUST be less than `palette.length`. Metadata is carried by the referenced palette entry. Do not confuse this ordering with WebCraft's native `idx3=(y<<8)|(z<<4)|x` implementation; for native 16-wide columns the two agree.

`compression` is `"none"` or `"gzip"` (RFC 1952). `data` is standard padded base64, canonical encoding. No zlib wrapper, ZIP, paths or external references are accepted. `byteLength` is the expected **decoded/uncompressed** length and MUST equal `sizeX*sizeY*sizeZ*2`. Decoders MUST enforce output limits before allocation/decompression and reject trailing uncompressed bytes/extra gzip members that exceed the exact expected output. They must never truncate a chunk to fit.

## 6. Checksums and canonicalization

Chunk `sha256` is SHA-256 of exactly the uncompressed index bytes. Check length and hash before interpreting palette references.

Root checksum is:

```json
{"algorithm":"sha256-bhcanonical-v1","value":"<64 lowercase hex characters>"}
```

Compute it over **all root fields except `checksum`**, including manifest, palette and chunk records (compressed base64 strings included), using BHCanonical v1:

1. Recursively sort object keys ascending by UTF-16 code-unit value. All v1 keys are ASCII, so ordinary ASCII ordering suffices. Preserve array order.
2. Serialize without whitespace. Quote strings according to JSON: escape quotation mark/backslash and control characters; emit other Unicode as UTF-8 without Unicode normalization. Use the shortest JSON escapes for backspace/form-feed/newline/carriage-return/tab, otherwise `\u00xx` for controls; hex digits lowercase. `/` is not escaped. Non-ASCII characters are emitted directly. Reject malformed UTF-8/unpaired surrogates for interoperability.
3. Numbers in v1 are bounded integers, written decimal without exponent or leading zeros; negative zero serializes as `0`. No NaN, infinity, floating point or numeric strings.
4. SHA-256 of these UTF-8 bytes gives `checksum.value`.

Example canonical serialization: `{"z":1,"a":[2,{"b":"x","a":3}]}` → `{"a":[2,{"a":3,"b":"x"}],"z":1}`.

This is a deterministic format-specific algorithm, not a claim to implement RFC 8785/JCS. Hashes detect corruption; **they do not authenticate the author or enforce a license**. Anyone who changes a file can recompute its hashes. No signing keys or tokens belong in a map.

## 7. Privacy and validation rules

Exporters MUST construct the public envelope from an allowlist, never serialize an account/save object and remove a few known secrets. Only block identities/metadata, geometry, public alias/license/title and the pinned generator seed may cross into v1. No original source attachment, tile JSON, player object, inventory, UUID, owner ID, auth fields or arbitrary extensions are allowed, even inside compressed content. Decoded data is an index array, not JSON or arbitrary metadata.

Public title/alias must be explicit. The reference implementation rejects `@`, URLs/path separators, control/markup characters, obvious auth-key words, phone-like strings and long token-like sequences. The validator also restricts technical identifiers and rejects obvious long credential-like block IDs. These checks cannot determine whether a person deliberately typed their real name or hid information inside otherwise valid geometry; users must supply a public alias and inspect what they choose to share. The implementation never reads an account profile to populate map author data.

Readers MUST reject forbidden extra fields instead of silently dropping them, so invalid private payloads are not accepted as safe `.bhmap`. Existing WebCraft/native formats are private backups and can contain player data; this privacy contract applies to `.bhmap`, not to every historical file format.

Baseline implementation limits:

| Limit | Value |
| --- | --- |
| File JSON bytes | 8 MiB |
| Aggregate decoded chunk bytes | 32 MiB |
| One decoded chunk | 196608 bytes |
| Structure cells / max side | 262144 / 512 |
| Palette entries / namespaces | 4096 / 64 |
| Structure chunks / changed world columns | 4096 / 64 |
| JSON nesting / node budget | 32 / 8000000 |
| Worker pool / deadline | 2 workers / 20 seconds per task |

These are safety limits, not an assurance every device reaches a target FPS. More capable implementations may impose stricter limits, but MUST report refusal and MUST NOT silently truncate. Parse/validate/decompress/convert in a worker; do not put these operations into a render loop. Run semantic validation before preview, storage or placement.

## 8. Reference tools and conversion

From the repository root, Node.js >=22.18:

```powershell
node api/blockhaven/bhmap/cli.mjs validate example.bhmap
node api/blockhaven/bhmap/cli.mjs convert source.schem island.bhmap --author "Builder Alias" --title "Island" --license CC-BY-4.0
node api/blockhaven/bhmap/cli.mjs convert island.bhmap island.json
node api/blockhaven/bhmap/cli.mjs convert island.bhmap island.schem
```

The converter refuses to overwrite output files (`wx`). Source extensions: `.bhmap`, `.webcraft`, `.json`, `.schem`, `.schematic`; outputs are the same set. Native world → schematic is not supported; use a selected structure. Unsupported blocks/states are reported, never silently changed to air/stone. Export requiring entity/tile loss refuses without the separate existing importer loss acknowledgment. `.bhmap` deliberately omits that data by its geometry-only contract and displays this fact before export.

WebCraft JSON stores public attribution under `publicMap:{title,author,license}`. Imported public worlds also store that allowlisted attribution under `meta.bhmapPublic` for subsequent native/world exports. Supported schematic writers attach a non-executable NBT compound `BHMap:{Title:string,Author:string,License:string}`; readers recover it. Other Minecraft tools may discard unknown tags. It is the redistributor's responsibility to preserve required attribution/license if an external tool strips it; the format does not grant relicensing rights.

In-game: **Import/Export bản đồ** → public title/author/license → choose `.bhmap` in export format, or **Xuất bản đồ mở .bhmap** for the current world. Default author is `Anonymous`, title `BLOCK HAVEN Map`, rights reserved. Server conversion uses the existing authenticated, owner-scoped map library. `POST /api/blockhaven/maps/convert?filename=world.webcraft&author=...&title=...&license=...` accepts octet-stream and returns `.bhmap` without persisting the private input. Per-library and world export endpoints accept `format=bhmap` with the same optional public fields and `compression=gzip|none`.

Reference modules: `api/blockhaven/bhmap/{validation,privacy,converter}.js`, `cli.mjs`; schema in `webcraft/map-format/`. Unit/API/browser tests and measured limits are recorded in CURRENT_STATUS.md. To add a format version, publish a new schema ID, keep old readers explicitly selectable and add cross-version fixtures before enabling it. Do not change v1 interpretation in place.
