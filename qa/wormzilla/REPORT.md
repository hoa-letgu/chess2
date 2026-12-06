# WORMZILLA.IO — 01/12/2026

Đã thêm game thứ 14 vào sảnh. Đây là game sinh tồn nhiều người thời gian thực, dùng chung tài khoản và bảo trì; tách khỏi hệ thống bàn cờ theo lượt và ví xu.

## Chức năng

- Phòng mặc định NEON hoặc cùng mã tùy chọn; tối đa 16 người/phòng.
- Máy chủ điều khiển di chuyển, ăn năng lượng, tăng tốc mất điểm, va chạm và hạ gục. Spawn có bảo vệ va chạm người chơi 1,75 giây; không bảo vệ rìa.
- Chọn 5 màu, bảng xếp hạng tại phòng, bản đồ nhỏ, chơi lại, rời phòng.
- Chuột/WASD/phím mũi tên + Space; cần cảm ứng + nút tăng tốc trên điện thoại.
- Camera bám theo, nội suy trạng thái, sâu neon và menu minh họa riêng; không dùng bot giả làm người online.
- SQLite lưu năng lượng cao nhất từng đạt, hạ gục và số lượt; không thay đổi xu, lịch sử cờ hay tỷ lệ thắng.
- Dùng cùng /arena-socket, cookie đăng nhập, thu hồi phiên; admin có thể bảo trì game.

## Kết quả kiểm tra

- API: **116/116 đạt** (`api-all.log`), gồm 6 kiểm thử WORMZILLA mới. Kiểm tra input giả, điểm/tọa độ không đáng tin, năng lượng/tăng tốc/kỷ lục, rìa, va thân/trực diện, bảo vệ xuất hiện, giới hạn người chơi, xác thực socket, hai người nhận cùng snapshot, phòng tách biệt, phiên trùng, lưu lượt một lần và bảo trì.
- Build TypeScript + Vite: đạt (`build.log`), giữ nguyên kiểm tra nghiêm ngặt. Gói game được tải riêng. Cảnh báo gói chính trên 500 kB đã tồn tại ở dự án.
- ESLint tệp game mới: đạt (`lint.log` trống).
- Playwright/Edge: **11/11 kiểm tra đạt** (`browser.json`, `browser.log`). Mở từ sảnh, đăng nhập, menu điện thoại, hai tài khoản thấy nhau, chuyển động trực tiếp, nút cảm ứng, không tràn ngang, chết do máy chủ, chơi lại, rời phòng/quay về thư viện và không có lỗi chạy ứng dụng.
- Đã xem ảnh menu máy tính và đấu trường điện thoại. Ảnh `menu-*`, `arena-*`, `result-desktop.png` nằm cùng thư mục.

Môi trường trình duyệt dùng API tạm 127.0.0.1:3003 và UI 127.0.0.1:5188, hai tài khoản thử và SQLite tạm; không tác động tài khoản/số dư thật. Game miễn phí, không tích hợp thanh toán vào lượt chơi. Kiểm tra online thực hiện bằng hai ngữ cảnh trình duyệt tách biệt, không dùng hai tab chung cookie.

## Giới hạn vận hành

Một tiến trình API giữ phòng trong bộ nhớ, tối đa 32 phòng. Khởi động lại hoặc mất kết nối làm kết thúc lượt; không có khôi phục thân sâu, xem lại ván hay đấu hạng. Chưa kiểm tra tải lớn, 16 người thật đồng thời hoặc nhiều API phân tán. Kỷ lục SQLite vẫn được giữ và có trong sao lưu của hệ thống.

Khởi động lại API và giao diện để catalog nhận game mới. Bản public cần build lại UI. Hướng dẫn đầy đủ: `api/arena/WORMZILLA.md` từ gốc dự án.
