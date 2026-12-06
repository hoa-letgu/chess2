# BLOCK HAVEN — Tiến độ hiện tại

Cập nhật: 2026-12-06 (Asia/Bangkok).
Nhiệm vụ mới nhất trong dự án cha: sửa màu và chất liệu Ghép khuôn Block Crush theo ảnh mẫu mới. Trạng thái BLOCK HAVEN không đổi sau lần nối sảnh; Android/iOS native vẫn chưa nghiệm thu thiết bị hoặc build nhị phân.

## Block Crush — màu/chất liệu v2 theo ảnh mẫu, 2026-12-06

- Thay màu nhạt/vân nét SVG bằng bộ texture riêng: nền gỗ ép nâu vàng hạt nhỏ, lòng khuôn walnut/hổ phách tối, sáu mặt gỗ sơn màu có thớ dọc. Thứ tự trên bài mặc định đúng ảnh: vàng trên, cam trái, xanh rêu phải, tím dưới trái, xanh dương dưới phải, đỏ cam đáy. Thêm cạnh dày, cạnh tối theo từng màu, highlight và bóng tiếp đất.
- Atlas được tạo bằng built-in image_gen từ mô tả vật liệu; không lấy screenshot/asset game thương mại. Nguồn qa/blockcrush/generated/material-atlas-source.png; tám WebP 384×384 tại public/blockcrush/materials-v2, tổng 281.014 byte (~274 KiB). Prompt, cách tạo và credit tại materials-v2/CREDITS.md; prepare-materials.mjs dùng Sharp đã có để tách ô/nén, không thêm dependency. Nền SVG cũ được giữ nhưng không còn là consumer hiện tại.
- wood-materials.ts dùng chung palette/texture/tint cho WoodPiece và mảnh đã ghép trong MosaicStage, sửa lỗi chất liệu mảnh đã đặt từng bị phủ vân nâu lên màu. woodwork.css đổi nền/độ hạt, lòng bảng điểm và bóng. BlockCrushGame nạp base CSS trước CSS theme để chữ/nút trên nền sáng đúng độ tương phản. Không sửa engine, shape/level ID, schema/key save, auth/xu/API/SQLite hoặc WebCraft.
- Playwright MCP materials-browser.js đạt qua UI với SQLite/context QA riêng: sáu tên material đúng vị trí; tám response WebP đều 200; kéo chuột/hoàn tác giữ màu vàng, không còn preview/ghost sau thả; CDP touch + reload/chơi tiếp giữ material vàng ở trong khuôn. PC 1440×1000, Mobile giả lập 390×844; thêm 320×740, 768×1024, 844×390 không tràn ngang; pageErrors=[]. materials-browser-report.json, materials-desktop.png, materials-mobile.png và materials-inlaid.png. Đã xem ảnh và chỉnh nền từ hạt thô/cam quá đậm sang hạt nhỏ/màu nâu vàng.
- Strict TypeScript + Vite build đạt (materials-build.log); cảnh báo bundle chung lớn có trước được giữ. Smoke riêng bản production do Node phục vụ đạt: đúng sáu material, đặt mảnh vàng giữ màu, pageErrors=[]; ảnh crop màn chơi thực tế materials-stage.png. Chỉ nghiệm thu giao diện/texture và thao tác liên quan, không chạy lại toàn bộ game/API hoặc tuyên bố benchmark FPS. Mobile vẫn là Chrome giả lập, chưa thiết bị thật. Không cần restart API cho lần đổi giao diện này; cần tải UI mới/refresh trình duyệt. Đã dừng server QA của nhiệm vụ.

## Block Crush — màn ghép gỗ theo ảnh mẫu, 2026-12-06

- Sửa điểm chưa sát yêu cầu: Ghép khuôn dùng nền gỗ sáng, chữ nổi, bảng tiến độ lõm, khuôn hình liền với thành vát/bóng đổ và mảnh gỗ màu nằm rải quanh khuôn. Không hiển thị bàn lưới hoặc khay ô vuông trong chế độ này. Không đưa giao diện TikTok, số IQ giả hay nội dung quảng cáo vào game.
- Nút CHƠI NGAY mở Ghép khuôn với bài chữ thập 24 ô/sáu mảnh mới, Xếp khối 8×8 chuyển sang lựa chọn riêng. Bài mới được append index 6, không chèn/xáo trộn sáu ID khuôn cũ; số hiển thị bắt đầu 1/7 từ bài mới rồi tiếp nối bài cũ. Giữ khóa localStorage và schema cũ. Không sửa auth/API/SQLite/WebCraft hoặc luật Xếp khối.
- MosaicStage.tsx tách bố cục khuôn/hitgrid/mảnh rời; WoodPiece.tsx vẽ một outline liền cho từng mảnh thay các viên rời; wood-shapes.ts dựng đường biên bỏ cạnh trong. woodwork.css và public/blockcrush/woodwork.svg tạo mặt gỗ có hạt/vân bằng SVG/CSS riêng, không tải media ngoài. BlockCrushGame kết nối lại input/save/undo/rotate sẵn có. Hitgrid vẫn truy cập bàn phím, cho phép neo tại ô ngoài silhouette nếu góc trên trái rỗng của mảnh đặt hợp lệ; kiểm tra này đã phát hiện và sửa qua UI.
- Playwright MCP qa/blockcrush/woodwork-browser.js đạt: mặc định khuôn chữ thập, sáu mảnh rời, không còn board-frame/tray, kéo chuột + undo, đặt đủ sáu mảnh để thắng/chuyển khuôn; Mobile CDP touch kéo và reload/chơi tiếp giữ mảnh đã đặt. Kiểm tra 390×844, 320×740, 768×1024, 844×390 không tràn ngang; Xếp khối vẫn có 64 ô. pageErrors=[]; woodwork-report.json, woodwork-desktop.png và woodwork-mobile.png. Mobile là Chrome giả lập, chưa thiết bị thật.
- **8/8 unit đạt**, kiểm tra bảy khuôn (sáu cũ + một mới) đều có tiling không chồng lấn; thêm kiểm tra diện tích outline để không mất phần hình khi bỏ lưới. Log woodwork-tests.log; **strict TypeScript + Vite build đạt** tại woodwork-build.log, giữ cảnh báo bundle lớn có trước. Smoke bản build qua Node trên Mobile giả lập mở khuôn và đặt mảnh thành công, pageErrors=[]. Kiểm tra riêng fixture save level 0 cũ qua UI khôi phục đúng 4 ô đã ghép/3 mảnh còn lại. Desktop 1440×1000 nút Gợi ý nằm trọn trong viewport. Báo cáo browser.js/edge-browser.js trước đó là baseline giao diện cũ; woodwork-browser.js là nghiệm thu UI hiện tại. Chưa đo FPS. Các server QA dùng database/context riêng và được dừng sau nghiệm thu.

## Block Crush và tổ chức thư mục — 2026-12-06

- Đã tìm tài liệu App Store/Google Play: nhiều sản phẩm cùng tên có luật khác nhau. Chọn Xếp khối 8×8 (khay ba mảnh, hàng/cột xóa đồng thời, combo, không xoay) và thêm Ghép khuôn theo ảnh người dùng (sáu khuôn 6×6, cho xoay, không xóa hàng). Sáu khuôn đều có tiling không chồng lấn và nghiệm thu được lời giải bằng engine. Nguồn/luật/giới hạn tại qa/blockcrush/README.md.
- Giao diện gỗ nâu, logo/nút vàng nổi, khối sáu màu có vân gỗ bằng CSS, cover SVG tự thiết kế. Không tải media thương mại hay thêm SDK/dependency. Chơi bằng kéo thả chuột/cảm ứng hoặc chọn khối rồi chạm ô; có preview, gợi ý hướng hiện tại, hoàn tác một nước, sáng khi xóa, âm thanh tùy chọn, pause/help/kết quả và native dialog hỗ trợ focus/Escape.
- ID blockcrush, thẻ thứ 18 trong sảnh/nhóm Giải trí, lazy-load như các game solo. API catalog/admin maintenance thêm mục solo; từ chối tạo bàn cược. Không sửa đăng nhập, ví, SQLite người dùng, server room engine hoặc WebCraft.
- Tự lưu một ván gần nhất với schema validation ở localStorage blockcrush.save.v1; kỷ lục Xếp khối riêng blockcrush.best.v1. Ghép khuôn không nâng kỷ lục Xếp khối. Khôi phục sau reload, pause khi blur/ẩn trang và hủy kéo khi cancel. Chưa có đồng bộ cloud, PvP hoặc save nhiều ván; ván mới thay bản lưu trước, undo không tồn tại sau reload. Nếu storage bị cấm vẫn chơi được và hiển thị cảnh báo.
- Mã mới trong ui_chess/src/games/BlockCrush/: engine.ts, storage.ts, BlockCrushGame.tsx, BlockPiece.tsx, BlockModal.tsx, block-crush.css, engine.test.mjs; asset public/blockcrush/cover.svg; QA riêng qa/blockcrush/. App.tsx chỉ đăng ký lazy entry/điều hướng; game-types và API catalog/test được cập nhật.
- **Sắp xếp thực tế:** tách danh mục và phân loại khỏi App.tsx/GameLobby vào features/library/catalog.ts; chuyển GameLobby.tsx, GameCard.tsx và lobby.css về cùng features/library, cập nhật mọi import runtime. Chuyển 21 PNG ở root vào qa/screenshots/legacy, có migration.json trước/sau; không xóa ảnh. docs/PROJECT_STRUCTURE.md mô tả trách nhiệm và quy ước mở rộng, README liên kết mục mới. Giữ các tài liệu/hợp đồng được AGENTS tham chiếu ở root; không đổi game ID, URL, khóa save hay di chuyển DB/upstream/mobile. Không coi đây là refactor toàn bộ API/engine.
- **20/20** engine + hồi quy OceanEater/TicTacToe đạt (Block Crush 7 bài): biên/overlap/immutable, xóa row+column giao nhau, combo, khay, đủ sáu khuôn, xoay cứu trạng thái, validate/round-trip save. **8/8** game-maintenance/public-hosting đạt: catalog 18 mục, ACL/bảo trì, solo không có bàn xu, origin/hosting. SQLite/context QA riêng. Một lần chạy đầu bị sandbox chặn localhost EACCES; chạy lại với quyền localhost phù hợp, không sửa/suppress kiểm tra. Log tại qa/blockcrush/engine-tests.log và api-tests.log.
- **Playwright MCP qua UI:** PC 1440×1000, chuột/tap/undo, reload tiếp tục ván, help/pause/Escape, xoay/giải khuôn đầu/sang khuôn hai; Mobile Chrome giả lập 390×844, kéo thật qua CDP touch và chạm để đặt; thêm 320×740, tablet 768×1024, ngang 844×390 không tràn ngang. Edge fixture chỉ ở context QA: bàn phím xóa hàng, giữ kỷ lục 777, hết chỗ đặt/chơi lại và quay sảnh mở Ocean Chomp. Cover 200, pageErrors=[]; browser-report.json/edge-report.json và ảnh cùng thư mục. Một locator hồi quy trỏ class cũ được chỉnh về class thật rồi chạy lại đạt.
- Strict TypeScript + Vite build đạt, giữ cảnh báo bundle chung >500 KB có trước. Smoke riêng bản build do Node phục vụ đạt: catalog 18 game, Block Crush solo, mở từ sảnh và đặt khối/lưu thành công, pageErrors=[]; production-report.json. Đã thêm npm run test:blockcrush và dừng các server QA do nhiệm vụ tạo. Không benchmark FPS hoặc nghiệm thu điện thoại/native thật. Cần restart API hiện đang chạy và tải/build UI mới để catalog mới xuất hiện. ROADMAP BLOCK HAVEN không đổi vì nhiệm vụ này thuộc game/sảnh khác.

