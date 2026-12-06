# Quy tắc phát triển BLOCK HAVEN trên WebCraft

## Phạm vi và nguồn gốc

- Nguồn chuẩn: https://github.com/TomEageer/webcraft, bản phát triển tại webcraft/, đối chiếu nguyên gốc bằng commit đã ghi.
- Mốc gốc đã kiểm tra: 0107e601c3dfc03db509b15ee176b67ce6acee63. Không tự cập nhật upstream; ghi commit trước/sau nếu được yêu cầu cập nhật.
- Dự án cha vẫn có ui_chess/ (React + TypeScript strict + Vite) và api/ (Node.js + SQLite). Bảo toàn các game khác, thay đổi người dùng, tài khoản, xu và dữ liệu thật.
- Chỉ thực hiện giai đoạn người dùng yêu cầu. Giai đoạn 1–3, Universal Map Importer (5), chuẩn .bhmap, Community Maps (6), chuyển nội dung hải tặc (7), Multiplayer (8), benchmark/tối ưu PC–Mobile (9), Mobile/PWA/Capacitor và nối vào sảnh đã được yêu cầu. Giai đoạn 7 đang chờ source cũ chưa tìm thấy. Giai đoạn 4 mới có phần lưu/sync khám phá trong nhiệm vụ Mobile; Waypoint chưa được yêu cầu. Tiếng Việt là ngôn ngữ duy nhất hiện hỗ trợ.
- Đọc CURRENT_STATUS.md và mục tương ứng trong ROADMAP.md trước nhiệm vụ. Không spawn agent nếu người dùng chưa yêu cầu.
- Nguồn hải tặc thay thế đã được người dùng cho phép tìm/clone/tích hợp: Pirate Seas MIT commit ccd1b045862887a216aa625e0a7ae50fe9492fe5. Đọc PIRATE_SOURCES.md trước khi mở rộng; chỉ chuyển module/map tương thích, giữ LICENSE, không nạp engine hoặc SDK network thứ hai. Bản map 6 đảo không đồng nghĩa đã có 71 trái/Haki/gameplay nguồn cũ.

## Tái sử dụng và đọc mã tiết kiệm

- Tận dụng tối đa WebCraft. Không viết lại chức năng đã có, không thay engine, không chuyển toàn bộ sang TypeScript/React/Babylon hay đổi hệ build khi chưa được yêu cầu.
- Bản gốc là classic JavaScript + Three.js, không cần npm install hoặc build để chơi. TypeScript trong dự án cha vẫn phải strict.
- Đọc README và docs/ARCHITECTURE.md trước; dùng rg tìm điểm vào, đọc đúng module/đoạn liên quan. Không đọc toàn bộ source, bundle hoặc dữ liệu texture base64 khi không cần.
- Ưu tiên hook FEATURES và các registry sẵn có; plugin chỉ đăng ký ở top level, khởi tạo theo vòng đời hiện hữu. Giữ thứ tự script và đăng ký.
- Thay đổi nhỏ, có mục đích; không refactor, thêm dependency hay tối ưu ngoài phạm vi. Không sửa bản gốc chỉ để che cảnh báo khi đang kiểm tra baseline.

## Hợp đồng dữ liệu bắt buộc

- Giữ Block ID, Item ID/tên khóa, thứ tự đăng ký, Chunk Format, seed, tọa độ, metadata, dữ liệu plugin và tương thích save.
- Block ID là số theo BLOCKS.length; item dùng khóa chuỗi trong ITEMS và stack.id. Không đổi tên kỹ thuật để dịch giao diện.
- Chunk gốc: CS=16, CH=384; idx3=(y<<8)|(z<<4)|x; blocks Uint16Array, meta/light Uint8Array. Không ép về chunk 16³ của game cũ.
- WORLD_VER=2; IndexedDB webcraft phiên bản DB 1, stores worlds/chunks; giữ cả dữ liệu dimension và plugin. Không nhầm phiên bản DB với phiên bản world.
- Phần mở rộng tương lai dùng dữ liệu bổ sung/adapter có namespace, không ghi đè schema lõi. Mọi chuyển đổi phải có backup, round-trip và kiểm tra không mất dữ liệu.
- Baseline upstream tự xóa world ver<2; giai đoạn 3 đã bỏ hành vi này, giữ save cũ và chỉ ẩn bản chưa tương thích. Không đưa hành vi xóa tự động trở lại.

## Giấy phép

- Giữ webcraft/LICENSE (MIT, Copyright 2026 TomEageer), README, assets/CREDITS.md và thông báo giấy phép Three.js.
- Media có giấy phép riêng, chủ yếu CC BY-SA 3.0/4.0: giữ nguồn/tác giả, ghi sửa đổi và áp dụng điều kiện chia sẻ tương ứng cho media phái sinh khi phát hành.
- Không coi MIT của mã game là giấy phép chung cho mọi media. Không đưa tài nguyên Minecraft/Mojang hoặc assets/vanilla/ cá nhân vào kho/phân phối.

