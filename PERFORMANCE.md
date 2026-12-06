# BLOCK HAVEN — benchmark và tối ưu PC/Mobile

Ngày đo: **2026-12-03, Asia/Bangkok**. Đây là số đo một máy và một cảnh QA, không phải cam kết FPS cho mọi map/điện thoại.

## Thiết bị và phương pháp

- Host Windows 10.0.26200, Intel Core i3-1315U, 8 luồng logic, RAM hệ thống khoảng 7,70 GiB. Chrome tự động hóa qua Playwright MCP; WebGL 2 / ANGLE D3D11 / Intel UHD Graphics. Không chuyển engine sang WebGPU/Babylon.
- PC: viewport 1280×720, DPR 1. Mobile: **giả lập** 390×844, DPR 3, cảm ứng, vẫn dùng CPU/GPU của máy PC. Chưa có thiết bị Android/iOS thật trong phiên đo.
- Thế giới mới tạo qua giao diện, Creative, seed 12345, spawn biome plains; đứng tại (31.5,146,54.5), hướng ban đầu. Làm nóng 4 giây, lấy mẫu rAF 6 giây, khoảng 345–360 frame/lần. Tạo context riêng từng lượt, không đọc/xóa save thật.
- Baseline đầu được đo trước thay đổi tại `qa/webcraft/performance-before.json`. Cặp đo bổ sung tái lập baseline bằng cách chặn **chỉ addon hiệu năng/cảm ứng và CSS mới** trong context QA; core game giữ nguyên. Kết quả so sánh dưới đây dùng `performance-before-paired.json` và `performance-after.json`. Harness nhận `(page, 'before'|'after')`; gọi bình thường không truyền phase ghi nhãn current.
- CPU % = chênh `Performance.getMetrics.TaskDuration / Timestamp` của renderer main thread; **không phải % CPU toàn máy**. RAM trình duyệt là JS heap; typed-array chunk và geometry bytes tính riêng, không cộng chúng vào heap để báo tổng. Chưa đo private working set toàn Chrome hoặc VRAM.
- GPU là `EXT_disjoint_timer_query_webgl2`, lấy mẫu mỗi 20 frame, bỏ kết quả disjoint. Thời gian GPU dưới đây chỉ gồm lượt render scene, **không gồm hand pass, compositor hay % sử dụng GPU**. Nếu extension không có thì báo thiếu dữ liệu, không suy diễn từ FPS.
- Draw calls/tam giác cộng cả render scene và bàn tay. Thời gian generation/meshing/streaming tổng hợp cả quá trình load; phân bố chunk thay đổi theo tầm nhìn nên không coi khác biệt đó là tăng tốc thuật toán mesher.

## Kết quả trước/sau

| Chỉ số | PC trước → sau | Mobile giả lập trước → sau |
| --- | --- | --- |
| Tầm nhìn | 6 → 6 chunk | 6 → 3 chunk |
| Buffer dựng hình | 1280×720 → giữ nguyên | 780×1688 → 390×844 |
| FPS trung bình trong cửa sổ đo | 57,36 → 57,69 | 57,53 → 59,85 |
| Frame p50 / p95 | 16,7 / 17,2 → 16,7 / 17,1 ms | 16,7 / 17,1 → 16,7 / 16,9 ms |
| GPU scene p50 / p95 | 5,28 / 7,68 → 5,25 / 10,05 ms | 5,31 / 10,00 → 2,01 / 5,84 ms |
| Main-thread TaskDuration | 53,15% → 52,18% | 56,35% → 48,50% |
| JS heap cuối mẫu | 171,1 → 182,8 MiB | 181,0 → 117,7 MiB |
| Typed-array chunk | 66,375 → giữ nguyên MiB | 66,375 → 26,625 MiB |
| Geometry CPU arrays | 54,01 → giữ nguyên MiB | 54,01 → 18,10 MiB |
| Chunk đang giữ | 177 → 177 | 177 → 71 |
| Draw calls p50 | 154 → 154 | 117 → 74 |
| Tam giác p50 | 358.036 → 358.036 | 293.676 → 136.942 |
| updateChunks p95 (gồm load) | 19,3 → 18,3 ms | 19,3 → 9,6 ms |
| Click tạo world → trạng thái chơi | 430 → 588 ms | 405 → 383 ms |