## Ocean Chomp — thiết kế lại 2026-12-06

- Đã đọc tham khảo Fish Go.io 2 trên App Store/Google Play và sáu ảnh người dùng gửi. Chọn hướng sinh tồn để giữ trò hiện có: 10 vành cung, sức mạnh ăn cá và tiến hóa. Chưa thêm gameplay gom/hợp nhất đàn, PvP, fake leaderboard hoặc mua hàng.
- Tạo bộ hình riêng bằng built-in image_gen: atlas trong suốt 12 cá phong cách 3D, nền biển/san hô và ảnh thẻ sảnh. WebP local tổng 767.948 byte (~750 KiB), atlas 4×3 ô 362px; 10 loài dành cho tiến hóa, các loài săn mồi/boss có hình riêng. PNG nguồn và prompt đầy đủ tại qa/ocean/generated và REDESIGN.md; credit tại ui_chess/public/ocean-eater/art-v2/CREDITS.md. Renderer vẫn Canvas 2D, không thêm engine 3D.
- Làm lại menu toàn màn, nút chơi nổi, hồ sơ cá/sức mạnh, thời gian thật của lượt/cá đã săn, hiệu ứng ăn/tiến hóa/bọt item, thanh tiến hóa, bản đồ đúng 10 vành cung/vị trí thật, bộ sưu tập 10 loài xem theo kỷ lục, cài đặt âm thanh/chỉ số, tạm dừng và kết quả. Cá giữ chiều đứng, lật trái/phải theo hướng bơi; camera giảm vùng cát trống. Lưu settings riêng ocean-eater.settings.v2 và giữ key kỷ lục ocean-eater-best.
- Không sửa engine.ts, luật sức mạnh/va chạm/buff/respawn/boss, đăng nhập/SQLite/xu hoặc WebCraft. Bộ sưu tập là thông tin tiến hóa theo thành tích thiết bị, không phải mua/đổi skin để tăng sức mạnh. Điều khiển PC, kéo trên canvas/joystick, boost đa chạm, cancel/lost capture/blur được kiểm tra; có joystick cả Mobile ngang. Nút header cảm ứng tối thiểu 44×44 ở các viewport đã kiểm.
- File: ui_chess/src/games/OceanEater/{OceanEaterGame,OceanMenu,OceanDialogs,FishPortrait}.tsx, species.ts, ocean-renderer.ts, fish-art.ts, ocean.css; ui_chess/src/App.tsx dùng ảnh cover mới; assets art-v2 và QA. Module giao diện/renderer tách riêng, không dồn thêm vào engine.
- **7/7** unit engine + hợp đồng atlas đạt (qa/ocean/redesign-tests.log): đủ 10 vùng, ăn/thua, tiến hóa, khiên, boost/biên, hồi item, thắng boss; alpha/ô vuông/cell-index/tất cả hình tiến hóa. Strict TypeScript + Vite build đạt (redesign-build.log), giữ cảnh báo bundle lớn có trước.
- **Playwright MCP qua UI**, backend/SQLite QA và context riêng: giữ kỷ lục cũ 1800, collection 10 loài/xem trước, map 10 vành, ăn cá power tăng, pause 1,2 giây không tăng thời gian tương ứng, settings tạm dừng và lưu sau mở lại. Mobile CDP đa chạm điều hướng+boost tiêu hao thể lực rồi touchCancel phục hồi; dọc 390×844/ngang 844×390 đều có điều khiển, không tràn; thêm 320×740/tablet 768×1024, PC 1440×1000. Tải hình 200, pageErrors=[]. Báo cáo redesign-browser-report.json, redesign-responsive-report.json và ảnh cùng thư mục qa/ocean.
- Kiểm tra riêng qua UI: bơi trái đến khi bị cá lớn ăn, hiện số sức mạnh/cá đã ăn/kỷ lục và bấm CHƠI LẠI trở về playing; redesign-result-report.json/ảnh result Mobile. Đã xem ảnh menu PC/Mobile, collection, map, ăn cá, chỉnh lỗi selector SVG tác động icon và hướng cá bị lật ngược. Chưa chơi thủ công đủ 10 vùng hoặc tới màn thắng; logic thắng được unit test.
- Giới hạn: Mobile là Chrome giả lập trên PC, chưa có đo FPS/pin/thiết bị thật. Hình nền là minh họa, biên có va chạm vẫn theo engine. Lưu trên thiết bị là kỷ lục/cài đặt, không bổ sung save toàn bộ ván. ROADMAP BLOCK HAVEN giữ nguyên vì đây là nhiệm vụ game khác.

## WORMZILLA.IO — bộ sưu tập skin 2026-12-06

- Đã tìm nguồn trên mạng và tải Snake Sprites 2D của Bas de Reuver/BdRGames, trang gốc OpenGameArt xác nhận CC0. Chỉ trích xuất 4 PNG head/blob xanh/vàng 64px, giữ nguyên byte, đóng gói local cho Lục Ngọc/Vàng Mật. Nguồn/giấy phép tại ui_chess/public/wormzilla/skins/CREDITS.md; ZIP/ảnh tham chiếu tại qa/wormzilla/references. Không dùng skin thương mại hoặc hotlink ảnh.
- Tổng 15 skin: 5 màu cũ ID 0–4, hai sprite CC0 và 8 mẫu canvas riêng (Cyber, Ngân Hà, Hàn Băng, Phượng Lửa, Rồng Hoàng Kim, Đế Vương Bóng Đêm, Cầu Vồng Tinh Vân, Thiên Long Tinh Tú). Hiếm/Sử thi/Huyền thoại/Thần thoại là nhãn hình thức; tất cả miễn phí, không unlock/lootbox/giá xu/quyền sở hữu giới hạn hoặc buff gameplay.
- Bộ chọn có tên, thẻ màu, bộ lọc và preview cùng renderer với trận; dùng được trước đăng nhập, hỗ trợ responsive Mobile. Nhớ lựa chọn theo trình duyệt localStorage wormzilla.skin.v1; chưa đồng bộ lựa chọn giữa thiết bị/tài khoản. Nhập sai ID về skin mặc định. Máy chủ giữ màu skin cũ và bổ sung skinId cho snapshot; người khác thấy cùng mẫu. Không sửa physics, luật va chạm/điểm/tăng tốc, auth, DB, số dư hoặc WebCraft.
- File: ui_chess/src/games/Wormzilla/{skins.json,skins.ts,skin-renderer.ts,SkinPreview.tsx,SkinWardrobe.tsx,WormzillaGame.tsx,wormzilla.css}, tsconfig.app.json bật resolveJsonModule; api/arena/wormzilla-engine.js và wormzilla.test.js; 4 asset/CREDITS, WORMZILLA.md và QA harness/report/ảnh. Catalog JSON dùng chung frontend/Node, cần giữ trong source triển khai backend. Cache canvas đốt theo biến thể, ảnh tải local một lần.
- **7/7** test WORMZILLA đạt (qa/wormzilla-skins-tests.log), gồm mọi skin cùng tốc độ/điểm, ID cũ, giá trị sai, food palette 5 màu và 2 socket nhận đúng skin 11/14; strict TypeScript + Vite build đạt (wormzilla-skins-build.log), cảnh báo bundle lớn cũ không suppress.
- Hồi quy cuối **15/15** đạt (qa/wormzilla-skins-regression.log): WORMZILLA + game-maintenance + public-hosting, không suppress lỗi kiểm tra. Máy chủ QA và các context đã đóng sau kiểm thử.
- **Playwright MCP**, SQLite/tài khoản tạm, hai context cách ly: 15 skin, hai bộ lọc mỗi bộ 5, chọn sprite CC0, chọn Rồng Hoàng Kim rồi reload vẫn chọn 11; Mobile 390×844 chọn Thiên Long Tinh Tú 14, không tràn ngang; đăng ký qua UI và vào cùng phòng, capture snapshot nhận từ WebSocket của cả hai đều có cặp 11/14 cùng màu. 12 response ảnh đều 200 (các lần tải/refresh/context), pageErrors=[]. qa/wormzilla/skins-browser.js, skins-browser-report.json, skins-desktop.png, skins-mobile.png, skins-online.png; đã xem ảnh để kiểm tra bố cục.
- Giới hạn: Mobile là giả lập Chrome trên PC, không phải điện thoại thật hoặc benchmark tải 16 người. Không có đồng bộ tủ đồ theo account, skin trả phí hoặc đổi giữa lượt. Cần restart API và tải/build UI mới trước khi sử dụng catalog đầy đủ. Không thay đổi giai đoạn BLOCK HAVEN/ROADMAP.

## Trạng thái

Đã triển khai và kiểm thử giai đoạn 1–3, phạm vi ưu tiên giai đoạn 5, chuẩn .bhmap và Community Maps self-hosted của giai đoạn 6, Multiplayer profile đầu của giai đoạn 8 và nối vào sảnh ui_chess/. Giai đoạn 7 đã có map MIT thay thế; phần gameplay nguồn cũ chưa chuyển vì thiếu source được chỉ định. Giai đoạn 4 có phần khám phá giới hạn được yêu cầu trong Mobile, chưa có Waypoint; giai đoạn 9 đã đo host và bổ sung cảm ứng/PWA/wrapper. Các kết quả lịch sử được giữ bên dưới, không thay thế kết quả nhiệm vụ mới nhất.

| Giai đoạn | Tiến độ |
| --- | --- |
| 1. WebCraft nguyên bản | Đã chạy smoke test |
| 2. BLOCK HAVEN + tiếng Việt | Đã triển khai, giữ 460 Block ID / 752 Item ID |
| 3. Node.js + SQLite | Đã triển khai, kiểm tra backend/adapter/Playwright |
| 4. Khám phá + Waypoint | Khám phá 256 tile gần đây đã lưu/sync trong nhiệm vụ Mobile; chưa có Waypoint |
| 5. Import/Export | Đã có Universal Map Importer: WebCraft, JSON, .schem, .schematic |
| 6. Chuẩn mở + cộng đồng | .bhmap v1 + Community Maps self-hosted, OpenAPI/nhiều kho đã triển khai |
| 7. Hải tặc/Haki/trái ác quỷ | Đã có bản đồ 6 đảo từ Pirate Seas MIT; chưa chuyển 71 trái/Haki/NPC/boss cũ |
| 8. Multiplayer | Creative co-op lõi + PvP đã kiểm thử; chưa có Survival/mô phỏng động đầy đủ |
| 9. Tối ưu PC/Mobile | Benchmark host + cấu hình/cảm ứng đã kiểm thử; điện thoại thật và phiên dài chưa đo |

