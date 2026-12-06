# BLOCK HAVEN trên Web, PC, Android và iOS

Cập nhật 2026-12-04. Dùng chung `webcraft/`, Three.js và các plugin WebCraft; Capacitor chỉ là lớp ứng dụng. Không có engine thứ hai. Block ID, Item ID, chunk 16×384×16, seed và save v2 giữ nguyên.

## Chơi bằng điện thoại

**Từ sảnh:** chọn thẻ **BLOCK HAVEN** trong thư viện (hoặc nhóm Giải trí). Game mở toàn màn hình, dùng phiên đăng nhập Arena trên cùng origin; nút **Về sảnh game** có ở màn hình chính và Menu, chờ lưu trước khi rời. URL WebCraft độc lập và app native vẫn dùng như cũ.

Vite đang chạy với backend mặc định 3001 thì chỉ cần khởi động lại backend và tải lại trang chủ. Nếu backend được chạy bằng `start-blockhaven.cmd` cổng 5186, tại PowerShell của frontend:

```powershell
cd ui_chess
$env:ARENA_API_TARGET='http://127.0.0.1:5186'
npm run dev
```

Mở sảnh cổng Vite (thường 5173); các đường dẫn game/API/socket được proxy về cùng backend, không phải đổi IP trong source. Production chạy Web + API bằng entry public hiện có sau khi build lại ui_chess. Chỉ dùng một tiến trình API cho cùng SQLite. Admin có thể ẩn thẻ bằng cấu hình bảo trì; thao tác này không cưỡng bức dừng các world/phòng đang chơi.

Mở `/blockhaven/` từ máy chủ đang chạy. Nên xoay ngang; màn hình dọc vẫn dùng được. Mobile nhận diện bằng cảm ứng/con trỏ coarse hoặc môi trường native; PC giữ chuột, bàn phím và chất lượng gốc. Có thể bật/tắt nhận diện trong **Cài đặt → Hiệu năng và cảm ứng**.

| Điều khiển | Cách dùng |
| --- | --- |
| Joystick bên trái | Giữ và kéo để đi |
| Vùng trống của màn hình | Vuốt để xoay camera, dùng đồng thời với joystick |
| Nhảy / Lên | Chạm để nhảy; giữ để lên khi bay/bơi |
| Xuống | Giữ để hạ khi bay, cúi theo controller hiện có |
| Chạy | Giữ cùng joystick tiến; vẫn theo điều kiện thể lực của game |
| Đào / Đánh | Giữ để đào hoặc đánh theo công cụ hiện tại |
| Đặt / Dùng | Đặt block hoặc dùng item đang chọn |
| Tấn công | Đánh mục tiêu trong tầm; không đào nền khi không có mục tiêu |
| Túi đồ / thanh vật phẩm | Chọn item trong palette Creative rồi chuyển xuống hotbar; chạm ô hotbar để dùng |
| Bay | Bật/tắt trong Creative; kết hợp Lên/Xuống |
| Bản đồ | Dùng MiniMap hiện có; bản đồ lớn hỗ trợ kéo và chụm hai ngón để zoom |
| Kỹ năng | Gọi hook `FEATURES.mobileSkill(game)` của module được cài; hiện chưa có module 71 trái/Haki nên báo chưa trang bị |
| Menu / Chat | Tạm dừng hoặc nhập tin nhắn |

Nhiều ngón có thể đi + nhìn + nhảy/chạy. Cancel, mất focus hoặc chuyển màn hình giải phóng phím/nút chuột. Multiplayer vẫn kiểm tra hành động trên server; nút cảm ứng không mở rộng quyền xây dựng/đánh.

## Đồ họa và đo hiệu năng

**Auto**, **Low**, **Medium**, **High**, cùng cấu hình gốc/tùy chỉnh ở menu hiệu năng. Khóa lưu cũ `eco`/`balanced` được giữ để tương thích; chỉ đổi nhãn hiển thị.

| Preset | Render distance | Tỉ lệ dựng hình tối đa | Hiệu ứng |
| --- | --- | --- | --- |
| Low | 2 chunk | 0,75 | Ít hạt, tắt mây và mob MiniMap |
| Medium | 3 chunk | 1 | Giảm hạt, tắt mây và mob MiniMap |
| High | 4 chunk | 1,5 | Mây, hạt và mob MiniMap |
| Auto | Mobile dùng Medium; PC giữ tùy chỉnh gốc | Theo preset | Không thay địa hình/dữ liệu |

