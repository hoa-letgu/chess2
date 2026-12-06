# Khảo sát chuyển gameplay hải tặc sang BLOCK HAVEN

Ngày: 2026-12-03 (Asia/Bangkok). Phạm vi được yêu cầu: đọc `block-haven-old`, tái dùng dữ liệu/logic tương thích và tài nguyên có giấy phép; không đưa engine cũ vào WebCraft.

## Nguồn đầu vào chưa có

**Cập nhật nhiệm vụ sau:** người dùng đã cho phép tìm nguồn mới trên mạng. Đã clone và tích hợp phần bản đồ/công trình của Pirate Seas MIT, có lối vào Quần đảo hải tặc; xem PIRATE_SOURCES.md. Việc thiếu source cũ dưới đây vẫn áp dụng cho chuyển 71 trái/Haki/NPC/boss, không có nghĩa toàn bộ nội dung đảo đang bị chặn.

Không tìm thấy `block-haven-old` trong workspace `C:\Users\hoale\Downloads\chess_ui_shacn\chess2`.

Đã kiểm tra tên file/thư mục, kể cả ignored/hidden ngoài node_modules/.git/dist trong workspace; thư mục cha và các thư mục ứng viên trong Downloads/Desktop/Documents đến độ sâu giới hạn. Đã kiểm tra riêng cây chess_ui_shacn đến độ sâu 6. Chỉ thấy backend `api/blockhaven`, không phải source game cũ. Danh sách entry trong `ui_chess/src/src.zip` cũng không có tên Blockhaven/fruit/Haki/pirate/One Piece/license/credits; không giải nén hoặc chạy archive đó. Đây không phải khẳng định đã tìm toàn bộ ổ đĩa.

ROADMAP giai đoạn 7 hiện ghi source Blockhaven cũ đã bị xóa trong nhiệm vụ trước. Cần người dùng chỉ đường dẫn đầy đủ tới bản còn giữ hoặc bản sao lưu. Không tạo thư mục rỗng để coi là nguồn đã có; không suy đoán mã/giấy phép từ mô tả hội thoại.

| Yêu cầu | Trạng thái xác minh nguồn |
| --- | --- |
| 71 trái ác quỷ, tên/ID/hệ/chỉ số | Chưa có source; chưa kiểm đếm, deduplicate hoặc chuyển |
| Haki, kỹ năng, gameplay hải tặc | Chưa đọc được logic/cooldown/quy tắc cũ |
| Boss, NPC | Chưa có định nghĩa/model/AI/loot nguồn |
| Tàu thuyền | Chưa có dữ liệu hình học, điều khiển hoặc va chạm nguồn |
| Đảo, công trình, kho báu | Chưa có map/block palette/chunk/seed nguồn để đổi |
| Nhiệm vụ và bộ sưu tập | Chưa có catalog, tiến độ hoặc save schema nguồn |
| Giấy phép tài nguyên | Chưa có LICENSE/CREDITS/nguồn tác giả để đối chiếu |

## Điểm tích hợp đã xác minh ở WebCraft hiện tại

Đã đọc phần kiến trúc/plugin trong `webcraft/docs/ARCHITECTURE.md` và mẫu plugin `feat_village.js`; không đọc toàn bộ source engine.

| Nhóm module dự kiến | Interface hiện có có thể tận dụng |
| --- | --- |
| Catalog trái/kỹ năng | `FEATURES.items`, `recipes`, `textures`, `useItem`; chỉ đăng ký thêm sau ID hiện hữu |
| Năng lực, Haki, cooldown | `attack`, `damageTaken`, `tick`, `useItem`; dữ liệu gameplay tách renderer |
| Hải tặc, NPC/boss và loot | `MOB_DEFS`, `MODELS`, `useMob`, `spawn`, `onDeath`, `game.spawnMob` |
| Tàu/thuyền | `playerMove` cho điều khiển/riding và entity/module riêng; tái dùng physics phù hợp sau khảo sát |
| Đảo/công trình/kho báu | Converter → `.bhmap`/canonical structure → Map Importer preview/rotation/checkpoint/apply; không đưa terrain engine cũ sang |
| Nhiệm vụ, bộ sưu tập, tiến độ | `FEATURES.save/load` với khóa có namespace; giữ nguyên save khác và dữ liệu plugin lạ |
| Giao diện hướng dẫn/trạng thái | `SCREENS`, HUD/plugin UI, bản dịch tiếng Việt riêng |

Đây là điểm mở rộng được tài liệu engine xác nhận, không phải bằng chứng tất cả chức năng nguồn cũ đã tương thích. Các hành vi thật cần được kiểm thử sau khi đọc source.

## Các bước khi nhận đúng đường dẫn

1. Đọc AGENTS/README/LICENSE/CREDITS của nguồn cũ, lập inventory nhỏ theo đường dẫn, hash/version và nguồn gốc. Không chạy script/copy engine hoặc đọc bundle/assets base64 toàn bộ.
2. Kiểm đếm chính xác 71 trái từ registry nguồn, giữ ID kỹ thuật, phát hiện trùng/thiếu, phân loại dữ liệu thuần và các phụ thuộc engine/render/network/storage.
3. Lập bảng giấy phép cho từng nhóm ảnh/model/texture/âm thanh/map: tác giả, URL, license, quyền sửa/redistribute và yêu cầu attribution. Tài nguyên không đủ thông tin không được đưa vào bản phát hành; dữ liệu/logic và tài nguyên được xử lý riêng.
4. Chuyển từng nhóm module nhỏ, ưu tiên catalog và state/cooldown, adapter WebCraft, save/load; kiểm thử nhóm đó trước nội dung tiếp theo. Tính năng hải tặc phải bật rõ ràng cho world mục tiêu, không âm thầm thay terrain/save đang có.
5. Chuyển công trình bằng converter có mapping/source report, giữ ID/metadata gốc có thể biểu diễn; nguồn chưa hỗ trợ cần adapter riêng có fixture kiểm thử. Không tự mở .mca/.nbt/.mcworld hay đổi giới hạn Importer.
6. Chạy unit tương tác năng lực/sát thương/nước/cooldown, save/load và lỗi dữ liệu; kiểm tra syntax/hồi quy registry/storage/importer và Playwright qua UI với world/context QA riêng. Không hứa FPS hay multiplayer khi chưa triển khai/đo.
7. Cập nhật CURRENT_STATUS/ROADMAP theo chức năng thực sự đã chuyển, ca kiểm thử và hạn chế, không đánh dấu hoàn thành chỉ vì có catalog.

## Kết quả nhiệm vụ khảo sát này

Chưa chuyển chức năng hoặc phát hành tài nguyên vì chưa có source yêu cầu. Không sửa game engine, registry, save, tài khoản hoặc kho map. Không chạy lại test gameplay/build vì thay đổi chỉ là tài liệu khảo sát và tiến độ. Công việc phụ thuộc nguồn sẽ tiếp tục khi có đường dẫn đúng.