## Nối vào sảnh Board Arena — nhiệm vụ mới nhất 2026-12-04

- Đã thêm BLOCK HAVEN vào LibraryGame, danh mục API và thư viện trang chủ (17 trò), nhóm Giải trí, tìm kiếm/yêu thích. Tái dùng icon WebCraft. Thẻ mở cùng origin `/blockhaven/?from=arena` toàn trang, không nạp engine vào React/iframe, không qua popup chọn bàn cờ/Bot/xu. Không thêm Blockhaven vào engine ArenaGame hoặc ví/cược.
- Cookie đăng nhập Arena được WebCraft nhận qua Storage Adapter cũ. Thế giới local vẫn ở cùng origin/IndexedDB; không tự chuyển sang cloud hoặc xóa dữ liệu. Addon `js/platform/lobby.js` hiện nút Về sảnh game trong title/pause khi đi từ sảnh; nhả điều khiển, chờ save/cache, rời phòng đúng giao thức rồi về `/`. Native và URL chơi độc lập không hiện nút này.
- Vite proxy thêm `/blockhaven` và `/api/blockhaven` tới cùng ARENA_API_TARGET như Arena/socket. Production dùng static WebCraft hiện có trên cùng Node, trước SPA fallback. Không mở thêm server auth. Bảo trì quản lý qua catalog/admin và ẩn thẻ sảnh, không ngắt world/phòng đang hoạt động; URL độc lập vẫn giữ cách truy cập cũ.
- File: ui_chess/src/App.tsx, game-types.ts, game-lobby.tsx, vite.config.ts; api/arena/game-maintenance.js và hai regression test; WebCraft index/locales/mobile-vi và platform/lobby; QA storage-preview có tùy chọn BH_QA_LOBBY, lobby-browser.js; tài liệu AGENTS/ROADMAP/README/MOBILE và inventory PWA được sinh lại. Không sửa engine, registry, schema world/account/xu.
- Strict TypeScript + Vite build đạt (`qa/webcraft/lobby-build.log`), còn cảnh báo bundle >500 KB đã có. **17/17** kiểm tra maintenance/hosting/locale/mobile-platform đạt (`lobby-regression.log`); cú pháp 90 script HTML và 10 module đạt, vanilla tùy chọn không tải.
- **Playwright MCP qua UI**, SQLite/tài khoản QA riêng: danh mục 17, tìm kiếm/nhóm Giải trí/yêu thích, đăng ký tại sảnh → WebCraft tự nhận tài khoản, về sảnh. Mobile giả lập 390×844: tạo Creative world, quay về sảnh sau lưu, vào lại cùng world, không tràn ngang; pageErrors=[]. Cùng harness đạt trên bản build chung Node `127.0.0.1:5187` và Vite proxy `127.0.0.1:5179` → backend QA. Báo cáo `lobby-browser-report.json`, `lobby-vite-report.json`, ảnh `lobby-mobile.png`.
- Vận hành: khởi động lại backend để catalog có BLOCK HAVEN, tải lại sảnh. Nếu backend 3001, Vite dùng mặc định; nếu dùng start-blockhaven.cmd cổng 5186, đặt ARENA_API_TARGET=http://127.0.0.1:5186 trước npm run dev. Production build lại ui_chess và chạy entry public như cũ. Không chạy hai tiến trình API trên cùng SQLite. Hướng dẫn tại MOBILE.md.
- Chưa kiểm tra điện thoại vật lý ở nhiệm vụ này; các giới hạn native/hải tặc/Multiplayer ở mục trước vẫn giữ. Phiên PWA cũ cần cập nhật shell để có nút về sảnh; không xóa IndexedDB để cập nhật.

## Mobile/PWA/Capacitor — nhiệm vụ trước 2026-12-04

### Phạm vi và triển khai

- Giữ chung WebCraft classic JS/Three.js cho Web/PC/Android/iOS. Không đổi terrain/mesher/controller, 460 Block ID, 752 Item ID hoặc native chunk/save. UI touch tiếp tục dùng input/player controller hiện có; landscape/portrait, joystick, vuốt camera, multi-touch, nhảy/lên, xuống, chạy, đào/đặt, túi đồ/hotbar, chat/menu và nút đánh riêng. Nút kỹ năng gọi hook module, báo chưa trang bị khi không có; không tự bổ sung gameplay Haki/trái ác quỷ nguồn cũ.
- Tận dụng MiniMap/World Map và hudGetTile; thêm kéo/pinch map lớn. Namespace `feat.bh_exploration` lưu tile chunk đã đi qua mỗi 2 giây, tối đa 256 tile gần đây. Local/cloud metadata giữ theo SaveDB cũ; phòng có bảng SQLite `bhmp_exploration` theo room/user và IndexedDB riêng để giữ tile chờ. Không phải map vô hạn hoàn chỉnh hay fog bảo mật, chưa có Waypoint. Phiên bản metadata chưa hiểu được giữ nguyên.
- Preset Auto/Low/Medium/High dùng lại eco/balanced/high để giữ cài đặt cũ. Render distance 2/3/4 và pixel ratio 0,75/1/1,5, adaptive floor 0,5; PC mặc định custom. Không đổi thuật toán engine hoặc công bố FPS mới khi chưa benchmark thiết bị thật.
- PWA có manifest/icon, shell asset inventory và service worker chỉ cache nội dung public, không API/private data. Có nút cài hoặc lưu rồi cập nhật, không tự reload giữa ván, không xóa IndexedDB. Tài nguyên public khoảng 3,95 MB/108 file ở lần prepare cuối; native bridge được bundle riêng, kích thước APK/IPA chưa đo.
- `mobile/` có Capacitor 8.6.3, App plugin 8.1.2, project Android và iOS/SPM, prepare/sync/build scripts, lockfile. Tài nguyên nằm cục bộ, không server.url, copy theo allowlist và giữ license; không đóng gói vanilla/.env/DB/token. AAB từ chối dev/cleartext hoặc backend rỗng; cấu hình hiện kiểm thử là offline shell, chưa đặt URL production thay operator.
- Native dùng cùng Arena auth/SQLite/backend, opt-in BH_MOBILE_API, HTTPS production, exact app origins, RAM-only BHSession. Không mở quyền wallet/admin/phát token Community; cập nhật OpenAPI cho phương thức native, giữ cookie Web và scoped Bearer Community. iOS capacitor:// routing và guard đăng nhập tách ở adapter; không sửa engine.
- Lifecycle theo visibility/pagehide/offline/App appStateChange/backButton: nhả touch và pointer lock, tạm dừng, đợi save/cache; tự lưu Mobile 15 giây và thử lại khi có mạng. Đã tìm và sửa lỗi menu PC không bấm được khi mất mạng do vẫn giữ pointer lock. Reconnect/conflict vẫn dùng receipt/CAS, không ghi đè server; OS force-kill/offline chưa ACK không được bảo đảm lưu giây cuối.

### Kiểm thử nhiệm vụ này

- **68/68** unit/integration/regression đạt, `qa/webcraft/mobile-regression.log`: Mobile auth/HTTPS/opt-in/revoke/owner, socket native và giới hạn map, binary fetch, iOS custom scheme, lifecycle/unlock, package/unsafe release, cùng storage/importer/bhmap/community/multiplayer/pirates/locale/performance/accounts/backups/maintenance/hosting. SQLite/filestore QA riêng, không xóa hoặc sửa world thật.
- **Playwright MCP cảm ứng**, Chrome Windows giả lập 390×844 và 844×390: joystick/look đa chạm, bay lên/xuống, palette → hotbar, đào/đặt, chat và monitor; không tràn ngang/kẹt phím/pointer lock, pageErrors=[]. `touch-browser.js`, ảnh `touch-portrait.png`, `touch-landscape.png`. Đây là phép kiểm UI/input, không phải đo Android/iOS thật.
- **PWA offline**: worker control, 109 cache entries (108 public files + inventory), API cache rỗng; ngắt mạng, reload, tạo world offline, pan/pinch map, save/quit/reload/reopen giữ world và khám phá. `mobile-browser.js`, `mobile-browser-report.json`, `mobile-offline-landscape.png`, pageErrors=[]. Chưa tự động kiểm UI cài trên Safari hoặc cập nhật app từ store.
- **Mobile cloud → PC**: tạo tài khoản/world Creative qua UI Mobile, nhận item, ngắt mạng giữ pending, nối lại commit, đóng phiên rồi đăng nhập PC; cùng world ID/seed/inventory/khám phá. `mobile-cloud-browser.js`, `mobile-cloud-report.json`, pageErrors=[].
- **Hai người PC–Mobile**: tạo/mời/cấp quyền, avatar, di chuyển, đào/đặt, PvP, chat, offline/reconnect, joystick và chat từ Mobile. `mobile-multiplayer-report.json`, pageErrors=[]. Sửa harness pause để click lấy pointer lock trước khi thoát trong trường hợp tab PC chưa có lock; không gọi trực tiếp RPC để thay tương tác UI.
- **Storage browser hồi quy**: block xây/đào, inventory, backup/restore thành bản mới, offline batch, reconnect và hai phiên ghi xung đột; giữ cache thành bản local trước khi lấy lại server. `mobile-storage-report.json`, pageErrors=[].
- Cú pháp **89 lượt script HTML** + **10 module backend/đóng gói** đạt, `mobile-syntax.json`/`mobile-syntax.mjs`. Bốn overlay vanilla tùy chọn không tồn tại được ghi riêng và không tải/đóng gói. Parent strict TypeScript + Vite build đạt, `mobile-build.log`; còn cảnh báo bundle >500 KB có từ trước, không suppress.
- `npm run prepare:web -- --offline` và `npx cap sync` Android/iOS thành công; Capacitor App được tìm thấy trên hai nền tảng. `npm audit` của mobile đạt 0 vulnerability sau khóa dependency/transitive tar; cap doctor chỉ xác nhận dependency/project Android và báo không có Xcode, không coi đây là native compile.

### File, giới hạn và bước tiếp theo

