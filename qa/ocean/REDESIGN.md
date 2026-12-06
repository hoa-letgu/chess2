# Ocean Chomp — Thiết kế lại 2026-12-06

Phạm vi: giao diện chơi đơn 10 vành cung; menu, HUD, bản đồ, bộ sưu tập tiến hóa, cài đặt/hướng dẫn, tạm dừng/kết quả và ảnh thẻ sảnh. Giữ engine.ts và khóa kỷ lục ocean-eater-best. Không thêm chế độ online, mua vật phẩm hay hợp nhất đàn cá.

## Tham khảo

- [Fish Go.io 2 — App Store, Whitedot Games](https://apps.apple.com/us/app/fish-go-io-2/id6463715491)
- [Fish Go.io 2 — Google Play](https://play.google.com/store/apps/details?id=com.whitedot.fg2)
- Sáu ảnh do người dùng cung cấp trong yêu cầu này. Dùng làm tham khảo hình khối/ánh sáng, biển cyan, số sức mạnh nổi và nút điều khiển dễ chạm. Hướng sinh tồn được chọn để phù hợp trò chơi hiện có; tính năng gom/hợp nhất đàn cá của tham khảo chưa được triển khai.

## Tài nguyên cuối

- ui_chess/public/ocean-eater/art-v2/fish-atlas.webp: 1448×1086 RGBA, 4×3 ô vuông 362px, 12 loài, 496.088 byte.
- ui_chess/public/ocean-eater/art-v2/reef.webp: 1672×941, 146.732 byte.
- ui_chess/public/ocean-eater/art-v2/cover.webp: 960×600, 125.128 byte.
- Tổng ảnh trình duyệt dùng: 767.948 byte (~750 KiB); preload theo module, không tải mỗi frame. PNG gốc tại qa/ocean/generated/ để lưu nguồn.
- Công cụ: built-in image_gen, không dùng CLI/API key. Chuyển WebP và resize cover bằng Sharp, giữ alpha atlas; không vẽ lại hoặc lấy sprite từ ứng dụng thương mại. Đây là ảnh dựng phong cách 3D trong renderer Canvas 2D, không phải model/engine 3D.

## Prompt đã sử dụng

### Fish sprite atlas (built-in generation)

Create ONE production-ready game sprite atlas PNG for an original cheerful underwater mobile survival game. Transparent background with true alpha. Exactly 12 separate fully visible fish sprites arranged in a PERFECT regular grid of 4 equal columns by 3 equal rows, canvas landscape 4:3 aspect ratio. Each sprite strictly centered within its own equal square cell, with at least 14% transparent padding on EVERY edge of its cell, never overlapping cells. No ground, no cast shadow outside the silhouette, no particles, no bubbles, no text, no numbers, no logos, no UI, no visible grid. Consistent high-quality cute polished 3D cartoon rendered game art, rounded sculpted forms, big expressive glossy eyes, detailed fins, soft specular highlights, bright saturated colors and subtle rimlight, clear silhouette at small size. ALL fish face RIGHT, strict side view with slight 3D volume, tails left, eyes/mouth right, horizontal axis. Distinct species in exact reading order: row1: (1) adorable orange clownfish with cream white stripes and large bright blue eye, (2) small golden yellow tropical fish with rounded face, (3) lavender purple round tropical fish with pink fins, (4) emerald green cute pufferfish with tiny softly rounded spikes; row2: (5) turquoise blue plump piranha with four visible cute ivory teeth and orange belly, (6) red coral piranha with cream stripes and determined brow, (7) muscular silver and ocean blue shark with white belly, grin and dorsal fin, (8) glossy friendly black and white killer whale; row3: (9) majestic purple deep-sea anglerfish with small luminous antenna, (10) teal blue hammerhead shark with recognizable head, (11) very large-looking ivory pale blue ancient leviathan shark with broad jaw and impressive teeth but not gory, (12) ruby violet mythical dragonfish with sapphire fins and elegant horn-like fins. These are original character designs, not copies of existing commercial game characters. Visual style: sophisticated joyful 3D mobile-game toy rendering, not flat vector and not photorealistic. Clean transparent sprite atlas ready for Canvas drawImage tile extraction.

### Reef backdrop (built-in generation)

Create a polished original underwater environment background for a cheerful high-end 3D cartoon mobile fish survival game. Wide landscape 16:9 composition, bright luminous cyan and turquoise tropical water, distant blue depth, beautiful soft volumetric sunbeams from above, subtle water caustics, tiny suspended light particles. Colorful rounded stylized coral reef in the bottom left and bottom right corners, lavender tube sponges, peach-orange branching corals, teal seagrass and smooth pale rocks, soft sand near the bottom edge. Keep the central 75 percent and upper center largely EMPTY clear aqua water so live fish, UI and gameplay can be placed on top. Rich sculpted toy-like 3D forms, glossy soft lighting, premium mobile game illustration, charming and vibrant, never dark/grimy. No fish, no characters, no sharks, no text, no logos, no numbers, no buttons, no user interface, no border. Original artwork, not a screenshot or copy of an existing game.

### Library cover (built-in edit/composite)

Create a wide 16:10 landscape game library cover by COMPOSITING AND ADAPTING these two provided project artworks. Reference image 1 is the original fish sprite atlas: use the orange white-striped clownfish, the cute golden fish and the turquoise piranha designs with their established proportions, colors and glossy 3D cartoon style. Reference image 2 is the original reef environment: preserve its bright aqua light beams and peach/lavender coral atmosphere. Final composition: large expressive clownfish in the left-center swimming toward the RIGHT, with a smiling turquoise piranha farther right, three small gold fish in a curved school above/below, lively but uncluttered bright underwater scene. Keep all characters complete within frame. No text, no logo, no UI, no numbers, no borders. This is artwork for an original fish survival web game and must use these original designs, not copy any commercial game screenshot.

## Kiểm thử

7/7 engine + asset tests: qa/ocean/redesign-tests.log. TypeScript strict/Vite: redesign-build.log. Playwright qua sảnh, SQLite/context QA riêng: redesign-browser.js/report, bản đồ 10 vùng, collection 10 loài, giữ kỷ lục 1800, ăn cá tăng sức mạnh, pause/cài đặt dừng thời gian, lưu lựa chọn, multi-touch/boost/cancel, portrait và landscape. Thua/chơi lại bằng thao tác bàn phím thực, responsive 320/390/768/844/1440. Không benchmark FPS trên điện thoại thật hoặc chơi thủ công tới boss vùng 10; trường thắng được kiểm bằng unit engine, UI thắng dùng nhánh result tương ứng.
