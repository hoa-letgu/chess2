# Vận hành tài khoản, đồng hồ, dữ liệu và lịch sử

Cập nhật ngày 01/12/2026. Sau khi cập nhật mã nguồn, khởi động lại API và giao diện để nạp các thay đổi. API tự tạo các bảng bổ sung trong SQLite, giữ nguyên tài khoản, ví và dữ liệu hiện có. Node cần từ 22.13 trở lên.

## Luật đang áp dụng

Nút **Luật chơi** có ở sảnh, hộp chọn chế độ và khu vực bàn online. Tài liệu có đủ 13 trò, ghi riêng chế độ online/offline, cách kết thúc và giới hạn. Nguồn chuẩn nằm tại `ui_chess/src/features/arena/rulebook.ts`; API đồng bộ bằng `npm run sync:rules` và các bước trước khi start/test. Mỗi bàn mới giữ một bản luật cùng phiên bản khi tạo; sửa tài liệu về sau không thay bản đã gắn với bàn.

Đây là bộ luật cộng đồng, chưa công bố đấu hạng theo chuẩn giải đấu. Cờ tướng chưa có đầy đủ xử lý trường chiếu/trường tróc chuyên sâu. Cờ vây chưa có bước hai bên cùng đánh dấu/xác nhận quân chết: cần bắt hết nhóm chết trước khi cùng bỏ lượt; chấm theo diện tích với komi 6,5. Các khác biệt kích thước bàn, giới hạn lượt và biến thể khác được ghi trong từng trò. Cờ tướng offline đã đồng nhất với online: hết nước hợp lệ là thua, kể cả không bị chiếu.

## Đồng hồ online

Khi tạo bàn, chọn không giới hạn, 3 phút +2 giây, 5 phút +3 giây, 10 phút, 15 phút +10 giây, hoặc 60/120 giây mỗi lượt. Mặc định bàn mới là 10 phút mỗi bên. Đồng hồ chỉ chạy khi người thứ hai vào bàn.

Máy chủ quyết định thời gian và kết quả; sửa giờ trên trình duyệt không thay kết quả. Phần cộng giây hoặc đặt lại thời gian mỗi lượt chỉ áp dụng khi đổi người chơi, không cộng cho từng bước ăn liên tiếp hoặc từng thao tác xúc xắc. Hết giờ xử lý một lần, dùng cùng cơ chế kết toán xu của bàn.

Mất kết nối vẫn chạy đồng hồ; quy tắc mất kết nối quá 60 giây vẫn áp dụng, điều kiện kết thúc nào đến trước có hiệu lực trước. Khi API khởi động lại, loại trừ thời gian máy chủ ngừng chạy dựa trên nhịp lưu khoảng một giây. Bàn cũ chưa có dữ liệu đồng hồ tiếp tục không giới hạn. Dùng một tiến trình API với tệp SQLite hiện tại.

## Tài khoản và mã khôi phục

Đăng nhập → **Bảo mật tài khoản**:

- Đổi mật khẩu cần mật khẩu hiện tại. Các phiên cũ và mã khôi phục cũ bị hủy; phiên đang thao tác được cấp lại.
- Tạo mã khôi phục cần mật khẩu hiện tại. Mã chỉ hiện một lần; lưu riêng ở nơi an toàn. Tạo mã mới hủy mã trước. Máy chủ chỉ lưu giá trị băm của mã.
- Danh sách phiên cho phép xem hoạt động và đăng xuất các phiên khác sau khi nhập mật khẩu. Kết nối online dùng phiên bị thu hồi cũng bị ngắt.

Khi quên mật khẩu: ở màn hình đăng nhập chọn khôi phục, nhập tên đăng nhập, mã đã lưu và mật khẩu mới. Mã dùng một lần; khôi phục thành công hủy mọi phiên cũ, sau đó đăng nhập lại và tạo mã mới. Chưa tích hợp email. Tài khoản chưa tạo mã, hoặc mất cả mật khẩu và mã, không thể tự khôi phục bằng tính năng này. Bảo mật tài khoản không đổi số dư, vai trò hoặc kết quả ván.