- Frontend: `webcraft/js/platform/{runtime,config,native-bridge,exploration,map-touch,lifecycle,pwa}.js`, Socket.IO local/license, `js/locales/mobile-vi.js`; sửa touch/settings/preset labels/CSS, storage UI guard, multiplayer network và hai HTML. PWA manifest/worker/inventory/icons, thông báo Capacitor riêng tại assets/licenses; CREDITS gốc giữ nguyên. Backend: mobile-auth, exploration, routes, Community auth/OpenAPI, multiplayer runtime, Arena allowRequest, `.env.example`. Wrapper dưới `mobile/`; tài liệu `MOBILE.md`, README, AGENTS/ROADMAP và mục tiến độ này.
- Đã kiểm tra lại môi trường: ANDROID_HOME/ANDROID_SDK_ROOT trỏ `D:\mobile\Android\Android\Sdk`, platform cao nhất 35/build-tools 35.0.0, chưa có Android 36 cần cho wrapper. JDK 21 chưa xác minh hoạt động; lệnh Java mặc định trước đó không trả kết quả và đã dừng phiên kiểm tra. ADB bị Windows chặn thực thi vì cảnh báo bảo vệ, không chạy bản khác để né chặn hoặc tắt bảo vệ. **Chưa kiểm thử Android thật, chưa build/cài APK/AAB**. Windows không có Xcode: **chưa build/chạy iOS**. Không khẳng định FPS/tiêu thụ pin/RAM thiết bị từ Chrome giả lập hoặc cap sync.
- Cần operator cấu hình URL HTTPS/backend opt-in, Android SDK/JDK và signing; build/cài lên điện thoại đáng tin cậy. iOS cần Mac/Xcode/Apple provisioning. Hướng dẫn cụ thể, đường dẫn output và checklist xác minh thực tế tại MOBILE.md. Cần thử bàn phím mềm, system gestures, native file import/export, nền/force-kill, render WebView và phiên dài trước phát hành.
- Save cục bộ giữa browser/PWA/native khác origin vẫn tách biệt; không tự chuyển/xóa dữ liệu. Dùng cùng cloud account hoặc import/backup đã có để chuyển máy. Native session RAM cần đăng nhập lại sau khởi động lạnh. Giới hạn Multiplayer Creative core/PvP, 6 block tĩnh và phạm vi hải tặc hiện có vẫn giữ nguyên.

## Túi đồ và vật liệu xây dựng — nhiệm vụ trước 2026-12-03

- Nguyên nhân: map geometry-only không mang inventory; Creative tạo trước đó chưa có đồ trên hotbar, người chơi phải tự mở palette và chuyển item xuống thanh đồ. Survival bắt đầu trống theo luật gốc.
- Addon webcraft/js/pirates/building.js cấp 8 item có sẵn cho world hải tặc Creative mới: oak_planks, cobblestone, glass, bricks, oak_log, white_wool, torch, oak_boat. Dùng Inventory.add/count gốc; bỏ qua item đã có, chỉ dùng ô trống, không xóa/ghi đè stack đặt tên hoặc vật phẩm khác. Không cấp cho Survival, world khác hoặc Multiplayer.
- Menu của world hải tặc Creative có Chọn vật liệu xây dựng (mở đúng tab Building gốc) và Lấy bộ vật liệu xây dựng (cho world cũ, báo lỗi lưu nếu có). Palette có hướng dẫn chọn item → ô hotbar → chuột phải/Đặt trên Mobile. Bản dịch tách ở pirates-vi.js, CSS thêm hint, index nạp addon; không sửa engine, IDs, schema, vật lý hoặc thế giới thật.
- Unit/locale/storage-adapter 13/13 đạt: kit không nhân đôi, stack đặt tên/túi đầy giữ nguyên, Survival/world khác/MP bị loại; core/registry/license vẫn nguyên mốc. qa/webcraft/pirate-building-tests.log. Parent tsc strict/Vite build đạt, còn cảnh báo bundle lớn như trước; pirate-building-build.log.
- Playwright MCP DB/context QA riêng: world mới có đủ 8 item, nút lấy/chọn hoạt động, đặt block/lưu/mở lại giữ đồ/công trình; Mobile 390×844 mở lại cùng world từ server và thấy palette 97 item, hướng dẫn, không tràn; pageErrors=[]. pirate-building-browser.js và pirate-building-browser-report.json. Không thay mode hoặc sửa inventory của save thật.

## Nguồn hải tặc thay thế — nhiệm vụ trước 2026-12-03

- Người dùng đã yêu cầu tìm trên mạng, clone và tích hợp nguồn thay thế. Đã tìm/đọc repo và LICENSE, chọn https://github.com/multiplayeragent/pirate-seas, MIT Copyright 2026 Multiplayer Agent, commit ccd1b045862887a216aa625e0a7ae50fe9492fe5. Clone tại third_party/pirate-seas; không chạy engine/SDK nguồn.
- Tái dùng hai hàm PRNG/đặt đảo và outline, voxel hóa island/hill/hullShape thành map 128×128, 64 cột native, 6 đảo, bến/lều/cây/rương và tàu buồm tĩnh. Map archipelago.bhmap 107.883 bytes giữ author/MIT. Module riêng api/blockhaven/pirates/, fixture/license được vendor để test/build không phụ thuộc clone ngoài. Không thêm runtime dependency, không thay engine/ID/save/terrain gốc.
- Nút Quần đảo hải tặc tại title; chọn Creative/Sinh tồn, đăng nhập rồi tạo world mới qua pipeline Map Importer sẵn có. Reuse library source bytes giống nhau; tạo ID mới, không sửa bản mẫu hoặc thế giới khác. Tải .bhmap công khai không cần tài khoản; không tự publish Community.
- 59/59 test hồi quy đạt (57 trước +2 nguồn/map): đối chiếu hàm nguồn 4 seed, schema/checksum/parser worker, toàn bộ IDs, spawn/ship/water, privacy/license. Cú pháp74 script lượt +4 module/fixture đạt; parent tsc strict và Vite build đạt, còn cảnh báo bundle lớn như trước. Playwright MCP context riêng, SQLite/filestore Temp: login guard, tạo world qua UI, chọn vật phẩm, đặt block, lưu/về title/mở lại còn block và mode; pageErrors=[]. Mobile menu390×844 không tràn; chưa benchmark map này trên điện thoại thật.
- Bằng chứng qa/webcraft/pirates-regression.log, pirates-browser-report.json, pirates-world.png, pirates-mobile-menu.png, pirates-syntax.json, pirates-build.log. Hướng dẫn nguồn/giới hạn tại PIRATE_SOURCES.md và webcraft/maps/pirates/SOURCE.md; giữ MIT đầy đủ ở cả module/map.
- Giới hạn: chơi đơn lưu server, tàu lớn tĩnh/rương trống, chưa hải chiến/NPC/boss/trái/Haki/loot/quest; chưa đưa map vào phòng online Creative hiện hữu. Ngoài vùng mẫu vẫn là terrain WebCraft, không biển vô hạn. Đây là phần tích hợp tương thích từ nguồn mới, không phải phục hồi 71 trái từ source cũ hoặc toàn bộ One Piece.

## Hiệu năng và Mobile — nhiệm vụ trước 2026-12-03

- Đã đọc AGENTS/CURRENT_STATUS/ROADMAP và kiến trúc WebCraft trước khi đo. Báo cáo công khai ở PERFORMANCE.md; JSON trước/sau, harness, log và ảnh tại qa/webcraft/performance-*, touch-*.
- Host i3-1315U, 8 luồng, RAM 7,70 GiB, Chrome/WebGL2 ANGLE Intel UHD/D3D11. PC 1280×720 DPR1; Mobile giả lập 390×844 DPR3 trên cùng GPU PC. Creative seed12345/plains, warm-up4s/sample6s, có cặp baseline chặn chỉ addon mới để tái lập. Đo CPU renderer-main-thread, GPU scene timer, heap/arrays, draw/triangles, load/mesh, mạng loopback và SQLite WAL tạm; không gọi đây là CPU/GPU toàn hệ thống hoặc benchmark điện thoại thật.
- PC giữ 6 chunk/chất lượng cũ: FPS 57,36→57,69, frame p95 17,2→17,1ms, draw154 và tam giác358.036 giữ nguyên. Heap171,1→182,8MiB, GPU p95 7,68→10,05ms dao động xấu hơn; không tuyên bố tăng tốc PC tổng thể. Mobile giả lập Balanced3: buffer780×1688→390×844, chunk177→71, chunk arrays66,375→26,625MiB, mesh54,01→18,10MiB, JS heap181,0→117,7MiB; FPS57,53→59,85, GPU p50 5,31→2,01ms; giới hạn và số đo đầy đủ trong PERFORMANCE.md.
- Giữ nguyên terrain, mesher, collision/player controller, atlas/culling/streaming, registry và save. Hash block center3521343438 và vertex/index từng material giống trước/sau. Không thêm greedy hoặc worker mesher khi chưa có bằng chứng đủ để thay thuật toán bảo toàn AO/light/UV/plugin.
- Addon webcraft/js/performance/ (settings/monitor/touch/UI), bản dịch locales/performance-vi.js, CSS responsive, index nạp addon. PC mặc định custom; Mobile auto Balanced, có Eco/High/Custom, tùy chọn adaptive resolution với sàn/hysteresis. Prefs mới namespace riêng, giữ cấu hình cũ. Bảng đo/export JSON không chứa world/player/token/chat.
- Cảm ứng dùng input gốc: joystick, vuốt nhìn, giữ chạy/nhảy/lên/xuống/bơi, bay Creative, đào/đánh/đặt/dùng, hotbar, chọn item Creative, inventory/chat/menu và nút đóng. Không yêu cầu pointer lock/Esc. Cancel/blur/chuyển màn hình giải phóng input; dọc/ngang không tràn.
- Chỉ tối ưu server được chứng minh: RoomWorld.packet tái dùng promise gzip khi revision giống nhau, cache thay theo edit và giải phóng theo chunk LRU. Baseline snapshot p50 0,513ms→gần0 khi hit; localhost RPC p50 1,85→1,02ms trong20 request; bytes/snapshot4397 không đổi. SQLite write p95 0,184→0,208ms, read+inflate1,177→1,058ms; không đổi DB/schema/transaction vì chưa thấy bottleneck.
- **57/57 test đạt**, performance-regression.log: 55 test trước +2 preset/adaptive; bổ sung assertion cache/invalidation/snapshot cũ trong nhóm MP. Locale xác nhận core terrain/mesher/registry/giấy phép khớp mốc cũ. Cú pháp72 script lượt + backendworld.js đạt. Build parent tsc strict/Vite đạt, còn cảnh báo bundle>500KB, không suppress.
- Playwright MCP touch dọc390×844/ngang844×390: UI tạo world, đi/look, bay lên/xuống, inventory chọn item đưa vào hotbar, đào/đặt, chat, monitor; không kẹt key/không pointer lock/không tràn ngang, pageErrors=[]. PC+Mobile context cách ly: create/invite/role/avatar/build/dig/PvP/chat/reconnect, Mobile joystick/chat tới PC đạt. Log/ảnh/harness cùng qa/webcraft/.
- Chạy như cũ; mở Cài đặt → Hiệu năng và cảm ứng. Bật bảng đo, chơi cùng lộ trình rồi tải JSON để đo thiết bị thật. Chưa benchmark Android/iOS thật, sustained heat/battery, map import lớn, mưa/boss, bay nhanh lâu hoặc 64 client; không cam kết 60 FPS từ mẫu này. Giai đoạn4 và hải tặc thiếu source chưa được tự mở rộng.

## Multiplayer — nhiệm vụ trước 2026-12-03