Tỉ lệ còn bị giới hạn bởi pixel ratio của thiết bị. Cơ chế thích ứng hiện có giảm độ phân giải xuống tối thiểu 0,5 khi ghi nhận nhiều khung chậm; không giảm chi tiết block đã lưu. Giữ cơ chế culling, atlas, tạo mesh và giải phóng chunk của WebCraft, không thay thuật toán khi chưa có phép đo chứng minh.

Bật bảng đo trong menu rồi chơi cùng cảnh/lộ trình 30–60 giây, tải báo cáo JSON. JS heap không phải toàn bộ RAM; CPU khung không phải % CPU hệ thống. Xem `PERFORMANCE.md` cho benchmark trước đó. Kiểm thử Mobile trong đợt này là Chrome giả lập trên PC, không chứng minh FPS điện thoại hoặc hiệu năng WebView Android/iOS.

## PWA

Triển khai WebCraft ở `/blockhaven/` trên **HTTPS**. Localhost được trình duyệt cho phép trong phát triển; địa chỉ LAN HTTP thông thường không đủ để cài PWA.

Sau mỗi lần đổi mã/tài nguyên, từ thư mục dự án chạy:

```powershell
node mobile/scripts/pwa-assets.mjs
```

Script tạo icon, danh sách tài nguyên và phiên bản cache. Deploy đồng bộ `webcraft/` mới, manifest, `pwa-assets.json` và service worker; API/backend dùng cách triển khai hiện tại. Giữ response service worker và danh sách tài nguyên không cache dài ở proxy/CDN.

Android: menu trình duyệt → Cài ứng dụng hoặc nút **Cài BLOCK HAVEN**. iOS: Safari → Chia sẻ → Thêm vào Màn hình chính. Lần đầu cần mạng để tải đủ shell. Sau khi worker sẵn sàng, có thể mở lại và chơi thế giới **cục bộ** khi offline.

Service worker chỉ cache tài nguyên công khai trong scope: mã, texture/âm thanh đóng gói, map mẫu và giấy phép. Không cache API, token, tài khoản, world riêng hoặc phản hồi Community. World nằm trong IndexedDB/storage adapter, không trong cache shell. Bản cập nhật chờ người chơi bấm **Lưu và cập nhật ứng dụng**; không tự reload giữa ván. Chỉ dọn cache shell cũ khi không có nhiều tab đang mở, không xóa IndexedDB. Vẫn giữ tối đa hai shell cũ bên cạnh bản mới trong lần dọn đó.

## Backend dùng chung và HTTPS

Giữ Node.js + SQLite/Arena hiện có, auth và dữ liệu world cũ. Không tạo tài khoản hay DB thứ hai cho Mobile. Trên máy chủ production bật:

```dotenv
NODE_ENV=production
BH_MOBILE_API=1
BH_MOBILE_DEV=0
```

Ứng dụng dùng cùng tài khoản Web. Web giữ cookie hiện có; native dùng phiên Arena qua header `BHSession` trong adapter, chỉ cho API BLOCK HAVEN và namespace multiplayer. Không gửi phiên sang repository bên ngoài, ví hoặc admin. Đăng nhập native mới tạo phiên trong cùng bảng session; đăng xuất thu hồi phiên đó. Token chỉ giữ trong RAM, không đóng gói vào app hoặc lưu localStorage; sau khi hệ điều hành đóng hẳn app cần đăng nhập lại.

Chỉ chấp nhận origin ứng dụng `https://localhost` (Android) và `capacitor://localhost` (iOS). Đây là origin tài nguyên trên điện thoại, không phải địa chỉ backend. Cấu hình `BH_BACKEND_URL` phải là HTTPS origin thật, không có user/password, đường dẫn, query hoặc fragment; ví dụ `https://game.example.com`.

Proxy TLS cần chuyển cả HTTP API và WebSocket `/arena-socket/` tới backend; giữ upgrade headers. Nếu proxy và Node cùng máy loopback, proxy phải **ghi đè** `X-Forwarded-Proto: https`, không chuyển nguyên header do khách gửi. Backend chỉ tin header này từ kết nối loopback, hoặc nhận TLS trực tiếp. Không mở backend HTTP nội bộ ra Internet. Nếu proxy nằm máy khác, dùng TLS đến Node hoặc cấu hình hạ tầng phù hợp; không bật cờ dev để vượt kiểm tra production.

