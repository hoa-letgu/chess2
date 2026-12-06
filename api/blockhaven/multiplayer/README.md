# BLOCK HAVEN Multiplayer — webcraft-core-coop-v1

## Chạy và chơi

Bản hiệu năng đã bổ sung điều khiển Mobile: joystick/vuốt nhìn, nút đào/đặt/nhảy/lên/xuống, Creative flight, túi đồ/chat/menu và hotbar. Mở Cài đặt → Hiệu năng và cảm ứng để đổi preset, bật/tắt touch hoặc xuất số đo. PC giữ chất lượng gốc; benchmark Mobile hiện dùng giả lập, chưa nghiệm thu thiết bị thật. Xem PERFORMANCE.md ở workspace.

Chạy backend hiện hữu bằng `start-blockhaven.cmd`, mở `/blockhaven/` trên cùng host/cổng. Đăng ký/đăng nhập ở **Tài khoản và lưu thế giới**, quay lại rồi chọn **Multiplayer · Chơi cùng bạn bè**. Tạo phòng với seed, tùy chọn PvP, lưu mã mời hiện một lần rồi bấm tên phòng để vào. Người khác mở cùng website và nhập mã mời. Chủ phòng dùng **Esc → Thành viên / quyền** để cấp quyền xây dựng, chuyển chỉ xem, chặn hoặc đổi mã mời. T để chat; chuột trái đào/đánh, phải đặt; 1–6 chọn bộ block xây dựng.

Chỉ gửi đường dẫn website và mã mời cho bạn bè, không gửi cookie. Người ở mạng khác cần server public/HTTPS và reverse proxy WebSocket như hướng dẫn hosting hiện có. `localhost` chỉ truy cập trên chính máy đang chạy. Đây chưa phải việc triển khai server ra Internet.

## Phạm vi đã triển khai

- Phòng riêng có mã mời, tối đa 8 người trực tuyến/phòng, 8 phòng hoạt động/server, 10 phòng tạo/tài khoản. Chủ phòng không cần ở lại để bạn bè đã được cấp quyền tiếp tục chơi.
- Nhân vật hình khối nguyên gốc, vị trí/hướng nhìn, nội suy, HP; PvP tùy chọn, sát thương cố định 4, hồi chiêu 650 ms và hồi sinh tại spawn. Không dùng asset hải tặc chưa xác minh.
- Tạo địa hình từ seed bằng **generator lõi WebCraft đã ghim**, trong worker Node. Client tải cột chunk authoritative, không tự sinh địa hình phòng.
- Đào/đặt 6 block tĩnh: stone, dirt, cobblestone, oak_planks, glass, bricks. Creative có bộ xây dựng cố định; inventory tùy ý trên client không cấp thêm quyền đặt block.
- Overworld, vùng di chuyển x/z trong (-490,490), y trong (1,380); chunk vùng đệm đến ±38 cho streaming gần biên. Không sửa giới hạn/định dạng thế giới chơi đơn.
- Vai trò owner/builder/viewer/blocked, chat tối đa 240 ký tự, lịch sử 50 tin/phòng, tải lại 30 tin gần nhất khi vào.
- Lưu SQLite ngay khi sửa block/chat/quyền/HP; vị trí mỗi giây và lúc rời/ngắt kết nối. Sau restart, vào lại phòng từ danh sách để tiếp tục. Mất mạng tạm thời khóa tương tác, tự reconnect và tải snapshot mới; người chơi bấm tiếp tục sau khi đồng bộ xong.

**Không phải toàn bộ Survival WebCraft đã online.** Profile hiện không chạy mob/động vật/boss, AI, crafting/smelting, item drop, container, fluid/redstone/scheduled ticks, plugin generation hoặc dimension khác. Thời gian cố định; sáu block xây dựng không cần mô phỏng động. Không chuyển save cũ thành phòng hoặc nhập/export map vào phòng; chức năng đó vẫn dùng thế giới riêng qua Importer. Gameplay hải tặc còn chờ source cũ. Giao diện phòng responsive; điều khiển cảm ứng gameplay và benchmark điện thoại thật thuộc giai đoạn 9.

## Quyết định kiến trúc

Dùng **Node.js + Socket.IO đã cài trong Arena**, thay vì thêm Colyseus và hai hệ phòng/song song. Namespace `/blockhaven`, transport path `/arena-socket`, cùng origin/cookie Arena. Không thay engine Three.js/classic JS bằng engine mới; chỉ hook prototype/FEATURES trong `webcraft/js/multiplayer/`. Không thêm dependency runtime. Giữ Block/Item ID, chunk 16×384×16, little-endian và native save ver2.

Backend chia `runtime.js` (socket/auth/action), `store.js` (SQLite), `world.js` (chunk/CAS/va chạm), `generator.js` và `generator-worker.js` (tái dùng core generator). Frontend chia network, avatars, game adapter và UI. Renderer chỉ áp block đã ACK; gọi setBlock cục bộ trực tiếp bị từ chối trong phòng. Chơi đơn giữ hook gốc.

SQLite chung Arena, bảng riêng `bhmp_rooms/members/chunks/edits/receipts/chat`; không sửa `bh_worlds`, `bh_chunks`, Community hoặc IndexedDB cũ. Chunk gốc nén được giữ cố định; sparse edits ghi riêng. Load kết hợp base+edits. Không giữ world online trong IndexedDB như một bản chính thứ hai hoặc tự ghi đè save chơi đơn.