### Thay đổi và quyết định

- Đã đọc lại AGENTS/CURRENT_STATUS/ROADMAP, chọn Node.js + Socket.IO đang có, namespace /blockhaven, chung auth/cookie và SQLite Arena. Không thêm Colyseus hoặc engine thứ hai. Module server tại api/blockhaven/multiplayer/, adapter client tại webcraft/js/multiplayer/, CSS và từ điển tiếng Việt; index nạp addon, api/arena/server.js cài/đóng namespace theo vòng đời server.
- Tạo/list/phòng mã mời, 8 người/phòng, chơi cùng bạn bè; avatar nội suy, hướng nhìn/HP; server chunks gzip + sparse delta; đào/xây; PvP tùy chọn, damage/cooldown/range/LOS/hồi sinh; chat; owner/builder/viewer/blocked và đổi mã. Mã mời hash trong DB, không dùng đường dẫn công khai thay quyền.
- Server xác minh session/quyền trên từng RPC, position budget + va chạm theo đoạn, reach/LOS/ID/ô trống/tốc độ đào/xây, không cho đặt lên người. CAS theo ô + expected ID xử lý cả hai người sửa cùng ô và ABA; khác ô có thể dùng revision chunk cũ. Transaction edit/revision/receipt UUID rồi ACK; retry không nhân đôi. Đã xử lý giới hạn phòng khi join đồng thời và kiểm tra lại quyền sau tải async.
- SQLite bhmp_* giữ base chunk nén, delta block, revision/receipt, thành viên/vị trí/HP/quyền/chat. Block/quyền/chat/HP ghi ngay; vị trí mỗi giây và disconnect. Worker dùng core generation util.js/world.js đã ghim, bỏ tính light server; client tính light để render. Không thay generator, registry, native chunk/save hoặc dữ liệu thế giới cũ.
- Reconnect khóa tương tác, rejoin/snapshot/correction, retry cùng UUID nếu ACK chưa rõ; snapshot đang truyền không làm rơi delta mới hơn. Giới hạn chunk theo vị trí, cache/streaming và batch 4 cột; poses quantize/volatile 10 Hz, block/chat/quyền reliable. Không gửi cả world mỗi frame.

### Kiểm thử nhiệm vụ này

- Hồi quy **55/55 đạt**: 52 kiểm thử trước + 2 nhóm server Multiplayer + 1 client snapshot/delta. Log qa/webcraft/multiplayer-regression.log; dùng DB/server/file tạm. Bao gồm auth/registry/ACL, binary gzip, same-cell conflict, independent-cell CAS, ABA, idempotent receipt, ID giả, range/overlap, teleport, chat HTML, damage giả/cooldown, role blocked, reconnect và session thu hồi. Restart SQLite xác minh base/edit/revision/receipt, HP/vị trí/quyền/chat; seed âm tọa độ sinh ổn định.
- Playwright MCP **hai context độc lập**, Chrome Windows 1280×900, đi qua UI đăng ký/tạo/mời/vào phòng, cấp quyền builder, thấy avatar, di chuyển bằng phím, đặt/đào bằng chuột, PvP bằng chuột, chat và offline/reconnect. pageErrors=[]; qa/webcraft/multiplayer-browser.js, multiplayer-browser-report.json, multiplayer-desktop.png. Không gọi game methods để sửa world trong browser test.
- Menu mobile 390×844: root scrollWidth=390, không tràn ngang; multiplayer-mobile-menu.png. Chỉ kiểm tra layout giả lập, chưa kiểm thử gameplay cảm ứng trên thiết bị thật.
- Cú pháp 67 script lượt từ hai HTML và 5 backend module đạt; qa/webcraft/multiplayer-syntax.json. Parent npm run build tại ui_chess đạt cả tsc -b (strict) và Vite; còn cảnh báo bundle chính >500 kB, không suppress hoặc refactor ngoài phạm vi. WebCraft vẫn classic JS không có bundler build riêng.
- Đo Node 22.18/Windows, seed 12345: cột 98.304 ô, raw 294.912 bytes, gzip mức 1 là 4.400 bytes (giảm 98,51%). Scenario worker/generate/edit/compress/reopen khoảng 779 ms ở lần đo hồi quy cuối đã ghi; timing dao động theo máy, không phải throughput hoặc FPS. Chi tiết qa/webcraft/multiplayer-measurements.json. Chưa benchmark 64 client, Internet thật hoặc điện thoại thật.

### Phạm vi sử dụng và phần còn thiếu

- Chạy start-blockhaven.cmd, đăng nhập → Multiplayer → tạo phòng → gửi mã mời → bấm tên phòng; chủ phòng dùng Esc → Thành viên / quyền. T để chat, trái đào/đánh, phải đặt. Bạn bè khác mạng cần website server public/HTTPS/WebSocket đã cấu hình; chưa deploy ra Internet trong nhiệm vụ này.
- Profile webcraft-core-coop-v1 là **Creative co-op Overworld** với sáu block tĩnh, core terrain, thời gian cố định, x/z trong (-490,490), y trong (1,380). Không tự chuyển save cũ thành phòng. Các save chơi đơn/cache/Importer/Community còn nguyên.
- **Chưa đồng bộ toàn bộ Survival:** mob/boss/AI, crafting/inventory sinh tồn, item drop/container, fluid/redstone/scheduled ticks, plugin generation và dimension khác. Không mở các cơ chế đó bằng state client không được server kiểm tra. Năng lực hải tặc chưa thể chuyển vì thiếu source giai đoạn 7. Chưa nhập/export map vào phòng, mobile touch, chống gian lận hoàn chỉnh, clustering/multi-process hoặc xóa phòng/GC tự động.
- Backup SQLite hiện hữu chứa bhmp_*; Community files vẫn backup riêng. Dữ liệu phòng/receipt tích lũy cần theo dõi dung lượng; không tự dọn/xóa thế giới. Hướng dẫn kiến trúc/giao thức/khôi phục/giới hạn ở api/blockhaven/multiplayer/README.md. Giai đoạn 9 chưa bắt đầu.

## Cách chạy

- Dùng start-blockhaven.cmd ở workspace: mặc định http://127.0.0.1:5186/blockhaven/. Cần đóng static server cũ nếu chiếm cổng này; launcher không giết tiến trình khác.
- Hoặc từ api/: npm run start:blockhaven; dùng PORT đã cấu hình, mặc định 3001.
- Backend chính dùng api/data/arena.sqlite hoặc ARENA_DB_PATH trong api/.env. Chỉ chạy một Arena/API cho mỗi DB.
- Phiên QA hiện ở http://127.0.0.1:5187/blockhaven/, dùng SQLite tạm trong thư mục Temp; không dùng tài khoản/thế giới QA làm dữ liệu thật.
- Chi tiết thao tác, endpoint và backup toàn DB: api/blockhaven/README.md.

Giữ đúng origin cũ để thấy save IndexedDB. Chuyển từ / sang /blockhaven/ trên cùng host/port không đổi storage; đổi host/port/giao thức thì trình duyệt tách storage, không phải dữ liệu bị xóa. Chưa có import/export giữa origin ở giai đoạn này.

## Đã hoàn thiện

- Đăng ký/đăng nhập/đăng xuất qua hệ auth Arena có sẵn, mật khẩu scrypt, cookie HttpOnly, session server; không viết lại tài khoản và không thêm mật khẩu mặc định.
- Bảng SQLite riêng bh_* cho world metadata, chunk đã sửa, staging, commit receipt và world backup. Kiểm tra quyền sở hữu, origin, header chống CSRF và owner header để không gửi nhầm account khi cookie đổi.
- World metadata giữ vị trí, hướng, chế độ, máu, inv, armor, effects, spawn, stats, time/weather, tile entities/công trình chứa đồ, dimension và dữ liệu plugin JSON. Block đào/xây lưu lossless theo chunk, terrain không sửa vẫn sinh theo seed.
- Adapter tách khỏi engine: SaveDB facade chọn IndexedDBStorage hoặc BHCloudStorage. Chỉ thay hook lưu Game.save để gom metadata/chunk vào phiên save; không đưa HTTP/SQLite vào terrain, mesher hoặc player controller.
- IndexedDB webcraft gốc giữ DB version 1 và stores worlds/chunks. Cache server dùng DB blockhaven-cloud-cache riêng, phân vùng owner/world, có draft và batch TypedArray bền vững trước network.
- Save cũ ver<2 không còn bị tự xóa: giữ nguyên và ẩn khỏi danh sách engine không tương thích. Lỗi mở/ghi storage được báo, không treo Promise hoặc giả vờ danh sách trống.
- Máy chủ là nguồn chính: mở world tải snapshot đúng revision, chỉ thay cache sau khi tải đủ; không âm thầm dùng cache cũ để mở như bản máy chủ. Cache có thể sao chép thành world cục bộ để chơi khi cần.
- Autosave theo nhịp upstream ~45 giây khi chơi, khi pause/về tiêu đề và flush dimension; retry pending mỗi 15 giây hoặc online. Không gửi mỗi block/mỗi frame.
- Danh sách thế giới chỉ trả metadata tóm tắt, không gửi túi đồ/tile/plugin nặng. Chỉ gửi chunk có hash đổi; tối đa 8 chunk/đợt, base64 little-endian/Uint8, SQLite BLOB deflate level 1. Chunk format vẫn 16×16×384, không đổi Block/Item ID hoặc WORLD_VER=2.
- Stage trước, commit metadata + toàn bộ staged chunk bằng transaction/CAS. Job idempotent, mất ACK không commit trùng. Edit mới khi đang gửi vẫn pending; collecting chưa hoàn tất không tự xuất bản khi retry.
- Revision conflict giữ batch trên máy. Có nút cứu cache thành bản cục bộ, hoặc giữ bản cục bộ trước rồi tải lại bản máy chủ. Đã kiểm thử mở lại đúng bản chính sau xử lý xung đột.
- Upload save cục bộ tạo bản trực tuyến mới, không đổi/xóa bản gốc. Backup per-world giữ snapshot; restore tạo world mới, không ghi đè. Backup toàn SQLite tái dùng dịch vụ/CLI có sẵn, gồm cả tài khoản, xu và bh_*.

## Mã và tài liệu liên quan

| Đường dẫn | Vai trò |
| --- | --- |
| api/blockhaven/codec.js, store.js, routes.js | Validation, lưu lossless, transaction, ownership, API và static game |
| api/arena/server.js | Lắp module Blockhaven vào API/auth hiện hữu |
| webcraft/js/storage/ | Codec/hash, cache IndexedDB, cloud adapter, facade và UI |
| webcraft/js/save.js | Adapter local cũ, giữ legacy và truyền lỗi I/O |
| webcraft/js/main.js | Một hook SaveDB.save cho metadata + flush chunk |
| webcraft/js/locales/storage-vi.js, i18n.js | Bản dịch UI lưu trữ tách khỏi logic |
| webcraft/index.html, css/localization.css | Nạp module và hiển thị trạng thái lưu |
| start-blockhaven.cmd, api/package.json | Lệnh chạy/test và launcher |
| api/blockhaven/README.md | Vận hành, protocol, backup/restore và giới hạn |