CapacitorHttp dùng HTTPS cho API xuyên origin, còn Socket.IO dùng endpoint backend cùng phiên. `server.url` không được dùng: HTML, Three.js, Socket.IO, texture và âm thanh nằm trong ứng dụng. Endpoint `mobile/auth` mặc định tắt cho tới khi operator bật cờ. Cấu hình public chỉ có URL backend, không có khóa bí mật.

## Build Android APK / AAB

Dùng Node.js 22+, Android Studio và Android SDK 36 theo Capacitor 8. Project hiện minSdk 24, target/compileSdk 36; JDK cần tương thích Android Gradle Plugin/Capacitor 8 (JDK 21). Cài SDK/platform/build tools trong Android Studio và cấu hình đường dẫn SDK cục bộ. Giữ `mobile/android/local.properties`, keystore và mật khẩu ký ngoài Git.

```powershell
cd mobile
npm ci
$env:BH_BACKEND_URL='https://game.example.com'
npm run sync
npm run android:open
# Hoặc build debug APK:
npm run android:apk
# Bundle release, cần cấu hình ký trước khi phát hành:
npm run android:aab
```

Đã có project `mobile/android/`, không cần `cap add` lại. Sau mọi thay đổi WebCraft/backend URL, chạy `npm run sync` trước build. APK debug mặc định ở `mobile/android/app/build/outputs/apk/debug/app-debug.apk`; AAB ở `mobile/android/app/build/outputs/bundle/release/app-release.aab`. Bundle release chưa được cấu hình khóa ký trong repository; dùng Android Studio **Generate Signed Bundle/APK** hoặc cấu hình signing riêng. Script AAB từ chối cleartext, cấu hình dev hoặc backend rỗng. Không tự nạp keystore/mật khẩu vào source.

Để kiểm tra shell offline không backend:

```powershell
npm run prepare:web -- --offline
npx cap sync
```

Bản này chơi cục bộ; muốn đăng nhập/online phải prepare lại với URL HTTPS. Chỉ trên máy phát triển, có thể dùng `--dev` cùng `http://10.0.2.2:5186` cho Android Emulator hoặc `http://localhost:5186` và ADB reverse. Backend QA cần `BH_MOBILE_API=1`, `BH_MOBILE_DEV=1`, không dùng NODE_ENV production. HTTP LAN tùy ý không được mở. Không dùng cấu hình dev để tạo bản phát hành.

## Build iOS

Cần macOS, Xcode tương thích Capacitor 8 (xem tài liệu môi trường chính thức), iOS SDK và Apple signing/provisioning. Windows chỉ chuẩn bị và đồng bộ tài nguyên, không build IPA.

```sh
cd mobile
npm ci
export BH_BACKEND_URL=https://game.example.com
npm run sync
npm run ios:open
```

Project `mobile/ios/App/App.xcodeproj` dùng Swift Package Manager. Chọn Team/Bundle ID, thiết bị rồi Run; Archive/Distribute trong Xcode để phát hành. Bundle ID ban đầu `vn.blockhaven.game` cần phù hợp tài khoản phát hành. Không commit chứng chỉ hay hồ sơ ký. App hỗ trợ các orientation dọc/ngang được khai báo trong Info.plist, giao diện tránh vùng tai thỏ bằng safe-area.