## Kiểm thử và cập nhật tiến độ

- Ưu tiên Playwright MCP nếu có: đi qua UI thông thường, dùng dữ liệu QA/origin riêng, không xóa storage của người dùng. Multiplayer phải dùng hai phiên độc lập.
- Tách kiểm tra cú pháp, smoke test, kiểm thử dữ liệu, build dự án cha và benchmark. Không báo đã kiểm tra tất cả từ một smoke test.
- WebCraft nguyên bản không có build hoặc bộ unit test game được cấu hình; tools/package.json chỉ phục vụ công cụ tùy chọn, test hiện là placeholder. Không chạy tool tải tài nguyên proprietary.
- Nếu sửa TypeScript/tích hợp UI, chạy type check/build tương ứng; nếu sửa API, chạy test liên quan với DB tạm. Không bỏ qua lỗi hoặc suppress kiểm tra.
- Đo hiệu năng phải ghi thiết bị/backend/độ phân giải, phân biệt giả lập với điện thoại thật và mục tiêu với kết quả. Không hứa FPS từ headless/software renderer.
- Sau mỗi nhiệm vụ, cập nhật CURRENT_STATUS.md: phạm vi, file thay đổi, kiểm thử/kết quả, hạn chế, quyết định và bước tiếp theo. Cập nhật ROADMAP.md khi trạng thái giai đoạn thay đổi. Nếu bị chặn, ghi rõ thay vì tự chuyển giai đoạn.

## Quy ước bản dịch giai đoạn 2

- Bản dịch tại webcraft/js/locales/vi.js; adapter t/format tại js/i18n.js; áp tên hiển thị registry bằng plugin js/locale-labels.js. CSS hỗ trợ nhãn dài tại css/localization.css.
- Không dịch chuỗi người chơi nhập. format chỉ thay phần tĩnh; giữ escape HTML tại vị trí gọi. Không dùng MutationObserver dịch cả DOM hoặc ghi đè tên thế giới/vật phẩm tùy chỉnh.
- Mỗi chuỗi mới phải có bản dịch và giữ đủ placeholder. Thêm nội dung mới phải cập nhật từ điển tên block/item, không đổi ID để khớp bản dịch.
- Chạy node --test qa/webcraft/locale.test.mjs từ workspace và kiểm tra cú pháp script nếu sửa bản dịch. Bộ kiểm tra QA dùng TypeScript đã có trong ui_chess/node_modules để đọc AST, không thêm dependency vào WebCraft.

## Lưu trữ giai đoạn 3

- Tái dùng auth/cookie và SQLite Arena; dữ liệu world ở bảng bh_*. Không tạo tài khoản mặc định hoặc chạy test trên DB thật.
- Game gọi SaveDB facade, không gọi HTTP/SQL. Giữ IndexedDB webcraft cũ; cache trực tuyến riêng theo owner/world. Mọi thay đổi wire codec phải giữ little-endian và TypedArray chính xác.
- Máy chủ là nguồn chính: revision/CAS, stage rồi commit atomic, ACK idempotent. Không tự ghi đè khi xung đột; cứu cache thành local trước khi loại batch xung đột. Không xuất bản draft collecting chưa hoàn tất.
- Backup/restore không ghi đè tệp/world đang dùng. Giữ origin cũ để thấy save IndexedDB; không tự di chuyển giữa origin hoặc xóa dữ liệu trình duyệt.
- Kiểm tra storage: node --test api/blockhaven/storage.test.js qa/webcraft/storage-adapter.test.mjs; đọc api/blockhaven/README.md trước khi thay persistence. Nếu sửa hook SaveDB.save, cập nhật kiểm tra tương thích và chạy Playwright qua UI với context riêng.

## Universal Map Importer — giai đoạn 5

- Đọc api/blockhaven/importer/README.md và MAP_FORMAT_SPEC.md. Chỉ mở .bhmap v1, .webcraft/.json, Sponge .schem v1–3 và MCEdit Alpha .schematic. .nbt/.mca/.mcworld chờ giai đoạn sau được yêu cầu và kiểm thử.
- Dùng PrismarineJS và adapter Sponge v3; giữ palette nguồn vì parser có fallback mất block. Block thiếu mapping phải báo và bỏ qua sau xác nhận, không thay bằng air/stone. Export không biểu diễn được phải từ chối.
- Không đổi registry/ID/format engine. registry.json phải đối chiếu 460 block thực tại runtime. Không thêm block giả để che khác biệt Minecraft.
- Parse/nén/giải nén/plan trong worker có giới hạn. Đặt theo native chunk, yield theo thời gian, không import từng mesh/block vào scene.
- Snapshot toàn world tạo world ID mới. Đặt công trình cần checkpoint và journal trước khi ghi; không tự ghi đè block cũ. Undo phải kiểm tra hash chunk/container để giữ các chỉnh sửa mới.
- Giữ file nguồn nguyên byte, quyền theo owner, SQLite bh_maps và IndexedDB journal riêng; không xóa save hoặc thư viện người dùng khi test. Tạo fixture/context/DB riêng.
- Chạy importer.test.js, importer-http.test.js, qa/webcraft/importer-core.test.mjs cùng kiểm tra storage/locale liên quan; Playwright theo qa/webcraft/importer-browser.js. Không lấy benchmark Node worker làm FPS game.