Không sửa thuật toán world/mesher/blocks/effects/recipes, không đổi schema save gốc, không đụng dữ liệu thật. Root repository còn nhiều thay đổi từ nhiệm vụ trước; không revert hoặc commit chúng.

## Kiểm thử backend và adapter

17/17 kiểm thử backend/hồi quy đạt với SQLite tạm: 5 Blockhaven, 3 accounts, 1 backup, 4 game-maintenance, 4 public-hosting.
4/4 kiểm thử adapter đạt: lỗi mở local DB, chưa gom xong không xuất bản, dedup chunk, mất ACK retry một lần, edit mới khi in-flight không bị xóa. Một ca bao gồm cả incomplete và dedup.
Kiểm tra cú pháp: 47 script trình duyệt và 4 module backend đều đạt, git diff --check không phát hiện lỗi whitespace. WebCraft không có build bundler; không sửa TypeScript/ui_chess nên không chạy lại build Vite ngoài phạm vi.
6/6 kiểm thử locale/tương thích đạt; đã cập nhật phép so sánh cho hook save và việc giữ legacy có chủ đích. Các file engine lõi và giấy phép vẫn khớp upstream bỏ qua CRLF Git Windows.

Lệnh từ workspace:

~~~powershell
node --test api/blockhaven/storage.test.js api/arena/accounts.test.js api/arena/backups.test.js api/arena/game-maintenance.test.js api/arena/public-hosting.test.js
node --test qa/webcraft/locale.test.mjs qa/webcraft/storage-adapter.test.mjs
~~~

Kiểm thử HTTP cần cho phép localhost. Tất cả DB test tạo riêng, không dùng DB tài khoản/xu thật. Node 22.18 báo SQLite experimental là cảnh báo runtime có sẵn.

## Kiểm thử Playwright MCP

Hai kịch bản tái chạy được, qua UI và context trình duyệt cách ly:

- qa/webcraft/storage-browser.js: đăng ký, tạo world Creative seed 12345, dùng /give qua chat, chuột đào và xây, lưu, mở lại, kiểm tra block/vị trí/túi đồ; tạo backup và khôi phục bản mới; mất mạng, dữ liệu pending/batch bền vững, nối mạng gửi lại và giữ diamond x7; ba phiên cùng tài khoản kiểm tra revision conflict, cứu local và mở lại đúng bản máy chủ.
- qa/webcraft/storage-local-browser.js: fixture IndexedDB tạm ver1/ver2, liệt kê qua UI không xóa legacy; đăng ký và upload qua UI; kiểm tra bản local giữ nguyên, world ID mới, seed/plugin/tên tùy chỉnh nguyên văn, block 65535 và meta 255 round-trip chính xác.

Kết quả lưu tại storage-report.json và storage-local-report.json trong qa/webcraft/. Các luồng đạt, pageErrors rỗng. Snapshot nguyên gốc/locale ở cùng thư mục vẫn giữ làm mốc.
Ảnh: storage-worlds.png, storage-conflict.png, storage-local-copy.png. Có lỗi tải overlay assets/vanilla/ tùy chọn như baseline và HTTP 401 khi chưa đăng nhập; offline/409 trong kiểm thử lỗi là có chủ đích, không phải lỗi JavaScript mới.

Môi trường: Chrome 158 trên Windows, context desktop 1280×800. Tab MCP gốc không nhận pointer lock (WrongDocumentError); đã dùng context Playwright riêng và chuột/phím thật qua UI, không gọi hàm engine để đặt/đào block. Đã sửa các selector/thao tác canh camera của harness sau các lần timeout, không sửa engine để vượt qua test. Không kiểm thử điện thoại thật hoặc multiplayer.

## Đo lưu trữ

qa/webcraft/storage-benchmark.json: Node v22.18.0, Windows, Intel i3-1315U, SQLite :memory:, 8 chunk tổng hợp có lớp đá, deflate level 1. Raw block/meta 2.359.296 byte; JSON wire 3.164.454 byte; BLOB nén 12.384 byte; stage ~20,71 ms, commit ~0,51 ms ở lần đo này.

Đây là dữ liệu tổng hợp dễ nén, không phải dung lượng world thực, không đo I/O đĩa/mạng hoặc FPS. Kiểm thử adapter xác nhận save tiếp theo không gửi lại chunk không đổi. Chưa có benchmark world lớn/phiên dài; giới hạn 8 chunk/đợt, metadata 2 MB, JSON request 8 MB và 20.000 chunk/commit được ghi trong README backend.

## Giới hạn và bước tiếp theo

- Thay đổi chưa đến checkpoint vẫn có thể mất khi tắt cưỡng bức/mất điện; beforeunload best effort. Dữ liệu đã lưu cũ không bị xóa/migrate phá hủy. Không xóa site data khi còn pending.
- Snapshot per-world ở cùng SQLite không thay thế backup toàn DB sang nơi khác. Khôi phục toàn DB phải dừng API và trỏ sang tệp mới đã kiểm tra; không ghi đè tệp đang dùng.
- Chưa chia sẻ world, chưa multiplayer, chưa xóa world cloud và chưa chuyển save ver<2. Import/export Minecraft thuộc giai đoạn 5 đã bổ sung, phạm vi và giới hạn ở mục bên dưới. Chính sách quota/retention per-world quy mô lớn cần thêm khi vận hành công khai.
- Chỉ tiếng Việt; tài khoản dùng chung nền Arena. Các game khác được giữ nguyên và kiểm thử API/hosting liên quan đã đạt.
- Chờ yêu cầu giai đoạn tiếp theo; không tự phát triển waypoint, cộng đồng, hải tặc hoặc thay engine.

## Giai đoạn 5 — Universal Map Importer

Đã đọc quy tắc, trạng thái, kiến trúc và storage adapter trước khi triển khai. Không thay engine, registry, seed hoặc định dạng save. Bộ kiểm tra tương thích vẫn xác nhận 460 Block ID / 752 Item ID; các game khác không bị sửa bởi nhiệm vụ này.

### Đã thực hiện

- Nhập native WebCraft WORLD_VER=2: snapshot metadata/chunks, TypedArray dạng mảng/object hoặc base64; WebCraft JSON version 1, gzip .webcraft. Giữ tọa độ âm, dimension, metadata nhân vật/túi đồ/plugin và block chưa biết trong file. Native world không tương thích chỉ lưu để tải nguồn, không tạo world có ID sai.
- Nhập Sponge .schem v1/v2/v3 và MCEdit Alpha .schematic bằng PrismarineJS + adapter layout v3/legacy. Kiểm tra schema, phiên bản, varint, palette, độ dài, NBT depth/tag/array trước parser. Đã phát hiện/sửa fallback air/stone của thư viện và nibble AddBlocks, không dùng kết quả thay thế của parser.
- Block Mapping có hướng cầu thang/container/đuốc và slab. State chưa biểu diễn được (ví dụ stair góc/trên, log nằm ngang, waterlogged) có báo cáo riêng. Không giả vờ hỗ trợ đủ Minecraft. Native metadata được giữ nguyên.
- Menu Import/Export ở màn hình chính và tạm dừng. Thư viện riêng theo tài khoản, xem báo cáo, ghost 3D màu xanh/hồng có giới hạn mẫu, xoay 0/90/180/270°, nhập tọa độ HUD X/Y/Z, chọn air/overwrite rõ ràng.
- Đặt vào chunk đã tải, chặn đè người chơi/ghi đè mặc định. Checkpoint + backup máy chủ + journal IndexedDB trước khi sửa, yield khoảng 4 ms giữa các lô. Hủy/lỗi khôi phục; undo kiểm tra hash chunk và container để giữ sửa đổi mới. Lần nhập gián đoạn được phát hiện khi mở world.
- Xuất vùng chọn và world; JSON giữ tile/container native, .schem/.schematic chỉ xuất khi có mapping. Entity/biome/block entity Minecraft chưa chuyển gameplay, báo cáo và giữ file nguồn nguyên byte. Xuất giảm dữ liệu entity/container cần xác nhận.
- SQLite thêm bh_maps, auth/owner/CSRF dùng lại Arena. Parse/export trong Node workers, plan/export cục bộ trong browser worker, không thêm xử lý vào render loop. Native world nhập thành bản mới; không ghi đè world đang chơi.

### Kiểm thử hiện tại

- 38/38 đạt: 7 parser/mapping/worker, 1 API importer, 3 placement/rotation/rollback, cùng 27 storage/locale/accounts/backup/maintenance/hosting hồi quy. Báo cáo: qa/webcraft/importer-regression.log.
- Playwright MCP qua UI, context riêng 1280×800: đăng ký, tạo world cloud, nhập .schem có block mod không hỗ trợ, yêu cầu xác nhận, xoay 90°, đặt đúng block/meta, lưu và mở lại từ máy chủ, undo sau mở lại, tải world .webcraft rồi import thành world mới. World hiện tại giữ ID; pageErrors rỗng. qa/webcraft/importer-browser.js và importer-report.json; ảnh import-preview.png, import-result.png.
- Menu ở viewport 390×844 có scrollWidth=390, file input/worker hiện hữu; ảnh import-mobile.png. Đây là giả lập giao diện, không phải thử gameplay cảm ứng trên máy thật.
- Playwright cục bộ: fixture IndexedDB tạm ver1/ver2, chọn world rồi xuất .webcraft qua worker không đăng nhập. Đối chiếu file tải về giữ seed 987, plugin/tên Unicode, dimension nether:-1,2, block ID 65535 và meta 255; legacy ver1 còn nguyên. qa/webcraft/importer-local-browser.js, importer-local-report.json và import-local-export.webcraft. Không mở world có ID chưa biết để tránh engine xử lý block không hỗ trợ.
- Cú pháp 56 script hiện hữu trong index + browser worker và 8 module backend đạt. Bốn vanilla overlay tùy chọn không có như baseline; không tải tài nguyên Mojang. git diff --check không lỗi whitespace. WebCraft classic JS không có bước build bundler; không sửa TypeScript/ui_chess, không chạy lại build Vite ngoài phạm vi.
- Node v22.18 / Windows / i3-1315U: fixture tổng hợp 262.144 ô, 699.190 byte JSON, gzip 832 byte; một lần parse worker kể startup khoảng 494 ms, 31 nhịp timer, gap lớn nhất ~19,82 ms. Preview giới hạn 4.096 mẫu. qa/webcraft/importer-benchmark.mjs và .json. Đây không phải FPS hoặc tốc độ map thật khó nén; chưa benchmark điện thoại thật/world dài hạn.

### Giới hạn, quyết định và bước sau

