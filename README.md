# Góc Ôn Tập

Không gian ôn tập tiếng Việt tích hợp dữ liệu và bài làm của Sinh học 11, Vật lý 11 và Hóa học 11 vào cùng một giao diện. Câu hỏi, đáp án, giải thích và hình minh họa được đóng gói trực tiếp trong ứng dụng; không cần rời sang ba trang cũ để làm bài. Giao diện lấy cảm hứng từ nét vẽ tay, giấy màu và bảng màu truyện tranh.

## Chạy trên máy

```bash
npm install
npm run dev
```

Mở URL Vite hiển thị trong terminal. Tạo bản dựng kiểm tra bằng `npm run build`.

## Các trang được tích hợp

- Sinh học 11 · BioMaster: <https://longcaotien.github.io/on_tap_sinh_hoc/> (5 bài, 136 câu)
- Vật lý 11 · Sóng & Ánh sáng: <https://longcaotien.github.io/on_tn_ly/> (40 câu)
- Hóa học 11 · Học kỳ I: <https://longcaotien.github.io/on_tap_hh/> (80 câu trắc nghiệm và 10 câu đúng/sai)

Trang **Luyện tập** chứa 266 câu: 203 trắc nghiệm, 41 câu đúng/sai và 22 câu trả lời ngắn. Có bộ lọc môn/chuyên đề/loại câu, chấm đáp án và lời giải ngay trong ứng dụng. Người học có thể báo lỗi từng câu; báo cáo được lưu trên Firestore để quản trị viên xem xét. Liên kết tới các trang nguồn chỉ để tham khảo hoặc đối chiếu; hoạt động làm bài mặc định diễn ra ngay tại đây.

Dữ liệu đóng gói ở `src/data/questionBank.json`, ảnh Sinh học ở `public/images/biology/`; hình SVG cho Hóa học và Vật lý nằm trong `src/integrated/`. Kiểm tra số lượng và cấu trúc dữ liệu bằng `npm run test:data`.

## Trang quản trị riêng

Trang học không hiển thị liên kết hoặc mục menu quản trị. Quản trị viên mở trực tiếp đường dẫn `/admin.html` trên tên miền đã triển khai (ví dụ `https://<username>.github.io/<repository>/admin.html`) rồi đăng nhập bằng tài khoản Google có email trùng `VITE_ADMIN_EMAIL`. Trang quản trị được xuất thành tệp HTML riêng và đặt `noindex`. Tại `/admin.html`, quản trị viên có thể sửa/thêm/ẩn câu hỏi và đáp án, xử lý báo cáo lỗi, đồng thời tạo bài học kèm ảnh, câu hỏi và đáp án tham khảo. Các thay đổi quản trị được đồng bộ qua Firestore; ảnh dùng Firebase Storage.

## Bật đăng nhập Google qua Firebase Authentication

1. Tạo ứng dụng Web trong Firebase Console.
2. Bật **Authentication → Sign-in method → Google**.
3. Thêm domain chạy ứng dụng vào **Authentication → Settings → Authorized domains**.
4. Tạo file `.env.local` từ `.env.example`, rồi điền cấu hình web Firebase và email quản trị:

```dotenv
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_ADMIN_EMAIL=admin@example.com
```

Khởi động lại Vite sau khi thay đổi biến môi trường. Không đưa file `.env.local` lên Git. Nút **Dùng bản xem trước quản trị** chỉ xuất hiện trong môi trường phát triển và không phải đăng nhập thật.

Khi triển khai bằng GitHub Actions, thêm các biến `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_STORAGE_BUCKET` và `VITE_ADMIN_EMAIL` trong **Settings → Secrets and variables → Actions → Variables** của repository. Nếu chỉ cần Firestore, Storage bucket có thể để trống; tải ảnh dùng Storage nên cần cấu hình biến này. Workflow Pages sẽ dùng các biến này khi build. Sau lần deploy đầu tiên, bật GitHub Pages dùng GitHub Actions trong phần **Settings → Pages**.

## Đồng bộ quản trị realtime qua Firestore

Khi Firebase được cấu hình, ứng dụng lắng nghe tài liệu `siteConfig/content` bằng Firestore `onSnapshot`. Lưu/chỉnh sửa môn học, bài hoặc trạng thái mở/khóa sẽ đẩy lên Firestore; các trang đang mở của mọi người nhận thay đổi ngay mà không tải lại. Nếu Firestore chưa cấu hình, ứng dụng vẫn chạy ở chế độ localStorage và chỉ đồng bộ các tab trên cùng trình duyệt. Trạng thái đồng bộ trong trang quản trị cho biết chế độ đang hoạt động.

