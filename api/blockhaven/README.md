# BLOCK HAVEN — Backend và lưu trữ

Node.js >=22.18, Express và node:sqlite có sẵn trong dự án. Importer dùng PrismarineJS; không viết lại engine. Khởi động bằng `start-blockhaven.cmd` ở thư mục gốc, mặc định cổng 5186; đóng phiên static WebCraft cũ nếu đang chiếm cổng. Mở **http://127.0.0.1:5186/blockhaven/**. Hoặc trong `api/`, chạy `npm run start:blockhaven`, mặc định cổng API hiện có 3001 nếu chưa đặt PORT.

Chỉ chạy một tiến trình Arena/API cho mỗi DB đang sử dụng. `api/data/arena.sqlite` là đường dẫn mặc định; `ARENA_DB_PATH` có thể cấu hình trong `api/.env`. Đường dẫn cấu hình tương đối tính từ thư mục API. Không dùng SQLite QA trong Temp làm DB thật. Giữ DB và thư mục backup ngoài web root. Tài khoản BLOCK HAVEN dùng chung đăng ký, mật khẩu scrypt và cookie phiên HttpOnly của Arena; không có mật khẩu quản trị mặc định mới.

## Cách dùng

1. Chọn **Tài khoản và lưu thế giới**, đăng ký hoặc đăng nhập.
2. Chọn **Lưu cục bộ trên máy** hoặc **Thế giới trên máy chủ**. Sau tải lại trang, mặc định vẫn là cục bộ để tránh tự chuyển save cũ.
3. Muốn chuyển save cũ: trong danh sách cục bộ, chọn thế giới → **Lưu bản sao lên máy chủ**. Bản gốc không bị đổi/xóa; bản trực tuyến có world ID mới, giữ Block/Item ID, seed và dữ liệu khác.
4. Save máy chủ có revision. Khi có xung đột, không tự ghi đè. Có thể **Sao chép cache về cục bộ**, hoặc **Giữ bản cục bộ rồi tải lại máy chủ**; nút sau tạo bản cục bộ hoàn chỉnh trước khi bỏ batch xung đột và cho mở lại bản máy chủ.
5. Trong danh sách trực tuyến, chọn thế giới → **Tạo bản sao lưu**. Vào **Sao lưu và khôi phục** để tạo thế giới mới từ bản sao. Không ghi đè thế giới hiện tại.

IndexedDB gắn với origin (giao thức/host/cổng), không gắn với đường dẫn. Giữ cùng origin cũ để thấy save cũ, ví dụ từ `/` sang `/blockhaven/` trên cùng `http://127.0.0.1:5186`. `localhost`, `127.0.0.1`, địa chỉ LAN, file:// và cổng khác nhau có storage khác nhau. Dữ liệu không tự biến mất khi đổi origin, nhưng trình duyệt không cho trang mới đọc origin cũ. Có thể chuyển save giữa origin qua file .webcraft/JSON bằng Universal Map Importer; bản nhập tạo world mới. Xem importer/README.md.

## Ranh giới kiến trúc

`Game.save → SaveDB facade → IndexedDBStorage hoặc BHCloudStorage → API → BlockhavenStore → SQLite`.

- `webcraft/js/save.js`: IndexedDB gốc `webcraft`, DB version 1, stores worlds/chunks giữ nguyên. Ngừng tự xóa save ver<2; ẩn save không tương thích khỏi danh sách chơi, giữ dữ liệu để xử lý sau. Lỗi I/O được báo thay vì coi là đã lưu.
- `webcraft/js/storage/adapter.js`: chọn chế độ, tài khoản, hàng đợi save; engine chỉ gọi interface lưu trữ. Hook duy nhất trong Game.save là giao metadata và gọi flush chunk hiện hữu trong một phiên save.
- `cloud.js`, `cache.js`: cache riêng `blockhaven-cloud-cache`, phân vùng owner/world; lưu draft và batch TypedArray bền vững trước mạng. Không nâng version, xóa hoặc dùng chung key với DB cũ.
- `codec.js`, `sha256.js`: Uint16 little-endian/base64 cho block, Uint8 cho meta; SHA-256 phát hiện chunk đổi. Có fallback cho LAN HTTP thiếu SubtleCrypto. Không hash trong render loop.
- `storage/ui.js`: UI tài khoản, chọn nguồn lưu, backup và khôi phục; bản dịch riêng ở `locales/storage-vi.js`.
- `api/blockhaven/codec.js`, `store.js`, `routes.js`: validation, compression, ownership, transaction và endpoint; lắp vào Arena/API hiện có, phục vụ game tại `/blockhaven/`.

SQLite thêm `bh_worlds`, `bh_chunks`, `bh_staged`, `bh_commits`, `bh_backups`, `bh_backup_chunks`. Không DROP bảng cũ. Dùng WAL/index/transaction của kết nối Arena. Lưu metadata JSON nguyên trường (nhân vật, vị trí, inv, armor, effects, tiles/chest, dimension, weather, stats, plugin JSON), chunk BLOB deflate level 1 và biome JSON. Terrain chưa sửa được sinh lại theo seed như upstream. Không lưu từng block thành một mesh/bản ghi SQL.

## Giao thức và tính nhất quán

API tài khoản hiện hữu: `/api/arena/auth/register`, `/login`, `/logout`; phiên hiện tại `/api/arena/me`.

