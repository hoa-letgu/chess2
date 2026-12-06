# BLOCK HAVEN — Lộ trình dựa trên WebCraft

Cập nhật: 2026-12-04 (Asia/Bangkok).
Nguồn: https://github.com/TomEageer/webcraft — commit 0107e601c3dfc03db509b15ee176b67ce6acee63.
Đã thực hiện giai đoạn 1–3, Importer/.bhmap/Community, Multiplayer Creative core, đo host/touch và nối BLOCK HAVEN vào sảnh. Mobile/PWA/Capacitor đã bổ sung và kiểm thử trình duyệt; còn nghiệm thu native/thiết bị thật. Giai đoạn 4 mới có khám phá giới hạn, chưa Waypoint; gameplay hải tặc cũ còn thiếu source.

## Kiến trúc hiện tại và hướng tích hợp

| Lớp | Hiện trạng kiểm tra | Cách phát triển sau này |
| --- | --- | --- |
| Ứng dụng cha | ui_chess/ React + TypeScript strict + Vite; api/ Node.js + SQLite | Chưa nối WebCraft vào sảnh/API; tránh tác động các game đang có |
| WebCraft | webcraft/index.html, Three.js r128, classic scripts dùng global scope, không build | Giữ lõi và thứ tự tải; ưu tiên plugin/adapter |
| Vòng đời | main.js điều phối init, input, tick, frame, save; FEATURES đăng ký ở các feat_*.js | Mở rộng qua hook; texture phải đăng ký trước khi tạo atlas |
| Thế giới | world.js, mesher.js, player.js, entities.js; chunk 16×16×384, culling mặt, ánh sáng/AO | Giữ sinh map, va chạm và định dạng khi tối ưu |
| Dữ liệu nội dung | blocks.js, recipes.js, textures.js, icons.js | Bảo toàn ID và khóa; bản dịch tách khỏi registry |
| Lưu trữ | save.js + main.js; IndexedDB, metadata world và chunk đã sửa, dữ liệu dimension/plugin | Thêm adapter máy chủ, giữ chế độ cục bộ và kiểm tra round-trip |
| UI/bản đồ | ui.js, creative.js, hud.js; minimap và bản đồ lớn đã có | Mở rộng lưu khám phá/waypoint thay vì viết lại bản đồ |
| Nội dung | Plugin Nether, End, redstone, làng, phép thuật, xây dựng, transport, model, particle | Kiểm tra năng lực sẵn có trước khi bổ sung |
| Media | assets/pack_tex.js, pack_snd.js; VoxeLibre; assets/CREDITS.md | Giữ attribution; không phân phối vanilla overlay cá nhân |

Đây là khảo sát có mục tiêu từ tài liệu, entrypoint và các đoạn dữ liệu/lưu trữ liên quan; chưa audit toàn bộ engine. Không coi tính năng upstream mô tả là đã kiểm thử đầy đủ.

## 1. Kiểm tra và chạy WebCraft nguyên bản — hoàn thành smoke test

- Clone riêng, ghi commit/license, đọc kiến trúc và entrypoint có chọn lọc.
- Không sửa file upstream hoặc cài lại các chức năng sẵn có.
- Kiểm tra cú pháp script; Playwright MCP: menu, tạo world, render, di chuyển, túi đồ, bản đồ, lưu và tải lại.
- Điều kiện đạt: bản upstream sạch, game khởi động và world QA lưu/tải được; ghi lỗi/cảnh báo và giới hạn kiểm thử.
- Kết quả cụ thể tại CURRENT_STATUS.md. Chưa phải chứng nhận mọi cơ chế sinh tồn hoạt động đúng.

## 2. Đổi tên BLOCK HAVEN và Việt hóa — hoàn thành phạm vi tiếng Việt

- Đã thêm từ điển tiếng Việt riêng, t/format có fallback khóa nguồn; hỗ trợ duy nhất tiếng Việt theo yêu cầu mới. Không thêm bộ chọn đa ngôn ngữ giả. Giữ thông tin WebCraft/TomEageer trong tác giả.
- Dịch nhãn hiển thị, không dịch ID item/block, tên hook hoặc khóa save.
- Chỉ nối sảnh game khi được yêu cầu trong phạm vi giai đoạn.
- Nghiệm thu đã đạt: menu/HUD/bản đồ/tên nội dung tiếng Việt, save gốc vẫn tải, 460 Block ID và 752 Item ID giữ nguyên; menu kiểm tra ở 1280×800 và 390×844 không tràn. Chi tiết kiểm thử tại CURRENT_STATUS.md. Ngôn ngữ bổ sung và điều khiển mobile đầy đủ chưa triển khai.