## Sao lưu SQLite

Mặc định tự sao lưu mỗi 24 giờ và giữ 7 bản trong thư mục `backups` cạnh tệp SQLite. Nếu chưa có bản nào, lần đầu dự kiến sau khoảng 60 giây. Có thể tạo ngay và kiểm tra lại trong **Admin → Tổng quan → Sao lưu SQLite**. Không cung cấp đường dẫn tải công khai.

Bản sao dùng SQLite backup để nhất quán cả khi đang có dữ liệu WAL; kiểm tra tính toàn vẹn và liên kết trước khi giữ bản. Ảnh banner/sự kiện hiện lưu trong SQLite nên cũng nằm trong bản sao. Chỉ xóa bản do tính năng này tạo khi vượt số lượng giữ lại. Cấu hình trong `api/.env.example`:

- `ARENA_BACKUP_ENABLED=1` (đặt 0 để tắt).
- `ARENA_BACKUP_INTERVAL_HOURS=24` (tối thiểu 0,25 giờ).
- `ARENA_BACKUP_KEEP=7` (từ 2 đến 100 bản).
- `ARENA_BACKUP_DIR` tùy chọn, mặc định cạnh DB; không đặt trong thư mục được web phục vụ công khai.

Tạo thủ công, từ thư mục `api`:

```powershell
npm run db:backup
```

Thử khôi phục vào tệp **mới**, không ghi đè dữ liệu đang dùng:

```powershell
npm run db:restore -- "data/backups/TEN_BAN_SAO.sqlite" "data/restored.sqlite"
```

Thay tên bản sao bằng tên thật. Dừng máy chủ trước khi chuyển DB, giữ lại tệp cũ, kiểm tra tệp khôi phục, rồi đặt `ARENA_DB_PATH=data/restored.sqlite` và khởi động lại bằng lệnh có nạp `.env` (ví dụ `npm run start:public`, hoặc lệnh triển khai hiện tại của bạn). Tệp đích đã tồn tại sẽ bị từ chối. Các đường dẫn cấu hình tương đối tính từ thư mục chạy API.

Sao lưu riêng khóa `PAYMENT_CONFIG_KEY`, hoặc `api/data/payment-config.key` nếu dùng khóa tệp, cùng cấu hình triển khai. Bản SQLite không thay thế việc giữ khóa này. Bản sao chứa dữ liệu tài khoản và ví; hạn chế người truy cập và nên giữ thêm một bản ở máy/lưu trữ khác.

## Hồ sơ, lịch sử và xem lại

Đăng nhập → **Hồ sơ & lịch sử đấu**. Có thể sửa tên hiển thị/giới thiệu, xem thống kê theo game và lọc lịch sử theo game/kết quả. Thống kê này chỉ tính ván online đã kết thúc; ván bot trên thiết bị không được tính. Xu trong lịch sử phân biệt ví demo, kiểm thử và nạp tiền.

Các bàn từ khi cập nhật sẽ ghi trạng thái sau mỗi thay đổi, có thanh trượt và nút đầu/trước/tiếp/cuối để xem lại cả 13 trò. Chỉ người tham gia được đọc bản ghi của ván đã kết thúc. Trình xem chỉ đọc, không gửi nước đi hoặc thay đổi xu; bộ bài tương lai và thông tin quân úp chưa mở không được gửi lộ trong dữ liệu công khai.

Ván cũ chưa ghi nước đi vẫn có trong lịch sử nhưng không thể dựng lại diễn biến đã mất. Ván đang chơi khi cập nhật có thể chỉ có phần bản ghi về sau, giao diện ghi rõ giới hạn này.

## Kiểm tra trước khi triển khai

Từ `api`, chạy `npm test`. Từ `ui_chess`, chạy `npm run build`. Build vẫn kiểm tra TypeScript nghiêm ngặt; ba bản sao mã nguồn không được sử dụng đã chuyển sang `ui_chess/archive/legacy-copies`, không xóa bỏ. Báo cáo kiểm thử của đợt này nằm tại `qa/completion/REPORT.md` ở gốc dự án.