| Endpoint /api/blockhaven | Hành vi |
| --- | --- |
| GET /worlds | Chỉ thế giới của tài khoản hiện tại |
| GET /worlds/:id | Metadata và revision |
| GET /worlds/:id/chunks?revision=N&after=K | Tối đa 8 chunk/trang; 409 nếu revision đổi |
| POST /worlds/:id/stage | Tối đa 8 chunk/đợt, job UUID; chưa xuất bản |
| POST /worlds/:id/commit | CAS base revision + metadata + số chunk; chốt tất cả chunk đã stage trong một transaction |
| GET/POST /worlds/:id/backups | Liệt kê/tạo snapshot thuộc chủ sở hữu |
| POST /backups/:id/restore | Khôi phục thành world ID mới |

Cookie phiên, header `X-BH-Owner` và cùng origin kiểm soát truy cập. Mọi POST yêu cầu `X-Arena-Request: 1`; đổi tài khoản ở tab khác không được gửi draft của tài khoản cũ sang tài khoản mới. Chưa có chia sẻ world hoặc multiplayer.

Client giữ batch cố định đến khi nhận ACK; job idempotent chống commit trùng khi mất phản hồi. Ghi mới trong lúc gửi giữ generation mới ở trạng thái pending. Nếu trình duyệt dừng giữa khâu gom chunk, draft collecting không tự xuất bản khi mở lại; có thể cứu cache sang local. Chỉ sau tải đủ các trang cùng revision mới thay cache snapshot. Khi có mạng, mở world trực tuyến luôn xác minh/tải bản máy chủ; không âm thầm mở cache cũ như bản chính. Khi mất mạng trong ván đang mở, vẫn lưu pending trên máy; khi vào lại qua danh sách có thể chọn bản cache để sao chép cục bộ, nhưng mở trực tuyến cần kết nối.

Tái dùng autosave upstream khoảng 45 giây khi chơi, pause, về tiêu đề và đổi dimension; retry pending mỗi 15 giây/khi có sự kiện online. Thông báo phân biệt đã lưu cục bộ, chờ gửi, đã lưu máy chủ và xung đột. Đóng cưỡng bức tab/mất điện trước checkpoint có thể mất thay đổi chưa kịp lưu; beforeunload là best effort, không phải bảo đảm ghi xong. Không xóa cache/site data khi còn pending.

Giới hạn hiện tại: JSON request 8 MB, metadata 2 MB, 8 chunk/đợt, 20.000 chunk trong một commit. Stage chưa chốt hết hạn sau 24 giờ; batch IndexedDB giữ đủ dữ liệu để gửi lại. Chuỗi tên world máy chủ tối đa 256 ký tự, định dạng world được nhận là 2. Không chuyển ver<2 hoặc sửa ID lạ; giữ nguyên dữ liệu cũ. Chưa có nút xóa world trực tuyến. Snapshot per-world lưu trong cùng DB, cần backup toàn DB ra thiết bị khác để bảo vệ trước hỏng/mất đĩa.

## Sao lưu toàn hệ thống

Tái dùng backup SQLite nhất quán hiện có, bao gồm tài khoản, xu, dữ liệu các game và mọi bảng `bh_*`. Cấu hình `ARENA_BACKUP_ENABLED`, `ARENA_BACKUP_DIR`, `ARENA_BACKUP_INTERVAL_HOURS` (mặc định 24), `ARENA_BACKUP_KEEP` (mặc định 7). Dùng giá trị hiện hữu trong .env; không tự đổi thiết lập người dùng.

Từ `api/`:

```powershell
npm run db:backup
npm run db:restore -- "C:/backups/arena-backup.sqlite" "C:/restore/arena-restored.sqlite"
```

Lệnh restore chỉ tạo tệp đích mới và kiểm tra SQLite/FK, từ chối ghi đè. Dừng API, giữ DB đang dùng và backup, rồi đổi `ARENA_DB_PATH` sang tệp đã khôi phục và khởi động lại; kiểm tra tài khoản và world trước khi loại bỏ bản cũ. Không copy tùy tiện tệp DB đang chạy bỏ qua WAL. Khôi phục toàn DB ảnh hưởng toàn ứng dụng; muốn chỉ khôi phục một world, dùng UI per-world để tạo bản mới.

## Kiểm tra

```powershell
# Từ workspace
node --test api/blockhaven/storage.test.js qa/webcraft/storage-adapter.test.mjs qa/webcraft/locale.test.mjs
```

Test HTTP cần môi trường cho phép localhost. Playwright MCP có hai kịch bản `qa/webcraft/storage-browser.js` và `storage-local-browser.js`, dùng server QA riêng (`node qa/webcraft/storage-preview.mjs`, port 5187, SQLite tạm và context cách ly). Không chạy fixture trên dữ liệu thật. Kết quả và giới hạn ở CURRENT_STATUS.md; phép đo tổng hợp ở `qa/webcraft/storage-benchmark.json`, không phải benchmark FPS hay cam kết hiệu năng điện thoại.


## Universal Map Importer

Đã bổ sung nhập/xuất WebCraft và schematic, thư viện riêng lưu SQLite, preview và đặt công trình an toàn. Xem [hướng dẫn, schema, API và giới hạn](importer/README.md). Các định dạng .nbt/.mca/.mcworld chưa mở.

## Community Maps

Kho cộng đồng tại `/blockhaven/community/`, dùng chung tài khoản nhưng có API công khai/scoped bearer riêng tại `/api/blockhaven/community/v1`. Metadata `bhc_*` ở SQLite; file `.bhmap` nằm riêng trong `BH_MAP_STORAGE_DIR` hoặc `blockhaven-maps/` cạnh DB. Sao lưu DB đơn lẻ không chứa các file này: cần sao lưu cả hai. [Hướng dẫn self-hosted, OpenAPI, nhiều repository, quyền và bản quyền](community/README.md). Bản map mới mặc định private, không tự đăng dữ liệu thật lên kho ngoài.