## 3. Lưu máy chủ Node.js + SQLite — đã triển khai và kiểm thử

- Tái dùng tài khoản/API hiện có sau khi khảo sát xác thực; thêm adapter lưu world, chunk, dimension và plugin, giữ IndexedDB offline.
- Quản lý quyền sở hữu, revision/xung đột, giao dịch, giới hạn kích thước và backup/restore. SQLite lưu dữ liệu không làm thay đổi format engine; không JSON.stringify TypedArray mà mất kiểu dữ liệu.
- Nghiệm thu: offline → server → tải lại giữ nguyên dữ liệu/ID; không truy cập world người khác; xử lý mất mạng, ghi trùng và phục hồi DB.

Kết quả giai đoạn 3: auth Arena dùng chung, Storage Adapter, cache/draft IndexedDB riêng, stage/commit revision, delta chunk, backup và khôi phục thành world mới đã có. Save ver<2 được giữ thay vì xóa. Kiểm thử backend, adapter và Playwright qua UI đạt; vận hành và giới hạn tại api/blockhaven/README.md và CURRENT_STATUS.md.

## 4. Lưu vùng khám phá và Waypoint — khám phá giới hạn đã có trong nhiệm vụ Mobile

- Tái dùng minimap/bigmap của hud.js; khảo sát dữ liệu khám phá thực tế trước khi thiết kế phần bổ sung.
- Lưu theo world/dimension/player; waypoint có tên, vị trí, màu, tùy chọn ẩn; đồng bộ qua adapter giai đoạn 3.
- Nghiệm thu: tải lại/đổi dimension không mất hoặc lẫn khám phá, marker đúng tọa độ; không thay terrain.

Nhiệm vụ Mobile ngày 2026-12-04 đã yêu cầu lưu/sync khám phá: tái dùng tile MiniMap, tối đa 256 tile gần đây/world hoặc room/user, giữ IndexedDB và SQLite. Đã kiểm tra reopen offline và Mobile cloud → PC. Waypoint và bản đồ khám phá không giới hạn chưa được triển khai; không coi toàn bộ giai đoạn 4 hoàn tất.

## 5. Import/Export WebCraft JSON và Minecraft — đã triển khai phạm vi ưu tiên

- Khảo sát exporter/importer có sẵn nếu có; định nghĩa envelope versioned bao quanh dữ liệu WebCraft hiện tại, không đổi payload lõi.
- Chốt phạm vi Minecraft trước khi code: edition/version, .mca/.nbt/.schem hay định dạng khác. ID của hai game khác nhau nên bắt buộc adapter mapping, không hứa tương thích Minecraft mọi phiên bản.
- Không phân phối texture/client Mojang. Kiểm tra file/kích thước, dữ liệu lỗi, block không hỗ trợ; preview và backup trước import, báo tổn thất chuyển đổi.
- Nghiệm thu: WebCraft export/import round-trip không mất dữ liệu; fixture Minecraft của định dạng đã chốt chuyển đổi có báo cáo rõ.

Đã có Universal Map Importer: native WebCraft WORLD_VER=2, WebCraft JSON, Sponge .schem v1–3 và MCEdit Alpha .schematic; export JSON/WebCraft nén, Sponge v2 và MCEdit khi biểu diễn được. Thư viện riêng lưu SQLite, file nguồn nguyên byte, mapping/version/schema, ghost preview, xoay/di chuyển theo tọa độ, đặt theo chunk, backup/journal và undo. Đã kiểm tra unit/API/Playwright và benchmark worker; chi tiết CURRENT_STATUS.md và api/blockhaven/importer/README.md. .nbt/.mca/.mcworld, chuyển entity Minecraft và map quá giới hạn hiện tại chưa triển khai. Tình trạng giai đoạn 4 xem mục riêng đã cập nhật theo nhiệm vụ Mobile.

## 6. Chuẩn map mở và website cộng đồng — đã triển khai bản self-hosted

- Đặc tả metadata manifest, version, license/tác giả, seed, dimension, checksum, ID registry/plugin requirements; giữ chunk payload gốc.
- Tái dùng import/export giai đoạn 5. Xây upload/download, preview, tìm kiếm, phiên bản map và báo cáo nội dung; kiểm tra file và quyền xuất bản.
- Nghiệm thu: map tải từ cộng đồng mở được trên bản hỗ trợ, thiếu plugin báo rõ; nội dung không thực thi script tùy ý; giữ attribution và kiểm tra giới hạn upload.