- File tối đa 8 MB, giải nén/asset JSON 32 MB, công trình 262.144 ô / cạnh 512 / palette 4.096; đặt tối đa 64 cột chunk đã tải và trong tầm. Native snapshot tối đa 64 chunk đã sửa. Từ chối vượt giới hạn, không cắt/xóa dữ liệu để ép vừa.
- Tối đa 2 parser worker đồng thời / 20 giây / heap 256 MB mỗi worker; 10 upload/phút/tài khoản, thư viện 200 file hoặc 256 MB. Thời gian mạng 30 giây. Có thể tăng giới hạn sau benchmark và thiết kế streaming lớn hơn.
- .nbt/.mca/.mcworld chưa mở theo yêu cầu. Chưa chuyển entity, command block, tick/redstone đang chạy, biome Minecraft, importer plugin/mod tự động hoặc xem trước đủ texture từng block; ghost chỉ biểu diễn thể tích/mapping. Native JSON/file nguồn là cách giữ dữ liệu không biểu diễn được.
- Chưa có kéo thả gizmo bằng chuột; di chuyển bằng tọa độ. Undo cần các chunk liên quan tải được và chưa bị chỉnh sửa mới. Journal giữ ở trình duyệt theo owner/world/dimension; backup cloud ở SQLite. Không xóa site data nếu đang cần phục hồi.
- Journal có index thời gian (DB riêng version 2, nâng cấp giữ jobs cũ), chỉ đọc checkpoint mới nhất thay vì tải toàn bộ lịch sử vào RAM. Lịch sử vẫn chiếm dung lượng trình duyệt; hết quota sẽ chặn lần nhập mới trước khi sửa world.
- Gói parser thêm ở api/: prismarine-schematic 1.3.0, prismarine-nbt 2.8.0, minecraft-data 3.119.0, khóa phiên bản. Giữ MIT/credits WebCraft và giấy phép dependency. Tài liệu schema/API/nguồn chuẩn: api/blockhaven/importer/README.md.
- Không tự triển khai waypoint, cộng đồng, gameplay hải tặc, multiplayer hoặc định dạng khác. Cần kiểm thử thêm fixture thực tế từ người dùng trước khi mở rộng mapping/giới hạn.

## Chuẩn bản đồ mở .bhmap v1

Đã đọc AGENTS.md/CURRENT_STATUS.md/ROADMAP.md và tài liệu kiến trúc/importer. Chỉ thực hiện chuẩn định dạng, validator/converter và tích hợp importer; không mở website cộng đồng, thêm định dạng Minecraft, thay engine hay migrate dữ liệu cũ.

### Định dạng và quyền riêng tư

- MAP_FORMAT_SPEC.md là hợp đồng công khai; JSON Schema 2020-12 tại webcraft/map-format/bhmap.schema.json, ID urn:blockhaven:bhmap:1. Ví dụ CC0 tại example-structure.bhmap, có checksum cố định để kiểm tra công cụ khác.
- .bhmap là JSON UTF-8, manifest kind/title/bí danh tác giả/giấy phép/privacy/namespaces; formatVersion=1. Palette block namespaced, nativeId/metadata WebCraft hoặc tên state Minecraft; dữ liệu chunk Uint16 little-endian palette indices, gzip hoặc none, base64, SHA-256 từng chunk và toàn envelope theo BHCanonical v1.
- Structure chia lưới 16³ (cắt mép), world giữ cột native 16×384×16 với dimension và seed/revision generator. Không đổi Block/Item ID, Chunk Format, idx3 hoặc WORLD_VER. Giữ Minecraft DataVersion qua bhmap/JSON/schematic nếu có.
- Public exporter dựng allowlist mới: không đưa player, owner/account ID, túi đồ, tile/container, chat, plugin JSON, token/cookie hay file nguồn vào .bhmap. Không tự lấy author từ tài khoản; mặc định Anonymous / BLOCK HAVEN Map / LicenseRef-All-Rights-Reserved. Chỉ dùng bí danh công khai, không tự cấp quyền CC0.
- Validator từ chối trường ngoài schema, phiên bản lạ, duplicate JSON keys (kể cả escape), UTF-8/BOM/surrogate lỗi, namespace/palette sai, checksum sai, index vượt palette, chunk thiếu/chồng lấp, gzip bomb và vượt giới hạn. Tên công khai có chặn email/URL/chuỗi giống thông tin liên hệ/token rõ ràng; không khẳng định có thể phát hiện mọi thông tin người dùng cố ý giấu trong tên/hình học.
- .bhmap cố ý bỏ biome và trạng thái riêng tư; không thay bản native backup. Dữ liệu b/m/seed/tọa độ được giữ, bi tái tạo 256 null cho chunk; hiển thị phụ thuộc biome có thể khác. Native/source file gốc không bị sửa. Tài liệu/schema/ví dụ CC0 không cấp lại giấy phép cho game/map khác.

### Triển khai và cách dùng

- api/blockhaven/bhmap/: validation.js, json.js, privacy.js, converter.js và cli.mjs. Ajv 8.20.0 khóa phiên bản, chạy schema thực tế. Parser/converter HTTP vẫn trong pool Node worker có giới hạn, không parse ở render loop.
- Importer nhận .bhmap; menu có title/bí danh/giấy phép và export .bhmap từ thư viện, vùng chọn hoặc world. Xuất/nhập .webcraft/JSON/.schem/.schematic hiện hữu vẫn giữ. Attribution đi qua publicMap, meta.bhmapPublic và compound NBT BHMap; không thực thi nội dung này.
- Public world tạo world ID mới, player:null. Plugin fresh-world.js khởi tạo nhân vật Survival mới/túi đồ trống bằng Player/findSpawn/enterWorld hiện hữu khi mở lần đầu, rồi lưu riêng trên world đích. Đã phát hiện và sửa giả định native loader luôn có player khi thử mở world công khai; không sửa main.js/player.js hoặc dựng player giả trong file .bhmap.
- Public endpoint không cần đăng nhập: /blockhaven/map-format/MAP_FORMAT_SPEC.md, bhmap.schema.json, example-structure.bhmap. Chỉ công khai file đặc tả/schema/ví dụ; thư viện/world vẫn cần auth/owner. Đây là tài liệu phục vụ trên server của dự án, không phải đã triển khai website trên Internet.
- POST /api/blockhaven/maps/convert: chuyển input thành .bhmap mà không lưu input riêng tư vào thư viện. Export hiện hữu hỗ trợ format=bhmap + title/author/license/compression. Các endpoint giữ auth/CSRF/rate limit/quota trước đó.
- CLI: node api/blockhaven/bhmap/cli.mjs validate file.bhmap; convert input.schem output.bhmap --author "Public Alias" --license CC-BY-4.0. Không ghi đè output có sẵn; source giữ nguyên. Ví dụ và thuật toán checksum nằm trong MAP_FORMAT_SPEC.md.
- Đã sửa thông báo importer nằm trong panel và nút Quay lại để form không bị ép nửa màn hình/tràn ngang trên điện thoại. Chuỗi mới ở import-vi.js, không dịch ID dữ liệu.

### Kiểm thử mới nhất

- 46 kiểm thử trong bộ liên quan: 6 bhmap codec/privacy/schema/converter/CLI, 1 HTTP bhmap, 1 bootstrap fresh-world và 38 importer/storage/locale/accounts/backup/maintenance/hosting hồi quy. Kết quả cuối tại qa/webcraft/bhmap-regression.log.
- Playwright MCP, Chrome Windows 1280×800, context/SQLite QA riêng: nhập .schem, export .bhmap có alias/license, import lại, preview/xoay 90°/đặt, lưu và mở lại, undo; export world .bhmap, import thành world mới, mở trực tiếp world, kiểm tra attribution điền đúng. pageErrors rỗng. qa/webcraft/bhmap-browser.js, bhmap-browser-report.json, bhmap-preview.png/bhmap-result.png và hai file bhmap-browser-*.bhmap.
- Đối chiếu file tải về bằng validator: root chỉ có format/formatVersion/manifest/palette/chunks/checksum; world không có player; author Builder Alias, license CC-BY-4.0. Unit fixture đặt email/token trong player/tile/plugin và xác nhận không có trong file, source không thay đổi. Schematic/JSON round-trip giữ attribution và DataVersion; CLI từ chối output trùng, fixture checksum ổn định.
- Mobile giả lập 390×844: page scrollWidth=390, panel clientWidth=352 / scrollWidth=352; thông báo nằm trong panel, author Anonymous/rights reserved mặc định. Ảnh bhmap-mobile.png và bhmap-mobile-report.json. Chưa kiểm thử gameplay cảm ứng hoặc thiết bị thật.
- Kiểm tra cú pháp các script classic hiện có + browser worker và module backend mới/thay đổi. Không có bước build bundler cho WebCraft; TypeScript/ui_chess không bị sửa trong nhiệm vụ này. Bộ locale giữ registry/engine/giấy phép nguyên như mốc trước. npm audit không có finding Ajv mới; 5 high Socket.IO/ws có sẵn chưa đổi ngoài phạm vi.
- Benchmark qa/webcraft/bhmap-benchmark.mjs/.json: Node22.18 Windows i3-1315U, fixture tổng hợp 262.144 ô / 64 chunk, JSON 699.250 byte, input gzip 1.542 byte, bhmap 19.570 byte, convert worker gồm startup/schema/hash/nén khoảng 811,4 ms; 53 nhịp timer, gap lớn nhất ~17,0 ms. Không phải FPS trình duyệt/map thật/mobile và không phải cam kết độ trễ.

### Giới hạn và bước sau

- Giữ giới hạn 8 MiB file, tổng 32 MiB decoded chunks, 196.608 byte/chunk, 262.144 ô công trình, cạnh 512, 4.096 palette, 64 namespace, 64 cột world đã sửa, 4.096 chunk công trình; vượt giới hạn bị từ chối toàn bộ. Worker 20 giây/256 MB, tối đa 2, quota/rate limit cũ giữ nguyên.
- v1 chỉ ba dimension overworld/nether/end cho world; state chưa có mapping vẫn báo và bỏ qua sau xác nhận ở structure, world ID chưa biết từ chối tạo world chơi. Không giữ tile/container/biome/plugin vì đây là định dạng chia sẻ hình học; dùng native backup cho dữ liệu đó.
- Không có chữ ký/xác minh tác giả; checksum chỉ phát hiện sai dữ liệu. License declaration không thay thế quyền sở hữu; công cụ ngoài có thể xóa tag attribution. Chưa có migration version2, .nbt/.mca/.mcworld hoặc website cộng đồng.
- Bước tiếp theo chỉ theo yêu cầu; không tự xuất bản map của người dùng hoặc gửi dữ liệu đến dịch vụ ngoài.

## BLOCK HAVEN Community Maps

Đã đọc AGENTS.md, CURRENT_STATUS.md và kiến trúc/importer/storage trước khi triển khai. Không thay engine, registry, định dạng save hoặc dữ liệu người dùng cũ. Chỉ thêm kho cộng đồng, API và điểm tích hợp cần thiết; không tự xuất bản map thật hoặc gửi dữ liệu đến dịch vụ bên ngoài.

### Đã triển khai

