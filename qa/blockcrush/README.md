# Block Crush — The Wooden Collection

## Màu và chất liệu v2 theo ảnh mới

Gỗ ép nâu vàng, lòng khuôn nâu hổ phách tối và mặt mảnh có vân gỗ thực tế thay phần vân SVG vẽ nét cũ. Bài mặc định dùng thứ tự vàng/cam/xanh rêu/tím/xanh dương/đỏ cam từ trên, trái, phải, dưới trái, dưới phải tới đáy. Palette/texture/tint dùng chung giữa mảnh rời, ghost khi kéo và mảnh đã ghép; ID màu và dữ liệu lưu không đổi.

Tám WebP local (~274 KiB tổng) tại `ui_chess/public/blockcrush/materials-v2/`. [Nguồn và prompt tạo texture](../../ui_chess/public/blockcrush/materials-v2/CREDITS.md). `prepare-materials.mjs` chỉ tách/nén atlas tạo riêng bằng Sharp có sẵn. Không tải tài nguyên game thương mại, không thêm dependency hoặc sửa luật.

Nghiệm thu mới nhất: `materials-browser.js`, `materials-browser-report.json`, `materials-build.log`; ảnh `materials-mobile.png`, `materials-desktop.png`, `materials-inlaid.png`. Kiểm tra tên màu theo vị trí, texture 200, chuột/touch, undo/reload giữ màu, không ghost sau thả và không tràn ngang ở bốn viewport. Mobile vẫn giả lập. Các báo cáo bên dưới giữ làm lịch sử.

## Cập nhật giao diện theo ảnh mẫu

Nút **CHƠI NGAY** hiện mở **Ghép khuôn**: nền gỗ sáng, một khuôn liền lõm, sáu mảnh có vân/cạnh dày nằm quanh khuôn để kéo vào. Bài chữ thập mới được thêm cuối danh sách dữ liệu để giữ nguyên sáu level ID đã lưu; thứ tự hiển thị bắt đầu 1/7 ở bài mới rồi đi qua sáu bài cũ. **XẾP KHỐI 8×8** là lựa chọn riêng, luật/kỷ lục giữ nguyên. Không hiển thị số IQ vì game không đo IQ.

Renderer mới: MosaicStage.tsx, WoodPiece.tsx, wood-shapes.ts, woodwork.css; nền SVG tự thiết kế ở public/blockcrush/woodwork.svg. Hitgrid trong suốt giữ thao tác và truy cập bàn phím, không phải các ô được vẽ lên khuôn. Ván lưu cũ đọc bằng adapter cũ.

**Nghiệm thu hiện tại:** woodwork-browser.js / woodwork-report.json kiểm tra kéo chuột, undo, giải bài chữ thập, chuyển bài, kéo cảm ứng thật qua CDP và khôi phục sau reload, bố cục dọc/ngang/tablet và Xếp khối 64 ô. Ảnh woodwork-desktop.png/woodwork-mobile.png. engine.test.mjs hiện kiểm tra bảy bài và diện tích đường biên. Các phần mô tả sáu khuôn và browser.js bên dưới là baseline lần tạo ban đầu, được giữ để đối chiếu lịch sử.

Tích hợp vào sảnh Board Arena, nhóm Giải trí, ID `blockcrush`, game thứ 18. Chơi đơn miễn phí, không cần đăng nhập, không dùng ví hoặc bàn cược. Admin có thể bật/tắt bảo trì như các game khác; không ép dừng ván đang mở.

## Tham khảo và phạm vi

