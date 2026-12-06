# Cấu trúc dự án Board Arena

## Thư mục chính

| Đường dẫn | Nội dung |
| --- | --- |
| `ui_chess/src/games/<Game>/` | Luật, giao diện, hiệu ứng và test riêng của từng game |
| `ui_chess/src/features/library/` | GameLobby.tsx, GameCard.tsx, lobby.css và catalog.ts: giao diện, thẻ, style và phân loại sảnh cùng một module |
| `ui_chess/src/features/arena/` | Đăng nhập, ví, phòng online, quản trị và dịch vụ dùng chung |
| `ui_chess/src/components/` | Thành phần giao diện dùng lại và UI primitives |
| `ui_chess/public/<game>/` | Tài nguyên tĩnh riêng từng game; đường dẫn public là hợp đồng triển khai |
| `api/arena/` | API Arena, tài khoản, SQLite, quản trị và game online |
| `api/blockhaven/` | Storage, importer, community và multiplayer của BLOCK HAVEN |
| `webcraft/` | Mã nguồn BLOCK HAVEN kế thừa WebCraft và giấy phép upstream |
| `mobile/` | Capacitor và đóng gói Mobile của BLOCK HAVEN |
| `third_party/` | Nguồn bên thứ ba kèm license, không trộn vào engine chính |
| `qa/<game hoặc feature>/` | Harness trình duyệt, fixture, báo cáo, ảnh và log của từng nhiệm vụ |
| `qa/screenshots/legacy/` | 21 ảnh kiểm thử cũ từng nằm ở thư mục gốc; migration.json đối chiếu vị trí |
| `docs/` | Hướng dẫn chung về tổ chức dự án |

## Module Block Crush

```text
ui_chess/src/games/BlockCrush/
  engine.ts              # Luật thuần, hai chế độ và bảy khuôn có lời giải
  storage.ts             # Kiểm tra dữ liệu, lưu/khôi phục trên trình duyệt
  BlockCrushGame.tsx      # Điều phối giao diện và input chuột/touch/phím
  BlockPiece.tsx          # Hiển thị mảnh ghép từ tọa độ
  BlockModal.tsx          # Native dialog: focus, bàn phím và Escape
  block-crush.css         # Style có namespace bc-, responsive
  engine.test.mjs         # Kiểm tra luật và schema lưu
ui_chess/public/blockcrush/
  cover.svg              # Ảnh thẻ game tự thiết kế
qa/blockcrush/
  README.md              # Luật, tham khảo, kiểm thử và giới hạn
  browser.js             # Playwright qua UI bằng dữ liệu QA riêng
```

## Quy ước khi bổ sung game

1. Tạo một module game độc lập trong `src/games/`; không đưa luật vào App.tsx hoặc component sảnh.
2. Đăng ký thẻ/nhóm tại `features/library/catalog.ts`, ID tại `features/arena/game-types.ts` và danh mục bảo trì tại `api/arena/game-maintenance.js`. Game chơi đơn không thêm vào registry bàn cược.
3. App.tsx chỉ lazy-load, điều hướng và ghép màn hình. Giữ dữ liệu cá nhân, ví và auth trong dịch vụ Arena hiện có.
4. Media riêng nằm dưới public/game; lưu nguồn và giấy phép nếu dùng media bên ngoài. Không đổi đường dẫn tài nguyên cũ khi chưa cập nhật consumer.
5. Ảnh, fixture, script và báo cáo kiểm thử mới nằm trong `qa/<feature>/`, không đặt ở root. Công cụ thử không chạy trên database hoặc storage người dùng thật.
6. Giữ tài liệu vận hành cạnh module sở hữu chúng. Những hợp đồng công khai được tham chiếu rộng (`AGENTS.md`, `CURRENT_STATUS.md`, `ROADMAP.md`, `MAP_FORMAT_SPEC.md`, `MOBILE.md`...) tiếp tục ở root.

Lần sắp xếp 2026-12-06 chuyển ảnh root, tách danh mục sảnh và gom UI/style/thẻ sảnh vào features/library. App.tsx nhập entry của module mới, GameLobby nhập GameCard và CSS nội bộ. Không đổi tên các game hiện có, package, URL API, khóa lưu, database, thư mục world, upstream hoặc dữ liệu triển khai. Không di chuyển node_modules/dist bằng tay. Đây là cải thiện cấu trúc có giới hạn, chưa phải tái tổ chức toàn bộ API/engine.
