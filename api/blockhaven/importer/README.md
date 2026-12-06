# Universal Map Importer — BLOCK HAVEN

Mở game bằng backend Node.js, chọn **Import/Export bản đồ** trên màn hình chính hoặc menu tạm dừng. Đăng nhập để phân tích file và dùng thư viện riêng trên máy chủ. Xuất WebCraft cục bộ vẫn dùng IndexedDB, không yêu cầu tài khoản. Giữ origin cũ để thấy save cũ.

## Sử dụng

1. Chọn `.bhmap`, `.webcraft`, `.json`, `.schem` hoặc `.schematic` → **Phân tích và lưu file**. File chỉ được lưu vào thư viện sau khi kiểm tra thành công; chưa sửa thế giới.
2. Đọc báo cáo các block/state và dữ liệu chưa chuyển đổi. File nguồn luôn tải lại nguyên byte được.
3. Trong world đang tạm dừng, chọn **Xem trước trong thế giới**. Khối xanh là block có mapping, hồng là phần sẽ bỏ qua. Map lớn xem mẫu tối đa 4.096 ô, không phải mô hình texture hoàn chỉnh.
4. Nhập tọa độ X/Y/Z theo HUD và chọn góc xoay. X/Z là góc nhỏ nhất của hộp đã xoay, Y là đáy. Offset WorldEdit được giữ trong dữ liệu nhưng người dùng chọn vị trí đặt rõ ràng; không tự cộng offset vào nhân vật.
5. Mặc định bỏ qua air và từ chối ghi đè block/container. Muốn thay thế hoặc đặt cả air phải bật riêng. Phần không tương thích cần xác nhận trước khi đặt. Chỉ đặt trong chunk đã tải gần nhân vật, không tự sinh map khổng lồ.
6. Checkpoint, backup cloud và journal IndexedDB hoàn tất trước khi sửa. Nút hủy phục hồi các thay đổi đã làm. **Hoàn tác lần đặt gần nhất** khôi phục native block/meta/biome/tile nếu chunk/container chưa bị sửa tiếp. Chỉnh sửa mới làm undo bị từ chối thay vì mất dữ liệu.
7. **Xuất vùng chọn** dùng hai góc A/B theo HUD. JSON giữ native tile/container. Lưu vùng chọn vào thư viện để tái sử dụng. **Xuất thế giới WebCraft** giữ metadata và các chunk đã sửa; terrain còn lại sinh từ seed như WebCraft.
8. File world được nhập thành world ID mới trên máy chủ, không đặt chồng vào world đang chơi. Quay về danh sách **Thế giới trên máy chủ** để mở bản mới.

Không xóa storage trình duyệt khi cần journal phục hồi. Khi cloud còn pending/xung đột, đồng bộ hoặc xử lý xung đột trước khi import. Backup per-world không thay thế bản sao SQLite ở nơi khác.

## Định dạng và phạm vi

| Định dạng | Đọc | Ghi |
| --- | --- | --- |
| `.bhmap` v1 | Public manifest/palette/chunk + schema/checksum/privacy | Hình học công khai; gzip/none, bí danh và giấy phép riêng |
| WebCraft native WORLD_VER=2 | Snapshot metadata/chunks, TypedArray object/mảng/base64, dimension | Envelope JSON hoặc gzip `.webcraft` |
| WebCraft JSON | `blockhaven.structure` / `webcraft.structure` v1; `blockhaven.world` v1 | `blockhaven.structure` / `blockhaven.world` v1 |
| Sponge `.schem` | v1, v2, v3; DataVersion có trong minecraft-data | v2 |
| MCEdit `.schematic` | Alpha, legacy numeric IDs/meta, AddBlocks | Alpha nếu mọi state biểu diễn được trong bảng legacy |
| `.nbt`, `.mca`, `.mcworld` | Chưa mở | Chưa mở |

WebCraft nguyên bản không có file exporter chuẩn trong clone này: “native” là snapshot IndexedDB `meta/chunks` hoặc `worlds:[một world], chunks`, không phải mọi JSON của mọi fork. Seed và registry phải cùng mốc WebCraft để sinh terrain giống nhau. Save ver<2 được giữ ở nguồn nhưng chưa chuyển đổi.