- [Block Crush: Wood Puzzle — App Store](https://apps.apple.com/us/app/block-crush-wood-puzzle/id6762050879): biến thể bàn 8×8, đặt mảnh và xóa hàng/cột.
- [Block Crush: Wood Block Puzzle — Google Play](https://play.google.com/store/apps/details?id=com.devflovv.blockcrush): ví dụ một biến thể khác dùng 10×10. Không mặc định mọi sản phẩm cùng tên dùng cùng luật.
- Hai ảnh người dùng: logo/nút vàng, nền gỗ tối, khối màu có chiều sâu và bài ghép khuôn. Không sao chép giao diện TikTok, quảng cáo hay tuyên bố điểm IQ. Không nhập SDK hoặc mã nguồn game thương mại.

Toàn bộ mã luật, sáu khuôn, CSS và cover SVG được làm riêng cho dự án. Không có ảnh thương mại tải về, hotlink, font hoặc dependency mới.

## Luật áp dụng

**Xếp khối:** bàn 8×8, khay ba mảnh; dùng hết khay mới phát bộ khác. Không xoay. Kéo thả hoặc chọn mảnh rồi chạm ô neo góc trên trái. Không trọng lực. Lấp kín hàng/cột thì xóa đồng thời; ô giao nhau chỉ bị xóa một lần. Không còn mảnh nào vừa bàn thì kết thúc. Không bảo đảm mỗi khay ngẫu nhiên luôn giải được.

Điểm bằng số ô vừa đặt + 20 cho mỗi hàng/cột × chuỗi các lượt xóa liên tiếp; từ hàng/cột thứ hai trong cùng lượt thêm 10 mỗi hàng/cột. Lượt không xóa đặt lại combo về 0. Kỷ lục là điểm tối đa từng đạt trong chế độ Xếp khối, không lấy điểm Ghép khuôn.

**Ghép khuôn:** sáu khuôn 6×6 được tạo từ các mảnh không chồng lấn, có lời giải kiểm chứng. Chỉ đặt trong vùng khuôn; không xóa hàng. Được xoay 90°. Lấp đủ khuôn để thắng và sang khuôn kế. Nếu không có hướng xoay nào của các mảnh còn lại đặt được thì kết thúc. Gợi ý chỉ tìm vị trí cho hướng hiện tại, không bảo đảm giải tối ưu cả khuôn. Không có cơ chế tính IQ.

**Tiện ích:** hoàn tác một nước, gợi ý, preview hợp lệ/sai, sáng khi xóa hàng, âm thanh tùy chọn, tạm dừng, hướng dẫn và native dialog. Phím 1–6 chọn, mũi tên chọn ô, Enter đặt, R xoay trong Ghép khuôn, Esc tạm dừng/đóng hướng dẫn. Mobile kéo mảnh ở phía trên ngón tay 70px, hoặc chạm hai lần để đặt. Pointer cancel/lost capture hủy kéo; blur/ẩn trang tạm dừng.

Lưu tự động một ván gần nhất ở `blockcrush.save.v1`, kỷ lục `blockcrush.best.v1`. Có kiểm tra kiểu, kích thước, shape và phạm vi tọa độ khi đọc. Bắt đầu ván mới hoặc chế độ khác thay ván đang lưu; hoàn tác chỉ giữ trong phiên hiện tại. Chưa đồng bộ theo tài khoản hay máy chủ. Khi trình duyệt cấm lưu, có thông báo và vẫn chơi được.

## Kiểm thử

- `node --experimental-strip-types --test ui_chess/src/games/BlockCrush/engine.test.mjs`: bảy bài kiểm tra đặt/biên/chồng lấn, xóa giao nhau, combo, phát khay, tất cả khuôn, xoay cứu nước và dữ liệu lưu sai.
- `node --test api/arena/game-maintenance.test.js api/arena/public-hosting.test.js`: SQLite tạm, ACL bảo trì, catalog 18 game, từ chối bàn cược cho Block Crush, hosting và origin.
- `npm run build` tại ui_chess: strict TypeScript và Vite. Cảnh báo bundle lớn chung của ứng dụng có trước vẫn được giữ.
- `browser.js` qua Playwright MCP, QA server/database riêng: vào từ sảnh, hướng dẫn/Escape, tap/drag/undo PC, tải lại/chơi tiếp/pause, xoay và giải khuôn đầu/sang khuôn hai; tap và kéo cảm ứng bằng CDP, viewport 390×844, 320×740, 768×1024, 844×390; cover 200, không pageerror. Ảnh nằm cùng thư mục.
- `edge-browser.js`: fixture riêng ở context QA để kiểm tra bàn phím xóa hàng, giữ kỷ lục 777, hết chỗ đặt/chơi lại; quay sảnh mở Ocean Chomp. Không dùng save thật. Báo cáo browser-report.json và edge-report.json; 20/20 test engine + hồi quy Ocean/TicTacToe, 8/8 API/hosting đạt.

Mobile là Chrome giả lập trên PC, chưa nghiệm thu Android/iOS thực tế. Tất cả sáu khuôn được kiểm tra bằng engine; UI đã giải khuôn đầu. Không đo FPS hoặc kiểm thử toàn bộ game cũ từ smoke test này.

## Sắp xếp thư mục

Xem [cấu trúc dự án](../../docs/PROJECT_STRUCTURE.md). Đã tách metadata/nhóm game khỏi App.tsx vào `features/library/catalog.ts`; chuyển GameLobby, GameCard và lobby.css từ components/root src về cùng features/library và cập nhật import. Chuyển 21 ảnh PNG ở root vào `qa/screenshots/legacy/`; `migration.json` ghi vị trí trước/sau. Giữ nguyên các đường dẫn ứng dụng và dữ liệu cũ. integrate.mjs là script lịch sử trước lần chuyển module, không chạy lại.