Mobile giảm **75% số pixel**, **59,89% bytes chunk** và **66,49% bytes mesh** bằng giảm tầm nhìn/độ phân giải, không làm mất block. PC giữ chất lượng cũ; FPS gần như không đổi, heap/GPU p95 có dao động xấu hơn nên **không kết luận PC tăng tốc tổng thể**. Mẫu ngắn, thời điểm GC, asset decode và mob spawn có biến động. Thời gian vào world chưa bao gồm dựng xong mọi mesh trong bán kính nhìn.

Mesh vẫn là thuật toán cũ. Kiểm tra riêng cùng center chunk 5 lần: PC p50 14,7 → 14,3 ms, Mobile giả lập 12,5 → 16,1 ms; không đủ bằng chứng để tuyên bố mesher nhanh hơn. Số vertex/index mỗi layer giống hệt: opaque 7.768/11.652; cutout 1.008/1.512; liquid 800/1.200; blend 0/0. Hash block center cả bốn lượt là **3521343438**. Unit test tiếp tục đối chiếu world/mesher/registry/license nguyên gốc.

## Mạng và database

Node 22.18, SQLite WAL tạm trên đĩa, seed 12345. `qa/webcraft/performance-server.mjs before|after` dùng 5 chunk sinh/lưu, 100 lần lấy snapshot cùng revision, 1.000 lần ghi vị trí đổi yaw, 100 lần đọc/giải nén chunk; Socket.IO thực trên loopback, 20 yêu cầu snapshot tuần tự. Baseline fixture là đúng hàm packet trước cache, chỉ override trong process QA. Không ghi khóa/cookie/tài khoản vào báo cáo.

| Chỉ số | Trước | Sau |
| --- | --- | --- |
| Đóng gói chunk lặp lại p50 / p95 | 0,513 / 0,752 ms | xấp xỉ 0 ms khi cache hit |
| Packet đầu/cache miss max trong mẫu | 3,48 ms | 3,14 ms |
| Chunk RPC round-trip loopback p50 / p95 | 1,85 / 4,80 ms | 1,02 / 4,20 ms |
| Binary payload / snapshot | 4.397 bytes | 4.397 bytes |
| SQLite state write p50 / p95 | 0,078 / 0,184 ms | 0,078 / 0,208 ms |
| SQLite chunk read + inflate p50 / p95 | 0,559 / 1,177 ms | 0,523 / 1,058 ms |
| Generate + persist p50 / p95 | 88,17 / 91,43 ms | 86,78 / 92,74 ms |
| Node RSS cuối workload | 119,9 MiB | 114,9 MiB |

Cache tránh copy/nén lại snapshot đã có revision giống nhau; bytes mạng không giảm. First miss và chunk đổi vẫn phải copy/nén. Promise được dùng chung cho các yêu cầu đồng thời, lỗi nén bỏ cache để retry; revision mới không ghi đè bytes snapshot cũ đang truyền. Cache đi theo chunk và được giải phóng khi LRU unload. Không thay codec, expected-ID/CAS, receipt, block delta hoặc persistence.

SQLite không phải điểm nghẽn trong workload này, do đó không đổi schema, transaction, save batching hoặc thuật toán lưu. Kết quả cache hit nhỏ hơn độ chính xác có ý nghĩa của microbenchmark; không dùng để tuyên bố tăng tốc toàn hệ thống hàng nghìn lần. RTT loopback mẫu nhỏ không đại diện 4G/Internet. Chưa load test 64 client đồng thời hoặc map kích thước cực lớn.

## Những thay đổi thực hiện

- Addon `webcraft/js/performance/`: cấu hình riêng Auto/Eco/Balanced/High/Custom, bộ đo tùy chọn, UI và input cảm ứng. Mặc định PC giữ nguyên; Mobile auto Balanced: 3 chunk, pixel ratio tối đa 1, tắt cloud và giảm particle. Eco 2 chunk / 0,75; High 4 chunk / 1,5. Đây là điều chỉnh chất lượng, không thay world data.
- Cài đặt mới lưu riêng `blockhaven.performance.v1`; thông số đồ họa gốc được giữ khi dùng preset và phục hồi khi chọn Custom. Không xóa `webcraft.settings`, IndexedDB hoặc worlds. Auto chỉ nhận thiết bị có touch **và** pointer coarse; người dùng có thể bật/tắt thủ công.
- Tự giảm resolution có giới hạn, chỉ với preset Mobile khi hơn 25% frame >40 ms trong cửa sổ 8 giây đang chơi/visible, mỗi lần giảm 0,25, sàn 0,5. Không tự tăng giảm qua lại, không đổi seed/chunk/physics. Có nút tắt; nên ghi lại ratio khi benchmark.
- Cảm ứng: cần trái 8 hướng, kéo canvas để nhìn, giữ đào/đánh/đặt/dùng, nhảy/lên/bơi, xuống/sneak, giữ chạy, bật bay Creative, hotbar, inventory, chat và pause. Tap nhanh giữ input qua ít nhất một frame; cancel/blur/đổi màn hình giải phóng input. Giữ nguyên player controller và kiểm tra online trên server.
- UI hỗ trợ dọc/ngang, safe areas, inventory và hotbar vừa chiều rộng; cửa sổ kho có nút đóng, không cần Esc/pointer lock trên điện thoại.
- Tái dùng packet gzip theo revision trên server. Không thêm runtime dependency, không thay engine hoặc Block/Item ID/chunk/native save.