- Giao diện riêng tại `/blockhaven/community/`, responsive desktop/mobile; nút Community Maps trên game title và trong Import/Export. Có tìm kiếm tên/mô tả, 7 phân loại, phân trang, public / map của tôi / yêu thích, upload/download, xem mẫu hình học 3D có kéo xoay và cảnh báo tương thích. Preview tối đa 2048 instance, giải phóng renderer/buffer khi đổi map; không đưa công việc vào game render loop.
- Upload `.bhmap` v1 đã validate bằng worker; default private, phải xác nhận quyền lưu/chia sẻ. Public cần mọi phiên bản có giấy phép cho phép chia sẻ và xác nhận quyền. Author/license lấy từ file đã kiểm tra, không từ username. Native/WebCraft/Minecraft phải chuyển sang .bhmap bằng importer trước khi đưa cộng đồng.
- Phiên bản bất biến, download đúng byte gốc và SHA-256. Sửa metadata/append cần revision CAS; link chia sẻ ghim map ID + version. Private/hidden/deleted áp dụng cho mọi version/detail/preview/download/play, người không có quyền nhận 404. Chủ map không tự gỡ hidden của quản trị viên.
- Đánh giá 1–5, một điểm/người được cập nhật; không tự đánh giá map mình. Yêu thích riêng tư; map mất quyền truy cập không xuất hiện trong danh sách favorites. Không công khai owner ID, reporter ID hoặc tài khoản người đánh giá.
- Báo cáo bản quyền/an toàn riêng tư; admin Arena hiện có xem và ẩn/khôi phục map, có audit. Giấy phép và khai báo quyền là biện pháp kiểm tra đầu vào, không chứng minh bản quyền tự động; operator phải đối chiếu bằng chứng. Không tạo admin mặc định mới.
- SQLite thêm `bhc_maps`, `bhc_versions`, `bhc_ratings`, `bhc_favorites`, `bhc_reports`, `bhc_audit`, `bhc_plays`, `bhc_tokens`; chỉ metadata/quyền/preview mẫu/receipt/hash, không chứa BLOB file community. File hash-named ở `BH_MAP_STORAGE_DIR`, mặc định cạnh DB trong `blockhaven-maps/`, ngoài static root. Tên client không dùng làm path; temp exclusive + fsync + rename trước DB commit; tải kiểm tra hash/size thực và ACL sau async I/O. Dữ liệu `bh_maps`/worlds cũ giữ nguyên.
- “Tải và chơi” tạo world riêng cho người nhận, không sửa map nguồn. World mở qua fresh player hook cũ; structure mở world mới và đưa vào preview để người chơi chọn/đặt. World + UUID receipt ghi atomic; retry không tạo bản trùng, UUID tái dùng cho map khác bị từ chối cả khi đồng thời. Nén chunk trong worker trước giao dịch SQLite.
- Trong game, “Đưa world vào kho riêng để chia sẻ” lưu checkpoint, dùng publicWorldBytes `.bhmap` đã loại dữ liệu riêng, đăng vào kho private rồi mở catalog để review/publish. Xuất world .bhmap cũ vẫn tải file như trước, sau khi tách helper dùng chung.
- OpenAPI 3.1.1 tại `/api/blockhaven/community/v1/openapi.json`, mô hình/parameter/body/scope và routes đồng bộ trong openapi.js. API token chỉ hiện một lần, SHA-256 hash trong DB, hạn 90 ngày, tối đa 20 token còn hiệu lực; scope read/write/interact; token không cấp token mới hoặc kiểm duyệt. Cookie cùng scheme/host/port + CSRF, CORS exact allowlist và không cross-origin cookie.
- Self-hosted + danh sách repository operator cấu hình qua `BH_MAP_REPOSITORIES_FILE` hoặc `BH_MAP_REPOSITORIES`. Kho ngoài được duyệt công khai bằng browser credentials:omit / redirect:error, không server-side fetch URL tùy ý, không chuyển session/token. Play kho ngoài tải về bản private cục bộ, validate lại rồi chơi. Private/auth/rating của mỗi kho quản lý độc lập tại kho đó, không federation tài khoản.

### Kiểm thử và bằng chứng

- **52/52 đạt** trong `qa/webcraft/community-regression.log`: 6 nhóm Community (nhiều assertion HTTP/file/đồng thời), 46 kiểm thử bhmap/importer/storage/locale/accounts/backups/maintenance/hosting/fresh-world trước đó. Chỉ dùng SQLite tạm và thư mục files tạm. Có ca cố ý làm hỏng blob để kiểm tra 503; log checksum đó là kết quả fault injection, không phải hỏng dữ liệu thật.
- Community tests gồm private/public/search/category/favorite/rating, immutable v1/v2, owner/CAS, từ chối script/ZIP/checksum sai, quota, giấy phép reserved ở cả bản cũ, chặn path traversal, disk corruption, token scope/revocation, CORS/CSRF, cấu hình nhiều kho, report/admin takedown, tạo world/placement, upload và Play retry đồng thời. OpenAPI kiểm tra operation ID không trùng, path parameter bắt buộc và responses.
- **Playwright MCP qua UI**, Chrome Windows, 1280×900, ba context độc lập: đăng ký, upload private, người khác mở link bị chặn, công khai, xem preview, rate/favorite, thêm v2 rồi tải v1/chép link ghim, tạo/thu hồi token. Sau đó đăng map ở kho QA thứ hai, chọn repository qua CORS, tải/play về world riêng, đặt block đúng và lưu máy chủ. Tiếp tục đưa world tự xây vào kho private, đổi public và tải lại. `pageErrors=[]`.
- Hai server QA: `127.0.0.1:5187` và `localhost:5188`, SQLite/filestore trong Temp, không production. `qa/webcraft/community-browser.js`, `community-browser-report.json`, `community-desktop.png`, `community-play.png`, `community-built-world.bhmap`. `community-repository-preview.mjs` chỉ là harness QA.
- Kiểm tra độc lập: download v1 bằng đúng fixture byte-for-byte; file world tự xây qua validateMap là kind=world, author World Builder, license CC-BY-4.0, một chunk; root chỉ có fields .bhmap cho phép, không metadata tài khoản. Kết quả tại `community-checks.json`.
- Mobile 390×844: root scrollWidth=390, catalog đầy đủ, không tràn ngang. `community-mobile.png`. Đây là giả lập layout, chưa đo điện thoại thật/gameplay cảm ứng.
- Cú pháp 63 lượt script từ hai trang HTML (Three.js dùng chung được đếm ở mỗi trang) và 10 backend module mới/tích hợp đạt; không sửa TypeScript/ui_chess nên không build Vite ngoài phạm vi. WebCraft classic JS không có build bundler. Các kiểm tra locale giữ Block/Item registry/engine/giấy phép nguyên mốc trước.

### Vận hành, giới hạn và bước sau

- Hướng dẫn API, self-hosted, CORS/reverse proxy, repositories, bản quyền và sao lưu tại `api/blockhaven/community/README.md`. Đường dẫn website/API hoạt động sau khởi động lại backend; chưa triển khai ra Internet thay người dùng.
- Giới hạn giữ nguyên `.bhmap`: 8 MiB/file, 32 MiB decoded chunk bytes, 64 world columns đã sửa, 262.144 ô structure, 4096 palette. Việc tách file khỏi SQLite không đồng nghĩa upload không giới hạn hoặc đã mở map .mca/.mcworld lớn. Preview có lấy mẫu, không full texture.
- Catalog: 200 active map/owner, 50 version/map, 256 MiB tổng bytes version/owner kể cả đã soft-delete; upload 10 file/phút, mutation 60/phút/user (IP nếu chưa auth), worker pool 2 / 20 giây / 256 MB. Dữ liệu được tham số hóa; chưa benchmark catalog hàng trăm nghìn map hoặc FPS/mobile; không đưa cam kết hiệu năng từ QA headless.
- File bất biến có thể để lại orphan sau crash/409 trước metadata commit. Không tự GC khi đang upload; cleanup cần operator review/offline/grace period sau backup. Quota/capacity toàn ổ và chính sách chống lạm dụng nhiều tài khoản cần operator vận hành; không coi đây là dịch vụ public quy mô vô hạn.
- **Backup phải gồm SQLite và thư mục blobs**; CLI backup DB hiện hữu không tự chứa files. Khôi phục về cặp đường dẫn mới, xác minh hash trước khi mở. Online: snapshot DB trước rồi copy toàn bộ immutable hash files khi không GC; đơn giản nhất dừng writers rồi sao lưu cả hai. Không ghi đè DB đang chạy.
- Không chữ ký xác minh tác giả, phân xử bản quyền tự động, quét antivirus tổng quát, account federation, OAuth, tìm kiếm liên kho server-side hoặc realtime multiplayer. Không tự đưa bản đồ thật lên public hay repository bên ngoài.

## Khảo sát nguồn block-haven-old — chưa thể chuyển mã

- Không tồn tại `block-haven-old` tại workspace hiện tại. Đã kiểm tra tên file/thư mục workspace kể cả ignored/hidden (bỏ node_modules/.git/dist), thư mục cha, các vị trí ứng viên Downloads/Desktop/Documents đến độ sâu giới hạn và cây chess_ui_shacn đến độ sâu 6; chỉ thấy backend api/blockhaven. Không quét toàn bộ ổ đĩa.
- Inventory entry của ui_chess/src/src.zip không có tên liên quan Blockhaven/fruit/Haki/pirate/One Piece/license/credits. Không giải nén/chạy archive hoặc coi đây là source được yêu cầu. ROADMAP trước đó ghi mã cũ đã bị xóa; cần người dùng chỉ đường dẫn bản còn giữ.
- Đã đọc lại quy tắc/tiến độ và đối chiếu plugin hooks WebCraft: items/useItem, attack/damageTaken/tick, MOB_DEFS/MODELS/useMob/spawn, playerMove, save/load và SCREENS. Chưa xác minh số lượng 71 trái hoặc logic tính năng cũ vì chưa đọc được nguồn.
- Báo cáo/ranh giới module, quy trình tái dùng công trình qua Map Importer và kiểm tra license tại PIRATE_MIGRATION_AUDIT.md. Tài nguyên chưa xác minh không đưa vào phát hành.
- Chỉ cập nhật tài liệu AGENTS/ROADMAP/CURRENT_STATUS và audit; không sửa engine, registry, world/save hoặc tài khoản. Không chạy gameplay/unit/build lại vì chưa có thay đổi thực thi; kết quả 52 test ở phần Community là mốc nhiệm vụ trước, không phải kiểm thử chuyển hải tặc.
- Thông tin cần để tiếp tục: đường dẫn đầy đủ tới thư mục `block-haven-old`. Chưa đánh dấu giai đoạn 7 hoàn thành và không tự thay thế bằng source/cấu hình bịa từ mô tả.

## Mốc nguồn (giữ nguyên)

Upstream https://github.com/TomEageer/webcraft, commit 0107e601c3dfc03db509b15ee176b67ce6acee63. Giữ MIT của TomEageer/Three.js và assets/CREDITS.md với giấy phép media riêng. Không tải/phân phối vanilla overlay hoặc khôi phục engine Blockhaven cũ.