Sponge v1 thiếu DataVersion dùng bảng 1.13.2; v2/v3 yêu cầu DataVersion được nhận diện. MCEdit Alpha dùng bảng legacy Prismarine. Block mod/namespace khác, state không biểu diễn được, ID không biết đều báo rõ. Không suy đoán block tương đương theo màu. State cầu thang góc/trên, waterlogged, log ngang chưa map; complex native redstone/rail/piston không cho xoay khi chưa chứng minh đúng.

Prismarine có fallback unknown → air/stone, nên importer giữ palette/ID nguồn riêng và chỉ dùng kết quả cấu trúc/index phù hợp. Adapter v3 chuyển layout sang v2 cho phiên bản npm đã khóa, không ép palette sang block khác. Legacy stair shape được coi straight vì numeric metadata chỉ lưu facing/half; góc là kết quả láng giềng trong Minecraft. Tile/entity/biome Minecraft không được thực thi/chuyển gameplay; báo cáo và giữ file nguồn. Native JSON giữ tile value nguyên JSON; schematic export từ chối mất tile/entity trừ khi xác nhận.

## Schema v1

Ví dụ công trình, thứ tự tuyến tính `x + z*sizeX + y*sizeX*sizeZ`:

```json
{
  "format": "blockhaven.structure",
  "version": 1,
  "size": [2, 1, 1],
  "palette": [
    {"source": "webcraft", "id": 1, "name": "stone", "meta": 0},
    {"source": "minecraft", "name": "minecraft:oak_stairs[facing=north,half=bottom,shape=straight]"}
  ],
  "blocks": [0, 1],
  "tiles": [],
  "offset": [0, 0, 0]
}
```

Thay `blocks` bằng `data` base64 Uint16 little-endian palette indices khi xuất. `tiles` chứa `{pos:[x,y,z], value:{...}}` với tọa độ cục bộ. Native palette ID/tên phải khớp registry; Minecraft tên chứa namespace/properties. Giữ item IDs trong tile JSON.

World envelope: `{format:"blockhaven.world",version:1,worldVersion:2,meta,registry:[{id,name}],chunks:[{k,b,m,bi}]}`. `meta` là WebCraft metadata nguyên trường; `k` giữ `cx,cz` hoặc `dimension:cx,cz`; `b` là Uint16 LE base64 98.304 phần tử; `m` Uint8 base64 cùng số ô; `bi` 256 tên biome/null. Numeric arrays/JSON-stringified TypedArray objects được đọc để nhập snapshot nguyên bản. Không đổi CS=16 / CH=384 hay idx3. Unknown native IDs vẫn export/source round-trip được, nhưng không tạo world chơi với registry sai.

## Kiến trúc và giới hạn

- `schema.js`, `mapping.js`, `registry.json`: validation/canonical envelope, registry hash, báo cáo và mapping thuần; registry snapshot gắn mốc WebCraft `0107e601c3dfc03db509b15ee176b67ce6acee63`. Runtime kiểm tra SHA-256 danh sách ID/tên trước khi đặt.
- `nbt-guard.js`: gzip bounded + NBT scanner trước Prismarine; max depth 32 / 200.000 tags, kiểm tra độ dài trước cấp phát array. Không chấp nhận ZIP, Bedrock little-endian hoặc code trong file.
- `minecraft.js`: Prismarine read/write + Sponge/legacy adapter. `worker.js`/`pool.js`: Node worker tách parsing/nén khỏi HTTP event loop, tối đa 2 worker / 20 giây / heap 256 MB mỗi worker.
- `routes.js`: owner/auth/CSRF có sẵn, SQLite `bh_maps` lưu canonical gzip, báo cáo và source BLOB. Không DROP/migrate dữ liệu game. Tạo world mới qua stage/commit hiện hữu.
- `webcraft/js/importer/`: core plan theo cột chunk, browser worker, journal riêng IndexedDB, apply bằng World.setBlock hiện hữu, controller/UI. Không tạo mesh cho mỗi block; preview dùng một InstancedMesh và hộp giới hạn. Tạm hoãn SaveDB checkpoint trong lúc apply để không lưu nửa công trình.
- File 8 MB, giải nén/canonical JSON 32 MB, công trình 262.144 ô, cạnh 512, palette 4.096. Placement tối đa 64 chunk đã tải trong renderDist+1. Native snapshot 64 chunk đã sửa. Quá giới hạn bị từ chối toàn bộ, không xuất/nhập một phần.
- Thư viện riêng 200 file hoặc 256 MB; 10 upload/phút/owner. Tối đa tile JSON 2 MB / 4.096 entries. Không lưu/chạy Minecraft entity command hoặc script.
- Capture/apply yield khoảng mỗi 4 ms giữa các lô, journal lưu trước, lỗi/hủy khôi phục. Thời gian từng lệnh native lighting/meshing vẫn phụ thuộc phần cứng; không cam kết frame budget khi chưa profile thiết bị thật.