Tài liệu chính thức: [môi trường Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup), [cấu hình](https://capacitorjs.com/docs/v8/config), [HTTP native](https://capacitorjs.com/docs/v8/apis/http). Dependencies Capacitor 8.6.3 được khóa trong `mobile/package-lock.json`; không tự nâng major.

## Lưu, mất mạng, chạy nền và bản đồ khám phá

- Chơi đơn dùng SaveDB/Storage Adapter cũ. Khi ẩn tab, pagehide, mất mạng hoặc nhận appStateChange nền, addon nhả touch/khóa chuột, tạm dừng và chờ save/cache. Mobile tự lưu thêm mỗi 15 giây khi đang chơi; thế giới online vẫn dùng revision/CAS, stage/commit và IndexedDB pending.
- Khi trở lại hoặc có mạng, thử lại batch chờ bằng cùng tài khoản. Không ghi đè server khi có xung đột: dùng nút cứu cache thành bản cục bộ rồi tải lại server. Đăng nhập lại nếu native đã khởi động lạnh. Không bảo đảm lưu giây cuối khi OS force-kill, hết dung lượng hoặc mất điện; nên dùng Menu → Lưu trước khi thoát.
- Multiplayer chỉ xác nhận block qua server; không tạo save chơi đơn để thay dữ liệu phòng. Retry edit đang có UUID, đồng bộ map cá nhân và lưu nhân vật vẫn theo cơ chế server. Không hứa gửi được thao tác chưa ACK nếu ứng dụng bị đóng hẳn khi offline.
- MiniMap/World Map gốc được tái sử dụng. Addon ghi tile RGBA 16×16 của chunk người chơi đang đi qua mỗi 2 giây, tối đa **256 tile gần đây**; không phải toàn bộ bản đồ vô hạn, không phải cơ chế fog chống gian lận. Chưa thêm Waypoint.
- Chơi đơn: namespace `feat.bh_exploration` đi cùng save local/cloud. Multiplayer: SQLite `bhmp_exploration` tách theo phòng + user, gửi tối đa 6 tile/batch, có hàng chờ IndexedDB `blockhaven-discovery`. Không ghi bulk terrain hoặc thay chunk format; metadata phiên bản chưa hiểu được giữ nguyên.
- Browser, PWA và app có vùng lưu cục bộ theo origin riêng. Không tự chuyển hoặc xóa IndexedDB cũ. Muốn dùng world trên nhiều máy, chọn **Thế giới trên máy chủ** bằng cùng tài khoản, hoặc dùng công cụ backup/import đã có. PWA trên origin cũ giữ dữ liệu của origin đó.
- Sao lưu production phải gồm SQLite và Community blob files theo hướng dẫn lưu trữ/cộng đồng; dữ liệu khám phá phòng nằm trong cùng SQLite. Bản chia sẻ `.bhmap` vẫn chỉ chứa hình học/manifest công khai, không chứa player/inventory/token hay khám phá riêng.

## Kiểm thử và giới hạn đã xác minh

Các function browser QA tại `qa/webcraft/mobile-browser.js`, `mobile-cloud-browser.js`, `touch-browser.js`, `multiplayer-browser.js` với `{mobileFriend:true}` và `storage-browser.js` chạy bằng Playwright MCP qua UI, tài khoản/SQLite tạm. Kết quả cụ thể và danh sách file tại `CURRENT_STATUS.md`.

Đã kiểm tra cảm ứng dọc/ngang, đa chạm, xây/đào, map pan/pinch, PWA offline reload và save/reopen, cloud Mobile → PC cùng world/seed/inventory/khám phá, PC–Mobile online, backup/restore và xung đột. Backend/adapter kiểm tra native auth, HTTPS, owner, thu hồi phiên, binary request, cache và giới hạn dữ liệu. Cần tiếp tục kiểm thử native trên Android/iPhone thật: bàn phím mềm, gesture hệ thống, WebView GPU, pause/resume do OS, import file/download, pin/nhiệt và phiên chơi dài.

Máy làm việc có ANDROID_HOME/ANDROID_SDK_ROOT tại `D:\mobile\Android\Android\Sdk`, với platform cao nhất Android 35 và build-tools 35.0.0; chưa có Android 36 mà wrapper yêu cầu. Chưa xác minh được JDK 21 hoạt động. ADB đã có nhưng lần kiểm tra thực thi bị Windows chặn do cảnh báo bảo vệ; không chạy một bản ADB khác để né chặn, không tắt bảo vệ. Chưa xác minh thiết bị Android kết nối, chưa build APK/AAB, chưa cài app thực tế. Xcode không có trên Windows nên chưa build/chạy iOS. `cap sync` thành công chỉ xác minh cấu trúc/tài nguyên/plugin, không thay thế native build hoặc phép đo thiết bị thật.

Giữ nguyên WebCraft MIT/TomEageer, Three.js và `assets/CREDITS.md`; Socket.IO có `js/platform/SOCKET_IO_LICENSE`. Thông báo MIT của Capacitor core/android/ios (Drifty Co.) và Capacitor App (Ionic) đóng gói riêng trong `assets/licenses/CAPACITOR_CORE_LICENSE` và `CAPACITOR_APP_LICENSE`, không sửa credits media gốc. Không đóng gói `assets/vanilla/` hoặc tài nguyên proprietary cá nhân. Bộ chuẩn bị chỉ copy danh sách tài nguyên công khai, không copy `.env`, DB, token hoặc thư mục dự án tùy ý. Native launcher icon/signing/store metadata cần operator kiểm tra trước phát hành.
