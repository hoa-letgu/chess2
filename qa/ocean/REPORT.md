# Kiểm thử Cá lớn nuốt cá bé — 01/12/2026

Đã thêm Ocean Chomp vào sảnh, tổng cộng 15 game. Bản đồ mô phỏng 10 vành cung đồng tâm, cá nhỏ/cá săn mồi theo cấp sức mạnh, tiến hóa, boss cuối, khiên/hút cá/tốc độ, âm thanh ăn cá, tạm dừng và kỷ lục trên thiết bị. Chế độ chơi đơn miễn phí.

- **6/6 kiểm thử engine đạt**: đủ 10 vùng và sức mạnh tăng dần; ăn cá/thua; tiến hóa và hết khiên; tăng tốc/hồi năng lượng/giới hạn biển; hút cá/hồi cá/vật phẩm; thắng Leviathan. Xem `../ocean-tests.log`.
- **116/116 kiểm thử API đạt**: catalog 15 game, bảo trì và các chức năng hiện có. Xem `api.log`.
- **9/9 kiểm tra trình duyệt đạt**: vào game từ sảnh; 10 dòng vùng và 10 cung trên bản đồ; Esc đóng bản đồ; menu điện thoại; dùng phím ăn cá thật làm tăng sức mạnh; nút cảm ứng/tăng tốc; tạm dừng/tiếp tục; lưu kỷ lục khi rời game; không có lỗi chạy ứng dụng. Xem `browser.json` và `browser.log`.
- Build TypeScript + Vite đạt (`build-final.log`). ESLint các tệp game mới đạt (`../ocean-lint.log` trống). `git diff --check` đạt. Cảnh báo gói JavaScript chính trên 500 kB vẫn còn từ dự án hiện có.

Ảnh menu, bản đồ và bàn chơi trên máy tính/điện thoại nằm tại `menu-*`, `map-desktop.png`, `arena-*`. Đã xem ảnh bản đồ 10 vành cung và cảnh ăn cá/tiến hóa trên điện thoại.

Trình duyệt dùng Edge/Playwright, giao diện 127.0.0.1:5189, API/SQLite thử tạm tại 127.0.0.1:5192. Không thay đổi tài khoản hoặc ví thật. Các nhánh thắng/thua và vùng cao được kiểm tra bằng engine, chưa chơi thủ công hết cả 10 vùng. Đây là game chơi đơn; không có đồng bộ nhiều người hoặc lưu điểm máy chủ.

Hướng dẫn và các ngưỡng sức mạnh: `README.md` trong thư mục này. Khởi động lại API và giao diện để catalog nhận game mới; bản public cần build UI mới.