1. Tạo Firestore Database trong cùng Firebase project đã dùng cho Google Authentication.
2. Trong `firestore.rules` và `storage.rules`, thay email mẫu `admin@example.com` bằng chính email quản trị đã khai báo ở `VITE_ADMIN_EMAIL`.
3. Tạo Firebase Storage bucket nếu dùng ảnh, rồi đăng nhập Firebase CLI và triển khai quy tắc:

```bash
npx firebase-tools deploy --only firestore:rules,storage --project <FIREBASE_PROJECT_ID>
```

4. Đảm bảo GitHub Actions có các biến Firebase web hiện dùng (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`) và `VITE_ADMIN_EMAIL`. Không gửi giá trị cấu hình hay thông tin đăng nhập vào chat. Tài khoản quản trị phải đăng nhập Google bằng đúng email đã cho phép và email đã xác minh.

Quy tắc mẫu cho phép đọc công khai nội dung học đã xuất bản và giới hạn thay đổi nội dung vào tài khoản quản trị đã xác minh. Báo cáo có thể được gửi công khai với độ dài giới hạn, nhưng chỉ quản trị viên mới đọc/xử lý được. Nếu gửi báo cáo báo `permission-denied`, Rules đang chạy trên Firebase project chưa có quyền tạo `questionReports`: triển khai lại `firestore.rules` bằng lệnh ở trên, kiểm tra đúng project ID rồi tải lại website. GitHub Pages chỉ deploy website, không tự deploy Firebase Rules. Nếu trang quản trị báo lỗi đồng bộ, hãy kiểm tra Firebase project, đăng nhập, email trong Rules và trạng thái deploy Rules.

## Tự nhận bản cập nhật sau khi GitHub deploy

Workflow Pages ghi commit SHA vào `build-info.json`. Trang đang mở kiểm tra manifest khi tải, mỗi phút và khi người dùng quay lại tab. Nếu phát hiện bản mới trong lúc luyện tập, ứng dụng hiện thông báo và chờ bạn hoàn thành; nhấn **“Làm xong · cập nhật”** để tải bản mới ngay, hoặc rời màn hình luyện tập để ứng dụng tự cập nhật. Ngoài màn hình luyện tập, bản mới tự được tải sau một nhịp ngắn. Đây là **làm mới ứng dụng/cache**, không xóa tiến độ học, câu trả lời đã lưu, dữ liệu bài học hoặc nội dung quản trị. Nội dung đã đồng bộ trên Firestore tiếp tục là nguồn chung; dữ liệu localStorage được giữ lại.

## Dữ liệu và giới hạn bảo mật

- `localStorage` là bộ nhớ cục bộ/dự phòng và đồng bộ tức thì giữa các tab trên cùng trình duyệt. Khi Firestore được cấu hình, môn học, bài học, câu hỏi override và báo cáo dùng Firestore làm nguồn chung; tiến độ cá nhân vẫn chỉ lưu cục bộ.
- Firebase Authentication dùng cho đăng nhập Google. Câu hỏi override và báo cáo được đồng bộ realtime trên các thiết bị; ảnh cần Firebase Storage và Rules tương ứng. Nếu cấu hình chưa hoàn tất, ứng dụng không thể đồng bộ dữ liệu quản trị lên các thiết bị.
- Cổng quản trị trên giao diện được so sánh với `VITE_ADMIN_EMAIL` và có thể bị bỏ qua phía client. **Firestore/Storage Rules mới là ranh giới quyền ghi/đọc báo cáo**; cập nhật email mẫu trong cả hai file Rules và triển khai chúng lên đúng Firebase project trước khi sử dụng.
- Đáp án, lời giải và tiến độ luyện câu được chạy ngay trong giao diện tích hợp. Tiến độ hiện vẫn lưu trong phiên trình duyệt/localStorage, chưa đồng bộ giữa thiết bị; số liệu từng trang gốc không tự hợp nhất vào tiến độ mới.
- **Không thể giấu hoặc bảo vệ nội dung câu hỏi bằng mã hóa phía trình duyệt.** `questionBank.json` và mã ứng dụng được gửi tới thiết bị người học; mã hóa/obfuscate trong bundle chỉ làm khó việc đọc chứ không ngăn tải hoặc giải mã. Website GitHub Pages cũng không thể chặn người dùng xem mã nguồn, lưu trang hay sao chép tài nguyên đã được tải về.
- Trạng thái `open` được đồng bộ cùng metadata nhưng vẫn chỉ khóa giao diện: question bank đang đóng gói công khai trong ứng dụng. Muốn bảo vệ câu hỏi thật, cần chuyển câu hỏi/đáp án khỏi bundle, lưu ở backend và chỉ trả nội dung sau khi máy chủ xác minh quyền trên mỗi lần đọc. Không nhúng khóa bí mật vào JavaScript.
