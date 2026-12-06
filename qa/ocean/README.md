# Ocean Chomp — Cá lớn nuốt cá bé

Game thứ 15 trong thư viện, chơi đơn miễn phí, không cần đăng nhập. Điều khiển chuột/WASD/mũi tên hoặc cần cảm ứng; Space hoặc nút tăng tốc. Esc hoặc nút tạm dừng để nghỉ, mở bản đồ cũng tạm dừng. Mất focus/tắt màn hình tự tạm dừng.

Bản đồ là **10 vành cung đồng tâm hình bán nguyệt**. Vùng 1 ở tâm, vùng 10 ở ngoài cùng. Mỗi vành rộng 520 đơn vị, cá nhỏ đi theo đàn, cá săn mồi mạnh hơn bơi ở mép ngoài. Có thể bơi qua các đường phân vùng; số sức mạnh giúp nhận biết nguy hiểm, không phải tường khóa cấp.

| Vùng | Khu vực | Sức mạnh cá nhỏ |
| --- | --- | ---: |
| 1 | Vịnh san hô | 1 |
| 2 | Đồng cỏ biển | 40 |
| 3 | Rạn ngọc tím | 300 |
| 4 | Vườn hải quỳ | 1.800 |
| 5 | Hẻm cá mập | 8.000 |
| 6 | Biển hoàng hôn | 40.000 |
| 7 | Vực băng lam | 180.000 |
| 8 | Lãnh địa quái ngư | 800.000 |
| 9 | Rãnh bóng đêm | 3.500.000 |
| 10 | Vương quốc Leviathan | 15.000.000 |

Cá hề bắt đầu sức mạnh 10. Ăn cá có sức mạnh bằng hoặc thấp hơn để tăng sức mạnh; số xanh biểu thị mục tiêu ăn được. Cá mạnh hơn làm kết thúc lượt nếu không có khiên. Đạt ngưỡng mới sẽ tiến hóa và có khiên ngắn. Tăng tốc dùng năng lượng có hồi phục, không trừ sức mạnh. Có vật phẩm khiên 6 giây, hút cá và tốc độ 8 giây. Hút cá chỉ ăn mục tiêu đủ sức, không vô hiệu nguy hiểm của cá lớn. Cá thường hồi lại sau 7 giây, vật phẩm sau 30 giây.

Boss Leviathan ở vành 10 có sức mạnh 30.000.000; ăn boss để thắng. Có thể chơi lại sau thua/thắng. Kỷ lục lưu tại trình duyệt trên thiết bị; không ghi vào ví xu, doanh thu hay lịch sử ván cờ. Game có trong danh sách bảo trì admin. API chỉ cung cấp catalog/bảo trì; mô phỏng game chạy trên thiết bị, chưa có multiplayer hay bảng xếp hạng máy chủ.

Giao diện mới ngày 2026-12-06 dùng atlas trong suốt 12 cá phong cách 3D, nền san hô và ảnh thẻ game được tạo riêng, đóng gói WebP cục bộ. Canvas 2D vẫn hiển thị game; không thay engine hoặc luật. Menu, HUD, bộ sưu tập, bản đồ, cài đặt và màn kết quả hỗ trợ PC/điện thoại. Nguồn tham khảo, prompt và phạm vi tại [REDESIGN.md](REDESIGN.md); credit tại `ui_chess/public/ocean-eater/art-v2/CREDITS.md`. Build lại giao diện để nhận bản thiết kế mới; nhiệm vụ thiết kế không thay API.

Kiểm thử engine: từ gốc dự án chạy `node --experimental-strip-types --test ui_chess/src/games/OceanEater/engine.test.mjs`. Các bài kiểm tra mô phỏng đủ 10 vùng, ăn/thua, tiến hóa/khiên, tăng tốc/biên bản đồ, hồi cá/vật phẩm, boss. Trình duyệt kiểm tra đường vào từ sảnh, bản đồ 10 vùng, ăn cá thật qua bàn phím, tạm dừng, bố cục điện thoại và lưu kỷ lục. Không tuyên bố đã chơi thủ công hết cả 10 vùng.

Kiểm tra bộ hình mới bằng cách thêm `qa/ocean/art.test.mjs` vào lệnh trên. Harness hiện tại là `qa/ocean/redesign-browser.js`, chạy qua Playwright MCP với backend/SQLite QA riêng; `browser.js` giữ kiểm tra baseline lịch sử. Kết quả, ảnh và giới hạn nghiệm thu nằm trong `redesign-*-report.json` và REDESIGN.md. Mobile hiện được kiểm tra bằng Chrome giả lập, chưa nghiệm thu điện thoại thật hoặc FPS.
