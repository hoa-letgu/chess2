# Tic Tac Toe 3 — Neon Classic

Game thứ 16 trong sảnh. Bàn Classic 3×3 với X hồng, O xanh, nền tím neon theo hình tham khảo; ảnh thẻ game dựng SVG riêng. Có ba giao diện Neon/Hoàng hôn/Bạc hà, âm thanh có thể tắt và hỗ trợ giảm chuyển động theo cài đặt thiết bị.

## Chức năng và luật

- Bot có ba mức Dễ/Vừa/Khó. Mức Khó mặc định, tìm nước tối ưu bằng minimax. Dễ chọn nước ngẫu nhiên; Vừa biết thắng ngay hoặc chặn hàng nguy hiểm.
- Hai người trên cùng thiết bị, không cần đăng nhập. Bản này không có multiplayer qua mạng, không dùng xu hay ghi lịch sử vào hệ thống bàn cờ.
- X luôn đi trước. Có thể đổi sang cầm O để bot cầm X mở bàn.
- Ba quân cùng ký tự thẳng hàng ngang/dọc/chéo là thắng; kín bàn chưa ai thắng là hòa. Chỉ ba ô thắng và đường nối được làm nổi bật.
- Gợi ý chỉ đánh dấu nước tối ưu, không tự đặt quân. Đi lại khi đấu bot trả về trước nước gần nhất của người chơi, kể cả hủy nước bot đang chờ; khi chơi hai người sẽ lùi một nước.
- Đi lại sau thắng/hòa sẽ trừ kết quả đó khỏi bảng điểm, tránh cộng hai lần khi đánh lại. Ván mới giữ điểm của loạt hiện tại. Thay đối thủ/độ khó/bên chơi bắt đầu loạt mới; đổi màu giữ nguyên ván.
- Điểm chỉ giữ trong phiên chơi hiện tại. Nút bảo trì dùng chung trong admin sẽ ẩn thẻ và ngăn vào mới từ sảnh.

Các chế độ Infinity/5×5/6×6 trong ảnh tham khảo không được đưa thành nút chưa hoạt động; phiên bản này tập trung vào yêu cầu 3×3.

## Kiểm thử

- **7/7 engine tests đạt**, gồm tất cả 8 hàng thắng, hòa, đi sai/trùng/cũ, hoàn điểm sau đi lại, hủy nước bot cũ và đổi cấu hình. Kiểm tra vét cạn mọi phản hồi đối phương xác nhận bot Khó không thua khi cầm X hoặc O.
- **16/16 kiểm tra trình duyệt đạt**, từ thẻ game trong sảnh: bot trả nước, gợi ý, đi lại, bot mở bàn khi người chơi cầm O, thắng đúng 3 ô, cộng/trừ điểm, hòa, ván mới, đổi giao diện, toàn bàn trên điện thoại, thao tác ô và quay về sảnh. Không ghi nhận lỗi chạy ứng dụng trong lượt thử.
- **8/8 kiểm thử API liên quan đạt**: bảo trì và public hosting/catalog 16 game. Không chạy lại toàn bộ API trong đợt này; các thay đổi backend chỉ bổ sung catalog/chế độ chơi đơn.
- `npm run build`: đạt, vẫn kiểm tra TypeScript nghiêm ngặt. Xem `../tictactoe-build.log`. Cảnh báo gói chính trên 500 kB vẫn còn từ dự án.
- ESLint engine/component mới và `git diff --check`: đạt.

Chạy engine từ gốc: `node --experimental-strip-types --test ui_chess/src/games/TicTacToe/engine.test.mjs`.

Edge/Playwright dùng giao diện thử 127.0.0.1:5186 và API trong bộ nhớ 127.0.0.1:3004, không tác động dữ liệu thật. Ảnh minh chứng `desktop.png`, `mobile.png`, `win.png`; kết quả `engine.log`, `api.log`, `browser.json`, `lint.log` trong thư mục này.

Khởi động lại API và giao diện để catalog nhận game mới. Với bản public, build lại giao diện trước.
