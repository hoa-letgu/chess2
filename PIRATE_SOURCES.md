# Nguồn đảo hải tặc và phần tích hợp BLOCK HAVEN

Ngày kiểm tra: 2026-12-03. Người dùng yêu cầu tìm trên mạng, clone và tích hợp nguồn thay thế; không còn phụ thuộc việc tìm được source cũ để bắt đầu phần đảo.

## Nguồn đã chọn

- Repository: https://github.com/multiplayeragent/pirate-seas
- Commit ghim: `ccd1b045862887a216aa625e0a7ae50fe9492fe5`.
- Giấy phép đã đọc trong clone: **MIT, Copyright (c) 2026 Multiplayer Agent**. Giữ nguyên tại `api/blockhaven/pirates/LICENSE` và `webcraft/maps/pirates/LICENSE`.
- Clone đầy đủ tại `third_party/pirate-seas`. Chỉ đọc README/LICENSE và các đoạn makeIslands/mulberry32/wobble/hull/ship liên quan; không chạy index gốc, cài SDK, đăng ký dịch vụ hoặc nạp Three.js mới.

Đây là game tàu hải tặc Three.js; không phải một bản BLOCK HAVEN/One Piece có sẵn để thay nguyên engine. Bản gốc dùng dịch vụ multiplayer bên ngoài và host-browser authority. BLOCK HAVEN giữ Socket.IO/SQLite và quyền server hiện tại; không ghép hai hệ network.

## Các nguồn đã xem nhưng không tích hợp

| Nguồn | Lý do |
| --- | --- |
| https://github.com/Nani-No-Anime/Mine-Mine-No-Mi-Unleashed | README nói bản decompile/deobfuscate mod Minecraft Java; không dùng làm nguồn có xuất xứ đủ rõ và không tương thích trực tiếp với WebCraft JS |
| https://github.com/faralaks/pirate-island | Unity, không phải plugin/native map WebCraft; không chuyển cả engine |
| https://github.com/nprootsystem-101/one-piece-3d-globe | Công cụ globe hiển thị đảo, không phải game voxel có thế giới chơi được; không lấy dữ liệu/media nhân vật chưa kiểm tra riêng |

Không khẳng định đã tìm hết Internet hoặc không tồn tại nguồn nào khác. Không coi nhãn public/GitHub là đủ quyền tái sử dụng; nguồn được đưa vào game ở nhiệm vụ này là phần MIT đã kiểm tra của Pirate Seas.

## Phần thực sự đã chuyển

1. `islands.js`: PRNG, đặt đảo có khoảng cách, outline sin từ source; bỏ CONFIG global, thêm tham số. Fixture giữ hai hàm nguồn nguyên vẹn để unit test đối chiếu 4 seed.
2. `template.js`: voxel hóa outline/hill và hullShape, thành map 128×128, 64 cột 16×384×16. Có 6 đảo gồm đảo spawn riêng, cây kiểu dừa/lều/rương, bến nối và một tàu buồm lớn tĩnh. Từ source seed7319/world50, thêm/lọc vùng tránh chồng đảo spawn/tàu. Gỗ/lá dùng đúng block có sẵn; không tạo ID mới.
3. `archipelago.bhmap`: 107.883 bytes, geometry-only v1, native seed12345, ghi công MIT. Generate/validate bằng converter hiện có; không kèm tài khoản/player/inventory/loot/token. `blueprint.json` là sơ đồ mẫu công khai.
4. Nút **Quần đảo hải tặc** ở title; đăng nhập, chọn Sáng tạo hoặc Sinh tồn rồi tạo thế giới mới. Dùng upload/create-world của Map Importer hiện hữu, server kiểm tra schema/checksum/registry và tạo ID mới; không ghi đè save khác. Reuse bản library khi source bytes giống nhau, không nhân đôi blob chuẩn hóa mỗi lần tạo.
5. Mở lại bằng **Chơi đơn → Thế giới trên máy chủ**. Có nút tải file .bhmap để dùng preview/placement/convert/share hiện có. Không tự upload công khai lên Community.

Không sao chép poster/video, nhân vật, texture/Mojang, SDK hoặc engine nguồn sang runtime. Map lưu block names/ID hiện hữu; texture WebCraft vẫn theo credits/giấy phép hiện hữu. MIT của nguồn không cấp lại giấy phép tài nguyên game khác.

## Giới hạn rõ ràng

**Vật liệu xây dựng:** world hải tặc Creative mới có bộ vật liệu trên hotbar. World Creative đã tạo trước đó: Esc/Menu → Lấy bộ vật liệu xây dựng hoặc Chọn vật liệu xây dựng. Palette gốc mở bằng E/Túi đồ; chọn item rồi chọn ô hotbar, đóng túi và dùng chuột phải/Đặt. Bộ đồ chỉ thêm item còn thiếu vào chỗ trống, không ghi đè inventory. Survival vẫn tự thu thập/chế tạo; không tự đổi mode của world cũ.

- Bản đầu là **chơi đơn lưu trên server**, không phải phòng online cho quần đảo. Phòng co-op Creative hiện hữu vẫn giữ profile đã công bố.
- Tàu lớn là công trình có thể đi lên/đào/xây, chưa lái được. Thuyền nhỏ của WebCraft vẫn hoạt động theo game gốc. Chưa chuyển cannon/bot naval combat/ship upgrades.
- Rương trống, không có loot/quest tự động; gold block trang trí có thể đào theo luật mode. Chưa có NPC/boss, 71 trái, Haki hoặc gameplay One Piece. Phần chuyển source cũ vẫn chờ `block-haven-old`.
- Phần mẫu nằm trong x/z -64..63; ra ngoài là terrain WebCraft, không phải biển vô hạn. Biome tint native import có thể khác màu nguồn; công trình đã voxel hóa, không giống nguyên mô hình smooth Three.js từng pixel.
- Không đổi thuật toán terrain, mesher, physics, IDs, chunk format, save, auth, ví/xu hoặc thư viện map cũ. Không mở thêm định dạng import.

## Kiểm thử và tái tạo

- `node api/blockhaven/pirates/build.mjs` tạo lại `.bhmap`/blueprint từ module/fixture đã chọn; không cần chạy repo upstream. `node --test api/blockhaven/pirates.test.js`: source PRNG/đảo khớp 4 seed, license, schema/checksum, 64 chunk, tất cả ID, spawn khô/air, tàu/biển, privacy và parser worker.
- Hồi quy **59/59 đạt** trong `qa/webcraft/pirates-regression.log` (57 trước +2 pirate tests). Parent strict TypeScript/Vite build đạt, còn cảnh báo bundle lớn như trước.
- Playwright MCP context riêng, SQLite/filestore Temp: chưa login bị chặn tạo, đăng ký, tạo map qua UI, ship/water/attribution/mode đúng, chọn vật phẩm Creative, đặt block rồi lưu/về title/mở lại giữ công trình và mode; pageErrors=[]. `pirates-browser.js`, `pirates-browser-report.json`, `pirates-world.png`.
- Mobile menu 390×844 được kiểm tra layout riêng; không dùng phép đo này để hứa FPS. Đây không phải benchmark map mới trên điện thoại thật.

File `webcraft/maps/pirates/SOURCE.md` cùng map ghi nguồn/giấy phép và các thay đổi cho người tải map. Để clone lại bản đã chọn, clone repository rồi checkout commit ghim; không tự cập nhật upstream.
