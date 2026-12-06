# Báo cáo hoàn thiện web game — 01/12/2026

## Đã triển khai

1. Công bố bộ luật cộng đồng của đủ 13 trò, chế độ và giới hạn; lưu bản luật theo từng bàn mới. Đồng nhất cờ tướng offline với online về thua khi hết nước hợp lệ.
2. Đồng hồ online do máy chủ quyết định, nhiều cấu hình, cộng giây theo lượt, xử lý hết giờ một lần và tránh tính thời gian máy chủ dừng.
3. Đổi mật khẩu, mã khôi phục cá nhân dùng một lần, quản lý và thu hồi phiên; thu hồi cả socket của phiên bị hủy.
4. Sao lưu SQLite định kỳ/thủ công, kiểm tra toàn vẹn, giữ số bản cấu hình được và công cụ khôi phục vào tệp mới. Sửa lỗi TypeScript để build toàn dự án thành công, không tắt kiểm tra nghiêm ngặt.
5. Hồ sơ, thống kê ván online, lịch sử có bộ lọc/phân trang và trình xem lại chỉ đọc của 13 trò.

## Build và kiểm tra mã

- `ui_chess`: `npm run build` đạt, gồm `tsc -b` và Vite; xem `build-final.log`.
- Kiểm tra ESLint các tệp tính năng mới đạt; `lint-new-features.log` trống. Không tuyên bố toàn bộ mã cũ đạt ESLint.
- `git diff --check` đạt.
- Ba bản sao nguồn không được dùng đã chuyển vào `ui_chess/archive/legacy-copies`, giữ lại để tham khảo.
- Vite còn cảnh báo gói JavaScript chính khoảng 546 kB; không phải lỗi build. Có thể tiếp tục tách gói khi tối ưu tốc độ tải.

## Kiểm thử API và luật

- API: **110/110 đạt**, gồm HTTP, CSRF, quyền admin, ví/giữ cược/kết toán, bảo trì, thanh toán mô phỏng, realtime, đồng hồ, tài khoản, sao lưu và lịch sử. Xem `api-final.log`.
- Bộ kiểm thử game phía giao diện: **157/157 đạt**; xem `game-tests.log`.
- Kiểm tra bổ sung các tiện ích cũ của Go/cờ tướng: đạt; xem `legacy-checks.ts` và `legacy-checks.mjs`.
- HTTP/socket test cần quyền kết nối mạng nội bộ. Lượt chạy bị chặn kết nối localhost đã được chạy lại với quyền phù hợp; số 110/110 là kết quả cuối.

## Kiểm thử trình duyệt

Thực hiện bằng Playwright CLI/Edge headless trên API thử tại 127.0.0.1:3002 và giao diện tại 127.0.0.1:5187. Dùng SQLite tạm, tài khoản QA, bàn 0 xu; không dùng tài khoản hoặc số dư thật. Kiểm tra bố cục ở 1440×1000 và 390×844.

- **36/36**: tài liệu luật 13 trò và giới hạn cờ vây, mở trên điện thoại, chỉnh hồ sơ, lịch sử và điều hướng bản ghi của cả 13 trò; ô bàn xem lại không gửi nước đi. `browser-features.json`, `browser-features-final.log`.
- **16/16**: hai ngữ cảnh người chơi tách biệt, cùng nhận nước e2–e4 và lượt, cộng giây đúng, cùng nhận kết quả hết giờ, đồng hồ dừng; đổi mật khẩu, thu hồi phiên khác, tạo mã một lần, khôi phục bằng giao diện điện thoại và đăng nhập lại. `browser-clock-account.json`.
- **5/5**: admin tạo bản sao lưu trên SQLite tệp thật của môi trường thử, xác minh lại thành công, giao diện không tràn ngang điện thoại. `browser-backups.json`.
- **14/14**: mở chế độ offline của 13 trò từ nút chơi tại sảnh, bàn có nút thao tác và không có lỗi chạy ứng dụng. `browser-offline.json`.
- **5/5**: thực hiện một nước hợp lệ và nhận phản hồi bot của cờ vua, cờ tướng, cờ vây và caro, không có lỗi chạy. `browser-offline-moves.json`.
- Tổng **76 kiểm tra trình duyệt đạt**. Ảnh minh chứng nằm trong thư mục này: `rules-*`, `replay-*`, `clock-*`, `security-mobile.png`, `backups-*`.

Thời gian hết giờ dùng điểm tăng giờ chỉ tồn tại trong máy chủ QA (`preview.mjs`) để kiểm thử nhanh; không thêm điểm này vào API thật. Các ván xem lại được tạo mẫu từ engine máy chủ, không phải dữ liệu người dùng. Không coi các kiểm thử này là chứng nhận mọi nhánh luật hoặc mọi nhà cung cấp thanh toán thật.

## Giới hạn được công bố

- Cờ tướng chưa xử đầy đủ trường chiếu/trường tróc chuyên sâu; cờ vây chưa có xác nhận quân chết giữa hai người. Đã công bố rõ trong luật, chưa triển khai đấu hạng.
- Ván cũ không có bản ghi không thể tự dựng lại; ván đang chơi khi cập nhật có thể chỉ xem được đoạn ghi về sau.
- Tự khôi phục mật khẩu cần mã đã tạo trước đó; chưa có email.
- Đồng hồ hoạt động trên một API với SQLite hiện tại, chưa kiểm thử phân tán nhiều máy chủ hoặc tải lớn.
- Chưa chạy migration trên SQLite thật của chủ dự án; khi khởi động lại API, các bảng mới tự bổ sung mà không xóa dữ liệu. Đã kiểm tra bằng dữ liệu cũ mô phỏng trong bộ test.

Hướng dẫn sử dụng và khôi phục: `api/arena/OPERATIONS.md` ở gốc dự án. Khởi động lại API và giao diện sau khi cập nhật.
