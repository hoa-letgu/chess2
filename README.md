# Board Arena

**Block Crush:** chọn thẻ trong sảnh/nhóm Giải trí để chơi Xếp khối 8×8 hoặc bảy bài Ghép khuôn, hỗ trợ chuột/cảm ứng, lưu ván và kỷ lục cục bộ. Xem [luật và kiểm thử](qa/blockcrush/README.md).

**Cấu trúc thư mục:** xem [PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md). Danh mục game nằm tại `ui_chess/src/features/library/catalog.ts`; ảnh kiểm thử cũ ở root đã chuyển sang `qa/screenshots/legacy/`.

**BLOCK HAVEN đã có trong sảnh:** chọn thẻ game ở thư viện/nhóm Giải trí để mở toàn màn hình, dùng chung tài khoản và quay về sảnh sau khi lưu. Hướng dẫn Vite/backend và Mobile tại [MOBILE.md](MOBILE.md).

**BLOCK HAVEN Mobile/PWA/Android/iOS:** dùng chung WebCraft, joystick/đa chạm và Low/Medium/High/Auto. Hướng dẫn cài PWA, cấu hình HTTPS và build Capacitor tại [MOBILE.md](MOBILE.md). Chưa chạy native trên thiết bị thật tại máy phát triển hiện tại.

Multi-game web application with a React, strict TypeScript, Vite and Tailwind frontend in ui_chess/ and a Node.js API in api/.

## Development

Use Node.js 22.18 or newer. Run npm ci in each application directory. Start the API with npm run dev in api/, then start the frontend with npm run dev in ui_chess/. See PUBLIC-HOSTING.md for network setup and api/arena/OPERATIONS.md for operations.

## Validation

Run npm run build in ui_chess/ for strict type checks and the production build. Run npm test in api/ for server tests. Individual frontend game test commands are listed in ui_chess/package.json. Use temporary test data and preserve production accounts and databases.

## BLOCK HAVEN

**Quần đảo hải tặc:** mở nút cùng tên trên màn hình chính, đăng nhập và chọn Sáng tạo/Sinh tồn để tạo thế giới riêng từ bản map 6 đảo. Phần đảo/công trình được chuyển từ Pirate Seas MIT, giữ nguồn và giấy phép. Có bến/tàu tĩnh; chưa có trái ác quỷ/Haki/hải chiến hoặc phòng online cho map này. Xem [nguồn và phạm vi tích hợp](PIRATE_SOURCES.md).

**PC/Mobile:** chọn **Cài đặt → Hiệu năng và cảm ứng** để đổi preset, bật điều khiển touch hoặc bảng đo/export JSON. PC mặc định giữ chất lượng cũ; Mobile tự chọn Balanced. Xem [benchmark trước/sau và giới hạn phép đo](PERFORMANCE.md). Số đo Mobile hiện là giả lập trên PC, chưa phải điện thoại thật.

**Multiplayer:** đăng nhập, chọn **Multiplayer · Chơi cùng bạn bè**, tạo phòng và gửi mã mời. Chủ phòng cấp quyền tại **Esc → Thành viên / quyền**. Hỗ trợ tối đa 8 người, đồng bộ nhân vật/chunk/đào/xây, PvP tùy chọn, chat, reconnect và SQLite. Bản đầu là Creative co-op với 6 block tĩnh; chưa đồng bộ toàn bộ Survival. Hướng dẫn và giới hạn tại [Multiplayer](api/blockhaven/multiplayer/README.md).

Run start-blockhaven.cmd for the Node.js + SQLite backend and WebCraft-based game (default http://127.0.0.1:5186/blockhaven/). Local saves stay in IndexedDB; server worlds use the existing Arena accounts. See api/blockhaven/README.md for storage, backups, restore and preserving the browser origin of old saves. Current progress is in CURRENT_STATUS.md.

The public, geometry-only `.bhmap` interchange format is documented in [MAP_FORMAT_SPEC.md](MAP_FORMAT_SPEC.md), with [JSON Schema](webcraft/map-format/bhmap.schema.json) and a [CC0 example](webcraft/map-format/example-structure.bhmap). When running the backend, these are served without login under `/blockhaven/map-format/`. Validate with `node api/blockhaven/bhmap/cli.mjs validate map.bhmap`; convert with `node api/blockhaven/bhmap/cli.mjs convert input.schem output.bhmap --author "Public Alias" --license CC-BY-4.0`. Private native backups remain separate.

**Community Maps:** open `/blockhaven/community/` or use the game's Community Maps button. Uploads begin private; owners may publish permitted maps, append immutable versions and share pinned links. Search/categories, previews, ratings/favorites and private play copies are included. The self-hosted OpenAPI endpoint is `/api/blockhaven/community/v1/openapi.json`. Metadata stays in SQLite; validated map files live outside the web root. See [deployment, API, repositories, security and backup instructions](api/blockhaven/community/README.md). Current upload limit is 8 MiB per `.bhmap`.