## Các cơ chế giữ nguyên sau đánh giá

| Cơ chế | Hiện trạng / quyết định |
| --- | --- |
| Face culling | Có sẵn trong buildChunkMesh, giữ nguyên |
| Frustum culling | Mesh có bounding sphere, Three.js culling mặc định; giữ nguyên |
| Texture atlas | Có sẵn với shader/UV/texture animation; không tạo atlas thứ hai |
| Chunk streaming | Có radius, budget, sort theo khoảng cách/dirty, unload/dispose; dùng preset thay đổi radius |
| Batch processing | Có material layers/chunk, cloud save batching và importer chunk batches; giữ nguyên |
| Delta update | Multiplayer chỉ gửi block delta, CAS/revision, poses quantize; giữ nguyên |
| Web Workers | Có server core terrain generator và importer worker; chưa chuyển toàn plugin terrain/mesher client sang worker |
| Greedy meshing | Chưa thêm: AO/smooth-light/biome tint/atlas và nhiều shape cần bảo toàn; mẫu hiện tại chưa chứng minh đáng thay thuật toán |

Generation/meshing đồng bộ vẫn có thể gây frame spike khi khám phá, đặc biệt terrain dày/đổ bóng phức tạp. Cần profile phiên di chuyển dài trên điện thoại thật trước khi đầu tư worker mesher/greedy. Không coi benchmark đứng yên là bảo đảm FPS khi bay nhanh, mưa/boss, map import lớn hoặc chơi lâu.

## Kiểm thử và tái lập

- **57/57** unit/integration/regression đạt, gồm bảo toàn preset gốc, adaptive floor, cache hit/invalidation/snapshot cũ, CAS/receipt/restart, storage/importer/bhmap/community/locale/accounts/hosting. `qa/webcraft/performance-regression.log`.
- **Playwright MCP cảm ứng**: tạo world qua UI, multi-touch/pointer input từ CDP, cần đi/look/bay lên xuống, chọn item từ Creative palette rồi đưa vào hotbar, chọn ô, đào/đặt, chat và menu/monitor; dọc 390×844 và ngang 844×390, không tràn, không kẹt key, không pointer lock; pageErrors=[]. `touch-browser.js`, `touch-final-report.json`, `touch-portrait.png`, `touch-landscape.png`.
- **PC + Mobile online cách ly**: tạo/mời/cấp quyền, avatar, đào/xây, PvP, chat, offline/reconnect; Mobile đi bằng joystick và chat đến PC; pageErrors=[]. `multiplayer-browser.js` nhận `{mobileFriend:true}`, kết quả `performance-multiplayer-report.json`.
- Cú pháp 72 script lượt từ hai HTML và backend world.js đạt. Parent `npm run build` đạt tsc strict + Vite; vẫn có cảnh báo bundle >500 KB, không suppress. `performance-syntax.json`, `performance-build.log`.

Chạy server QA `node qa/webcraft/storage-preview.mjs` với DB Temp, rồi gọi các function harness bằng Playwright MCP. Các file JSON benchmark tương ứng cùng thư mục `qa/webcraft/`. Chỉ dừng server QA của nhiệm vụ, không kill backend người dùng hoặc xóa storage.

Để tự đo trên máy/điện thoại thật: **Cài đặt → Hiệu năng và cảm ứng → Hiện bảng đo**, quay lại chơi 30–60 giây trong cùng cảnh/lộ trình, mở lại và **Tải báo cáo đo JSON**. Ghi thêm model thiết bị, hệ điều hành/trình duyệt, loại mạng và nhiệt độ máy; JSON không tự xác minh thiết bị thật. Báo cáo chỉ chứa số đo và môi trường dựng hình, không player, tên world, inventory, token hoặc chat. GPU timer và CPU hệ thống cần công cụ profiling trình duyệt/thiết bị khi muốn phân tích sâu.