Theo yêu cầu riêng, đã xây dựng .bhmap v1 geometry-only: public manifest/tác giả/giấy phép, namespace/palette, chunk gzip/none, checksum, JSON Schema, validator/converter và tích hợp importer hiện có. Công khai MAP_FORMAT_SPEC.md/schema/ví dụ qua static endpoint không cần đăng nhập. Không đưa dữ liệu tài khoản/nhân vật/túi đồ/plugin vào map chia sẻ; native backup vẫn giữ riêng. Đây là mốc .bhmap trước khi bắt đầu kho cộng đồng; các chức năng cộng đồng được bổ sung ở nhiệm vụ tiếp theo bên dưới. Chữ ký tác giả chưa triển khai. Chi tiết kiểm thử/giới hạn tại CURRENT_STATUS.md.

Nhiệm vụ tiếp theo đã bổ sung Community Maps tại /blockhaven/community/: upload/download .bhmap, tìm kiếm/phân loại/preview, link ghim phiên bản, đánh giá/yêu thích, phiên bản bất biến, private/public và tạo bản chơi riêng. SQLite bhc_* lưu metadata, files hash-named lưu riêng ngoài webroot; quyền/file validation/quota/report/admin moderation đã có. OpenAPI 3.1.1 + token có scope, self-hosted và nhiều kho cấu hình bởi operator. Đã thử qua hai repository thực trong QA. Không có account federation, chữ ký tác giả, phân xử pháp lý tự động hay định dạng Minecraft bổ sung. Hướng dẫn tại api/blockhaven/community/README.md.

## 7. Trái ác quỷ, Haki và gameplay hải tặc — có map MIT thay thế; gameplay cũ chờ source

- Mã Blockhaven cũ đã được xóa theo yêu cầu trước; không giả định module cũ còn tồn tại. Khảo sát bản sao lưu/tài nguyên có nguồn gốc được người dùng cung cấp hoặc cho phép khôi phục trước khi tái sử dụng.
- Lập danh mục hành vi đã yêu cầu, so với hook attack/damageTaken/useItem/playerMove/save/load của WebCraft. Đăng ký nội dung mới bằng namespace, bổ sung sau ID hiện có.
- Ưu tiên tái dùng dữ liệu và logic độc lập có thể xác minh; chỉ viết adapter cần thiết, không kéo lại engine cũ. Kiểm tra giấy phép asset.
- Nghiệm thu: năng lực/Haki, cooldown, tương tác nước/sát thương, save/load và hiệu ứng qua plugin; world không bật plugin vẫn tương thích như đã đặc tả.

Người dùng đã yêu cầu chuyển 71 trái, Haki/kỹ năng, hải tặc/NPC/boss/tàu/đảo/kho báu/nhiệm vụ/bộ sưu tập từ block-haven-old. Hiện không tìm thấy thư mục này trong workspace hoặc các vị trí lân cận đã kiểm tra; chưa xác minh source/catalog/license, chưa chuyển mã hoặc tài nguyên. Đã đối chiếu hook WebCraft và ghi PIRATE_MIGRATION_AUDIT.md; cần đường dẫn nguồn đúng để tiếp tục, không tự dựng lại engine hoặc dữ liệu thay cho source.

Theo yêu cầu tìm nguồn thay thế, đã clone Pirate Seas MIT commit ccd1b045862887a216aa625e0a7ae50fe9492fe5 và chuyển thuật toán đảo/hull thành .bhmap với 6 đảo/bến/tàu lớn tĩnh; nút tạo world qua Importer, chọn Creative/Survival và lưu/chơi tiếp. Không chuyển engine/SDK hoặc coi đây là bản đầy đủ 71 trái/Haki/hải chiến. PIRATE_SOURCES.md và CURRENT_STATUS.md ghi nguồn, mapping, giấy phép và kiểm thử. Phần này thuộc giai đoạn7, không mở profile map multiplayer mới.

## 8. Multiplayer — đã triển khai profile co-op Creative + PvP

- Upstream có nút multiplayer bị vô hiệu hóa; lan/ bị git-ignore, không có bản prototype được phát hành trong clone. Không coi đây là multiplayer đã có.
- Khảo sát giải pháp trước khi chọn giao thức/thư viện; server có thẩm quyền, đồng bộ player/chunk/block/action, quyền và chống ghi đè. Tái dùng tầng lưu giai đoạn 3.
- Nghiệm thu: ít nhất hai client cách ly cùng seed/world, đào/đặt/di chuyển/năng lực đồng bộ, reconnect, xử lý trễ và server restart; chặn action sai quyền.

