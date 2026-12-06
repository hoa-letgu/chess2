# WORMZILLA.IO

Game sinh tồn nhiều người thời gian thực, thêm vào thư viện Board Arena. Đăng nhập bằng tài khoản hiện tại, chọn skin, nhập cùng mã phòng và bấm **Vào đấu trường**. Mặc định phòng công khai `NEON`; tạo nhóm bạn bằng một mã khác, từ 2–16 ký tự chữ/số/dấu gạch ngang. Tối đa 16 người trong một phòng, tối đa 32 phòng đồng thời trên tiến trình API hiện tại.

## Bộ sưu tập skin — 2026-12-06

15 skin: giữ 5 màu gốc và thêm Lục Ngọc, Vàng Mật, Cyber Samurai, Ngân Hà, Hàn Băng, Phượng Lửa, Rồng Hoàng Kim, Đế Vương Bóng Đêm, Cầu Vồng Tinh Vân, Thiên Long Tinh Tú. Bộ lọc Tất cả / Hiếm & Sử thi / Huyền thoại+, xem trước bằng cùng canvas renderer dùng trong trận. Có thể chọn trước khi đăng nhập; skin được nhớ theo trình duyệt bằng `wormzilla.skin.v1`, không phải bộ sưu tập/mua hàng trong tài khoản hoặc đồng bộ lựa chọn giữa thiết bị.

Tất cả miễn phí. Độ hiếm chỉ phân loại hình thức, không phải tỷ lệ rơi/vật phẩm trả phí hoặc số lượng giới hạn. Không thay tốc độ, collision radius, điểm, tăng tốc, bảo vệ xuất hiện hoặc ví. Chỉ áp dụng khi vào lượt mới. Khởi động lại API và build/tải lại UI để hai phía có đủ catalog mới.

Catalog dùng chung tại `ui_chess/src/games/Wormzilla/skins.json`: client import lúc build, Node import JSON lúc chạy (Node 22.18+ như backend hiện tại). Khi đóng gói server phải giữ file này cùng source hiện có. ID 0–4 và màu cũ giữ nguyên, chỉ thêm cuối; không đổi thứ tự ID đã phát hành. Máy chủ chỉ chấp nhận số nguyên trong catalog, giá trị sai về 0; snapshot giữ `skin` là màu để tương thích, thêm `skinId` để các client vẽ đúng hoa văn/phụ kiện. Màu hạt thức ăn vẫn là 5 màu gốc.

Lục Ngọc và Vàng Mật dùng 4 sprite 64px từ **Snake Sprites 2D** của **Bas de Reuver / BdRGames**, CC0: https://opengameart.org/content/snake-sprites-2d. Ảnh đóng gói tại `ui_chess/public/wormzilla/skins/`, nguồn/giấy phép tại CREDITS.md cùng thư mục; không hotlink, không lấy skin thương mại. Tám mẫu đặc biệt còn lại được dựng bằng canvas riêng, không quảng cáo là skin trích xuất từ Slither.io hoặc tài sản hiếm của game khác.

Renderer cache các đốt rắn theo skin/biến thể, tái sử dụng cho trận và preview; không tạo gradient/tải ảnh mỗi frame của mỗi đốt. Đây không phải benchmark FPS trên điện thoại thật. Kiểm thử: `node --test api/arena/wormzilla.test.js`, strict build UI; Playwright `qa/wormzilla/skins-browser.js` qua sảnh với hai tài khoản/SQLite tạm, có Mobile cảm ứng giả lập. Không xóa storage người dùng.

## Điều khiển và luật

- Máy tính: hướng chuột hoặc WASD/phím mũi tên để lái, giữ Space hoặc nút tăng tốc.
- Điện thoại: kéo cần điều hướng bên trái, giữ nút tăng tốc bên phải. Sâu luôn tiến về phía trước.
- Ăn hạt sáng để tăng năng lượng và chiều dài. Tăng tốc tiêu hao năng lượng, không giảm dưới 20.
- Chạm rìa hoặc thân sâu đối thủ sẽ kết thúc lượt. Va trực diện hạ cả hai. Không va với chính mình; có 1,75 giây bảo vệ va chạm người chơi sau khi xuất hiện (vẫn phải tránh rìa).
- Sâu bị hạ để lại năng lượng. Có thể chơi lại ngay trong cùng phòng; không cần đủ người mới bắt đầu.
- Mất kết nối/rời phòng kết thúc lượt. Kết nối lại rồi vào đấu trường sẽ bắt đầu lượt mới, không khôi phục thân cũ.

## Tích hợp hiện có

Game dùng Socket.IO tại `/arena-socket`, cùng xác thực cookie, kiểm tra nguồn kết nối và thu hồi phiên của hệ thống. Client chỉ gửi góc lái/tăng tốc; máy chủ quyết định vị trí, va chạm và điểm. Không nhận tọa độ, điểm hoặc kết quả do người chơi tự khai.

Máy chủ mô phỏng 20 bước/giây, phát trạng thái 10 lần/giây; giao diện nội suy chuyển động và có camera, bản đồ nhỏ, top người chơi. Đây là online thật: không thêm bot giả làm người chơi. Hình sâu ở menu là trang trí.

Admin → **Bảo trì trò chơi** có WORMZILLA.IO: bật bảo trì ẩn thẻ game và chặn lượt vào/chơi lại mới; người đang chạy vẫn có thể kết thúc lượt. Dùng chung cơ chế bảo trì với thư viện.

Kỷ lục năng lượng cao nhất, tổng hạ gục và số lượt của từng tài khoản lưu ở bảng SQLite `wormzilla_scores`, nằm trong các bản sao lưu SQLite hiện có. Phòng và cơ thể sâu chỉ nằm trong bộ nhớ; khởi động lại API sẽ bắt đầu đấu trường mới. Game miễn phí 0 xu, không ghi vào tỷ lệ thắng/thua hoặc trình xem lại của các game cờ; không thay đổi ví hay doanh thu.

## Chạy và kiểm tra

Khởi động lại API bằng lệnh hiện tại và giao diện bằng `npm run dev`; với bản public, build lại UI trước. Không cần cổng/socket mới ngoài cấu hình proxy hiện có.

Trong `api`: `node --test arena/wormzilla.test.js` hoặc `npm test`. Trong `ui_chess`: `npm run build`.

Đã kiểm tra hai người qua socket và hai phiên trình duyệt, di chuyển, phòng tách biệt, chặn phiên trùng, va chạm, chơi lại, lưu điểm, điều khiển và bố cục điện thoại. Minh chứng nằm tại `qa/wormzilla` ở gốc dự án. Chưa kiểm thử tải lớn hay chạy phân tán nhiều API; giữ một tiến trình API cho các phòng này.
