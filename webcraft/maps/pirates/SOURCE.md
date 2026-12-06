# Quần đảo hải tặc — Pirate Seas

Nguồn: https://github.com/multiplayeragent/pirate-seas

Commit ghim: `ccd1b045862887a216aa625e0a7ae50fe9492fe5`. Copyright (c) 2026 Multiplayer Agent. Giấy phép MIT, nguyên văn tại [LICENSE](LICENSE). Clone đầy đủ trong `third_party/pirate-seas` của workspace; không phục vụ thư mục đó qua static web.

Bản chuyển cho BLOCK HAVEN tái dùng PRNG mulberry32, thuật toán makeIslands và outline wobble trong index.html. `api/blockhaven/pirates/islands.js` giữ ghi công; đổi CONFIG thành tham số. Tool template.js chuyển outline đảo/hill và hullShape tàu sang voxel, thêm một đảo xuất phát, bến nối, lều và cây/rương cách điệu. Nguồn mô hình gốc đều bằng code; không đưa poster/video, ảnh One Piece, SDK dịch vụ hoặc Three.js thứ hai vào game.

Map 128×128 block, 64 cột native 16×384×16, biển y127, seed12345. Đảo ngoài đảo khởi đầu lấy từ source seed7319, world50, rồi lọc vùng chồng đảo chính/bến. Ngoài vùng -64..63, terrain tiếp tục theo WebCraft gốc; không tuyên bố biển vô hạn. Dừa chuyển thành oak_log/oak_leaves, màu gỗ tối thành spruce_planks vì đó là registry hiện có. Không đăng ký hoặc đổi Block ID/Item ID. Tàu buồm lớn là công trình tĩnh, rương trống, khối vàng có thể đào; có thể dùng thuyền gốc WebCraft khi chế tạo/nhặt trong Creative.

Map `.bhmap` chỉ chứa hình học và ghi công MIT, không nhân vật/tài khoản/inventory/container loot/token. Dữ liệu gốc không bị thay đổi khi chơi; mỗi lần tạo dùng Map Importer để sinh world ID mới trên máy chủ. Có thể tải map này để preview/đặt/chia sẻ bằng các công cụ bản đồ hiện hữu, giữ ghi công và giấy phép.

Chưa chuyển hải chiến, bot ship, nâng cấp tàu, SDK multiplayer của nguồn. Không có 71 trái, Haki hoặc nhân vật One Piece trong nguồn này. Multiplayer BLOCK HAVEN hiện vẫn là profile Creative co-op riêng, chưa tải map hải tặc này vào phòng.

Tái tạo từ workspace: `node api/blockhaven/pirates/build.mjs`. Tool không chạy entrypoint nguồn hoặc tải thêm asset; chỉ sử dụng module đã chọn/lưu giấy phép, validate .bhmap bằng converter hiện có. Blueprint mô tả vị trí nằm ở blueprint.json, không phải save của người chơi.