## Chuẩn bản đồ mở .bhmap

- MAP_FORMAT_SPEC.md và webcraft/map-format/bhmap.schema.json là hợp đồng công khai v1; giữ parser cũ nếu thêm phiên bản mới. Không sửa ý nghĩa v1 âm thầm. Schema/spec/example CC0-1.0 chỉ áp dụng tài liệu và ví dụ, không cấp lại giấy phép game/map khác.
- .bhmap chỉ chứa hình học/public manifest qua allowlist; tuyệt đối không đóng gói owner/account, player, túi đồ, tile/container, token, chat hoặc plugin JSON. Native backup vẫn giữ dữ liệu cũ; không thay nó bằng bản chia sẻ giảm dữ liệu.
- Bí danh/title/giấy phép công khai phải nhập riêng hoặc tái dùng attribution .bhmap đã kiểm tra; không lấy tên đăng nhập/email từ auth. Không tự cấp CC0 cho map. Giữ attribution trong JSON/native world và compound BHMap của schematic.
- Kiểm tra JSON Schema + duplicate keys/UTF-8 + checksum toàn file/chunk + kích thước giải nén + phủ chunk/palette trước lưu/preview. Không coi SHA-256 là chữ ký tác giả.
- Dùng api/blockhaven/bhmap/ cho codec/validator/converter, worker importer hiện có cho HTTP. Không thêm giải nén/parse trong render loop. CLI không ghi đè đầu ra.
- Kiểm thử bhmap.test.js, bhmap-http.test.js, importer/storage/locale hồi quy và qa/webcraft/bhmap-browser.js. Community Maps dùng lại chuẩn này; không tự mở thêm định dạng.

## Hiệu năng và Mobile — quy tắc giai đoạn 9

- Đọc PERFORMANCE.md và JSON trong qa/webcraft/ trước khi thay thuật toán. Giữ terrain/mesh/physics/save; preset thay chất lượng hiển thị, không thay dữ liệu. Cài đặt mới ở blockhaven.performance.v1, giữ tùy chỉnh gốc khi chuyển preset.
- Ưu tiên addon js/performance/ và hooks hiện có. Điều khiển touch dùng cùng input/player controller và kiểm tra server; giải phóng khi cancel/blur/chuyển màn hình. PC không bị ép bật touch hoặc giảm chất lượng.
- Benchmark cùng seed/cảnh/viewport/backend, ghi thời gian warm-up/sample. Mobile giả lập dùng CPU/GPU PC không đại diện điện thoại thật. JS heap không phải toàn RAM, GPU scene timer không phải % GPU. Đừng suy FPS khi bay/phiên dài từ đo đứng yên ngắn.
- Chạy performance-settings.test.mjs, multiplayer/storage/maps/locale hồi quy, touch-browser.js, multiplayer-browser.js với mobileFriend và build. Cache packet theo revision phải giữ snapshot cũ bất biến khi edit xảy ra; kiểm tra invalidation/receipt/CAS sau tối ưu.

## Mobile/PWA/Capacitor

- BLOCK HAVEN là LibraryGame/catalog riêng, không là ArenaGame có bàn xu. Thẻ sảnh mở cùng origin `/blockhaven/?from=arena`; addon lobby.js chỉ hiện nút về sảnh cho entry này, await lưu trước khi rời. Không nhét engine vào React/iframe hoặc mở thêm auth. Vite cần proxy /blockhaven và /api/blockhaven tới cùng ARENA_API_TARGET như Arena/socket. Production cùng Node đã serve WebCraft trước SPA fallback. Bảo trì catalog ẩn thẻ sảnh, không cưỡng bức dừng world/phòng đang chơi.