## API

Mọi route dùng cookie Arena và `X-BH-Owner` đúng user; POST cần `X-Arena-Request: 1` và cùng origin. Tiền tố `/api/blockhaven`:

| Phương thức | Route | Ý nghĩa |
| --- | --- | --- |
| GET | `/maps` | Danh sách riêng theo owner |
| POST | `/maps/import?filename=...` | `application/octet-stream`, phân tích và lưu |
| GET | `/maps/:id` | Báo cáo, filename và registry hash |
| GET | `/maps/:id/data` | Canonical structure để xem trước/đặt |
| GET | `/maps/:id/source` | File nguồn nguyên byte |
| GET | `/maps/:id/export?format=json\|webcraft\|schem\|schematic` | Export; `acceptLoss=1` nếu đồng ý bỏ entity/container |
| POST | `/maps/:id/create-world` | World native tương thích → world ID mới |
| GET | `/worlds/:id/export` | Snapshot native nhất quán từ SQLite, parse/nén trong worker |

401 chưa đăng nhập, 403 owner/origin, 404 không thuộc owner, 400 schema/format, 409 không thể chuyển đổi an toàn, 413 vượt giới hạn, 429 quá tải. Không tự retry tạo nhiều world khi mất ACK; kiểm tra danh sách trước khi tạo lại.

## Kiểm thử và nguồn

Từ workspace: `node --test api/blockhaven/importer.test.js api/blockhaven/importer-http.test.js qa/webcraft/importer-core.test.mjs`. HTTP test cần localhost, luôn dùng SQLite `:memory:`. Chạy thêm storage/locale hồi quy như CURRENT_STATUS.md. Playwright MCP chạy `qa/webcraft/importer-browser.js` trên QA port 5187, context riêng; fixture tổng hợp không chứa tài nguyên Minecraft. Benchmark `node qa/webcraft/importer-benchmark.mjs` là Node worker responsiveness, không phải FPS.

Dependencies khóa tại api/package-lock.json: prismarine-schematic 1.3.0, prismarine-nbt 2.8.0, minecraft-data 3.119.0. Giữ giấy phép MIT và attribution của các package/PrismarineJS; không tải asset Mojang. WebCraft MIT TomEageer, Three.js và media credits không đổi. `npm audit` hiện ghi 5 high ở chuỗi Socket.IO/ws có sẵn, không tự nâng các dependency khác trong nhiệm vụ importer.

Chuẩn .bhmap thêm Ajv 8.20.0 để thực thi JSON Schema 2020-12; schema nằm ở webcraft/map-format/bhmap.schema.json, hợp đồng/CLI tại MAP_FORMAT_SPEC.md ở workspace. .bhmap là bản chia sẻ hình học đã loại bỏ dữ liệu riêng, không thay native backup. Menu có bí danh/title/giấy phép, export `.bhmap` cho vùng chọn/map trong thư viện và world hiện tại. Endpoint `POST /maps/convert` chuyển riêng không lưu input; export hiện có nhận `format=bhmap`. Không tự lấy author từ tài khoản.

Nguồn chuẩn đã đối chiếu:

- [Prismarine Schematic](https://github.com/PrismarineJS/prismarine-schematic) — API đọc/ghi, palette/index.
- [Prismarine NBT](https://github.com/PrismarineJS/prismarine-nbt) — big-endian NBT parser/writer.
- [minecraft-data](https://github.com/PrismarineJS/minecraft-data) — DataVersion, block state và legacy mapping.
- [Sponge Schematic v3 specification](https://github.com/SpongePowered/Schematic-Specification/blob/master/versions/schematic-3.md) — layout Blocks/Palette/Data và offset.

Không coi main branch GitHub tương đương phiên bản npm; adapter được kiểm thử với phiên bản khóa. Mở rộng định dạng/mapping cần fixture round-trip và bằng chứng không đổi save trước khi bật.