## Giao thức và xung đột

RPC ACK: `{ok:true,...}` hoặc `{ok:false,error,code}`. Các event: `mp:list/create/invite/join/chunks/move/edit/hit/chat/role/rotate/leave`. Join yêu cầu registry hash khớp. Không nhận chunk/world bulk từ client.

- `mp:chunks {keys:[[cx,cz],...]}` tối đa 4 cột/yêu cầu, trong bán kính 7 chunk quanh vị trí server. Trả binary gzip của blocks Uint16 LE + meta Uint8 (294.912 byte trước nén), biome và revision. Join kênh theo chunk để chỉ nhận delta vùng quan tâm; giới hạn 30 RPC/giây, queue generator khoảng 64, timeout/memory worker có giới hạn.
- `mp:edit {x,y,z,id,expected,revision,request}` với request UUID. Server kiểm tra membership/quyền, ID bộ xây dựng, biên, khoảng cách 6 block, đường nhìn, ô trống/đào được, va chạm người và nhịp thao tác. Chỉ đào block hiện có hoặc đặt vào air, không ghi đè block khác.
- CAS theo **revision của ô** và expected ID, kèm revision tuần tự của chunk. Hai người sửa hai ô riêng vẫn thành công với snapshot cũ; cùng ô hoặc ABA trả conflict. Transaction ghi edit + chunk revision + receipt trước ACK/broadcast. Retry UUID trả receipt cũ, không thực hiện lại. Chunk snapshot đang truyền có revision riêng; client giữ các delta mới hơn để áp sau snapshot, phát hiện khoảng trống thì tải lại.
- Nhân vật gửi tối đa 10 lần/giây từ client, server nhận tối đa 20; kiểm tra số hữu hạn, ngân sách tốc độ 24 block/giây với burst hữu hạn, AABB từng đoạn 0,2 block và biên. Broadcast volatile 10 Hz dạng mảng số quantize vị trí 0,01/hướng 0,001, nội suy hiển thị; block/chat/quyền dùng reliable events. Đây là kiểm tra chuyển động cơ bản, chưa phải hệ chống gian lận hoàn chỉnh.
- PvP server quyết định HP, range 3,8, LOS, cooldown, hồi sinh; không tin damage do client gửi. Role viewer không tấn công hoặc xây. Session được xác minh trên từng RPC và mỗi giây; token bị thu hồi không tiếp tục thao tác. Một tài khoản chỉ có một phiên active trong một phòng; phiên mới thay phiên cũ.

Chunk cache server LRU mục tiêu 256 cột/phòng, giữ cột gần người chơi; client loại cache xa. Không gửi cả world mỗi frame. Chỉ một tiến trình cho SQLite/phòng; chưa hỗ trợ nhiều Node worker/process cùng chủ trì một phòng hoặc account federation giữa server.

## Vận hành và sao lưu

Toàn bộ tiến trình phòng nằm trong SQLite Arena; backup SQLite hiện có chứa cả `bhmp_*`. Dùng backup/restore-copy hiện có, không chép tệp SQLite đang chạy bằng cách bỏ qua WAL, không ghi đè DB thật. Community blob files vẫn cần backup riêng như tài liệu Community. Mã mời chỉ lưu hash; đổi mã không xóa membership đã có, muốn thu hồi người chơi phải dùng quyền blocked.

Giới hạn finite world là chủ ý của profile đầu tiên để kiểm soát dữ liệu/memory, không thay đổi khả năng infinite terrain chơi đơn. Receipt/edit/base chunk tích lũy bền vững; cần theo dõi dung lượng DB và backup, chưa có xóa phòng/GC/retention receipt tự động. Không tự xóa dữ liệu để tiết kiệm ổ đĩa. Chưa load test 64 client, mạng Internet thật, TLS proxy production hoặc đo RAM/FPS thiết bị thật.

## Kiểm thử

Từ workspace:

```sh
node --test api/blockhaven/multiplayer.test.js qa/webcraft/multiplayer-client.test.mjs
```

HTTP/socket test dùng server/DB tạm: quyền, registry giả, chunk gzip, CAS đồng thời, ID sai, teleport, chat, damage giả, cooldown, reconnect, chặn và thu hồi session. SQLite restart test: terrain âm tọa độ, snapshot, receipt idempotent, CAS riêng ô/ABA, HP/quyền/chat. Client test kiểm tra delta đến trong lúc snapshot đang truyền và chống rollback.

Playwright MCP: chạy QA server `node qa/webcraft/storage-preview.mjs`, sau đó dùng `qa/webcraft/multiplayer-browser.js` với hai context độc lập, tạo tài khoản/phòng qua UI, cấp quyền, nhìn avatar, di chuyển, đặt/đào, PvP, chat và offline/reconnect. Không dùng tài khoản/DB thật. Kết quả tại `qa/webcraft/multiplayer-browser-report.json`, `multiplayer-regression.log`, `multiplayer-measurements.json`. Số đo nén/worker không phải benchmark FPS.

Giữ MIT WebCraft/TomEageer và credits media gốc. Avatar mới chỉ gồm hình hộp được tạo bằng code, không thêm tài nguyên Minecraft/Mojang hay engine cũ.