- Đọc MOBILE.md trước khi sửa đóng gói hoặc lifecycle. Dùng chung `webcraft/`; `mobile/www` và assets native được sinh bằng prepare/sync, không sửa bản copy. Giữ Capacitor 8 và lockfile, không tự nâng major/engine.
- Addon trong `js/platform/`, điều khiển trong `js/performance/`. Không sửa terrain/mesher/registry để phục vụ wrapper. Local assets theo pwa-assets allowlist, không đóng gói vanilla/.env/DB/session.
- Native API cần operator bật BH_MOBILE_API và HTTPS; BH_MOBILE_DEV chỉ localhost/emulator ngoài production. Token Arena chỉ RAM/BHSession cho BLOCK HAVEN, không mở admin/ví hay phát token Community. Không cấu hình server.url để tải cả game từ xa.
- Lưu nền phải nhả touch và pointer lock, await save/cache; không hứa OS force-kill luôn lưu kịp. PWA không cache API/private data hoặc tự reload giữa ván; không xóa IndexedDB khi cập nhật shell.
- Khám phá là namespace feat.bh_exploration/bhmp_exploration, tối đa 256 tile, không thay format chunk hoặc .bhmap. Chưa có Waypoint. Mọi API/map share vẫn giữ quyền và loại dữ liệu cá nhân.
- Chạy mobile.test.js, mobile-platform/package tests, hồi quy storage/maps/multiplayer/locale. Playwright mobile-browser, mobile-cloud-browser, touch-browser và multiplayer-browser({mobileFriend:true}); phân biệt Chrome giả lập, cap sync, native build và thiết bị thật. Android SDK/ADB và Mac/Xcode thiếu phải ghi rõ, không né bảo vệ Windows.

## Multiplayer — giao thức và dữ liệu

- Đọc api/blockhaven/multiplayer/README.md trước khi sửa. Tái dùng Socket.IO/Arena cookie, namespace /blockhaven và SQLite bhmp_*; không thêm engine cũ hoặc một hệ auth/room độc lập khác.
- Profile hiện là Creative co-op lõi + PvP, không coi toàn bộ Survival/plugin đã online. Giữ registry, chunk native và save chơi đơn. Mở thêm block động/crafting/mob cần có mô phỏng authoritative và kiểm thử riêng trước khi cho dùng.
- Server quyết định block, quyền, HP, revision và receipt; client không gửi bulk chunk/terrain để ghi đè. Giữ CAS theo ô/expected và ACK UUID atomic; không rollback delta mới hơn khi tải snapshot.
- Chạy multiplayer.test.js, qa/webcraft/multiplayer-client.test.mjs và hồi quy storage/maps/locale/hosting. Playwright dùng hai context cách ly qua UI; DB tạm và không xóa world thật. Đo nén/worker riêng với FPS.

## Community Maps — quyền và dữ liệu

- Đọc api/blockhaven/community/README.md trước khi sửa API/storage. Tái dùng Arena auth và .bhmap worker; không thay engine/ID/save cũ. Community file bytes ở ổ đĩa riêng ngoài static root, SQLite bhc_* chỉ lưu metadata/quyền/phiên bản/tương tác.
- Mặc định riêng tư, công khai phải xác nhận quyền và giấy phép chia sẻ cho mọi phiên bản. Giữ author/license của file, không tự lấy username từ auth. Báo cáo bản quyền riêng tư, chỉ admin phiên cookie xử lý ẩn/khôi phục; không tuyên bố kiểm chứng pháp lý tự động.
- Tất cả list/detail/version/preview/download/play phải kiểm tra ACL; URL riêng tư không cấp quyền. Phiên bản bất biến, update/version dùng revision CAS. Play tạo world đích riêng và receipt UUID trong cùng giao dịch; không sửa map nguồn.
- Bearer token chỉ có scope read/write/interact, hash trong DB, raw hiện một lần, hết hạn/thu hồi; không dùng token Community cho ví/quản trị Arena, không cho token phát hành token khác. Cookie write cùng origin + CSRF. CORS exact allowlist, không wildcard/forward cookie sang kho ngoài.
- Nhiều repository chỉ do operator cấu hình. Duyệt kho ngoài bằng browser credentials:omit/redirect:error; không thêm proxy fetch URL tùy ý/SSRF. Tải file kho ngoài vẫn phải validate tại máy chủ cục bộ trước lưu/chơi. Quản lý private/auth của mỗi kho độc lập.
- File được hash, ghi tạm + fsync + rename trước commit metadata; không tin tên client hoặc phục vụ blob theo hash qua static. Không GC file trực tiếp khi server đang ghi. Sao lưu/khôi phục phải gồm SQLite và thư mục blobs khớp nhau.
- API mô tả trong community/openapi.js, public tại /api/blockhaven/community/v1/openapi.json. Khi đổi route/schema/scope phải cập nhật OpenAPI và test liên quan.
- Chạy community.test.js và importer/bhmap/storage/locale hồi quy. Playwright theo qa/webcraft/community-browser.js dùng hai server QA/context riêng; không đăng map thật hoặc thay quyền người dùng thật để test.