Đã tích hợp Node.js + Socket.IO hiện hữu, namespace riêng, tạo/tham gia bằng mã mời, 8 người/phòng, avatar, chunk gzip, đào/xây authoritative, PvP/HP/hồi sinh, chat, quyền, reconnect, SQLite và CAS theo ô/idempotency. Hai client Playwright đi qua UI và kiểm thử restart dữ liệu đạt. Không thay engine hoặc save cũ. Profile webcraft-core-coop-v1 dùng generator lõi, Overworld, vùng ±490 và 6 block xây dựng tĩnh. Chưa có Survival đầy đủ, mob/AI, fluid/redstone/container, plugin generation, dimension, nhập map vào phòng hoặc năng lực hải tặc; không đánh dấu các phần đó hoàn thành. Chi tiết: api/blockhaven/multiplayer/README.md và CURRENT_STATUS.md.

## 9. Tối ưu PC và Mobile — đã benchmark host và bổ sung cảm ứng, chờ đo thiết bị thật

- Lập baseline theo thiết bị và tình huống; profile CPU/GPU, mesh, draw calls, bộ nhớ, generation và I/O trước khi thay đổi.
- Tái dùng culling/atlas/streaming hiện có; chỉ tối ưu điểm nghẽn đo được, cân nhắc worker/pool theo bằng chứng, không đổi engine để đạt chỉ tiêu trên giấy.
- Bổ sung cảm ứng và UI responsive vì upstream hiện cần bàn phím/chuột; đo điện thoại thật, chất lượng tự điều chỉnh có giới hạn.
- Mục tiêu dự kiến: PC 60 FPS, mobile 30–60 FPS; chưa phải kết quả. Nghiệm thu phải ghi cấu hình/backend/resolution, p50/p95 frame time, memory/chunk và test phiên dài; so sánh terrain/va chạm/save trước/sau.

Đã đo trước/sau trên i3-1315U/Intel UHD/WebGL2: FPS/frame time, JS heap/typed arrays, CPU TaskDuration, GPU query, draw/triangles, generation/mesh/streaming, Socket.IO và SQLite tạm. Tái dùng culling/atlas/streaming hiện có; không đổi thuật toán terrain/mesher. Thêm cấu hình Mobile, giảm resolution có giới hạn, monitor/export JSON, joystick/look/touch actions/inventory/chat/menu, cache packet theo revision. Playwright PC + Mobile giả lập, đa chạm và online hai client đã kiểm tra; 57 test và build đạt. PERFORMANCE.md công khai phương pháp và số liệu, nêu cả các chỉ số không cải thiện. Chưa nghiệm thu điện thoại thật, phiên dài, map lớn hoặc 64 người đồng thời; không coi giai đoạn hiệu năng mọi thiết bị đã hoàn tất.

## Mở rộng Mobile/PWA/Capacitor — 2026-12-04

Đã dùng chung WebCraft, bổ sung nút/map multi-touch, preset Auto/Low/Medium/High, lưu nền/offline, khám phá 256 tile theo world/room/user, PWA public shell và wrapper Android/iOS Capacitor. Native auth dùng cùng Arena/SQLite qua HTTPS, không engine mới hoặc thay dữ liệu. 68 test, browser Mobile/PWA/cloud/PC–Mobile/backup/conflict, strict build và cap sync đã đạt. MOBILE.md hướng dẫn triển khai/build/signing.

Chưa nghiệm thu native binaries hoặc điện thoại thật: SDK tại ổ D mới có Android 35, thiếu Android 36/JDK 21 đã xác minh; ADB bị Windows chặn và Xcode cần Mac. FPS Mobile/pin/nhiệt/phiên dài, system lifecycle/gesture và import/export native chờ thiết bị. Nút kỹ năng chỉ có hook, không coi đã có trái/Haki. Phần khám phá thuộc yêu cầu Mobile; Waypoint chưa được yêu cầu.

## Quy tắc qua giai đoạn

### Nối vào sảnh — đã yêu cầu và kiểm thử 2026-12-04

Thẻ BLOCK HAVEN trong thư viện 17 game, tìm kiếm/yêu thích/nhóm Giải trí, mở toàn trang cùng origin, nhận cookie Arena và nút về sảnh chờ lưu. Có Vite proxy và dùng chung Node production. Không tích hợp engine vào React hoặc bàn xu. Build/17 regression test và Playwright PC/Mobile giả lập qua cả Vite/bản build đạt; xem CURRENT_STATUS.md và MOBILE.md. Chưa kiểm thử thiết bị vật lý.

Chỉ chuyển khi người dùng yêu cầu, phạm vi đã rõ, kiểm thử phù hợp đã đạt và CURRENT_STATUS.md được cập nhật. Không tự triển khai tất cả lộ trình trong một thay đổi.
