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

Trang **Luyện tập** chứa 266 câu: 203 trắc nghiệm, 41 câu đúng/sai và 22 câu trả lời ngắn. Có bộ lọc môn/chuyên đề/loại câu, chấm đáp án và lời giải ngay trong ứng dụng. Liên kết tới các trang nguồn chỉ để tham khảo hoặc đối chiếu; hoạt động làm bài mặc định diễn ra ngay tại đây.

Dữ liệu đóng gói ở `src/data/questionBank.json`, ảnh Sinh học ở `public/images/biology/`; hình SVG cho Hóa học và Vật lý nằm trong `src/integrated/`. Kiểm tra số lượng và cấu trúc dữ liệu bằng `npm run test:data`.

## Trang quản trị riêng

Trang học không hiển thị liên kết hoặc mục menu quản trị. Quản trị viên mở trực tiếp đường dẫn `/admin.html` trên tên miền đã triển khai (ví dụ `https://<username>.github.io/<repository>/admin.html`) rồi đăng nhập bằng tài khoản Google có email trùng `VITE_ADMIN_EMAIL`. Trang quản trị được xuất thành tệp HTML riêng và đặt `noindex`.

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
VITE_ADMIN_EMAIL=admin@example.com
```

Khởi động lại Vite sau khi thay đổi biến môi trường. Không đưa file `.env.local` lên Git. Nút **Dùng bản xem trước quản trị** chỉ xuất hiện trong môi trường phát triển và không phải đăng nhập thật.

Khi triển khai bằng GitHub Actions, thêm các biến `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` và `VITE_ADMIN_EMAIL` trong **Settings → Secrets and variables → Actions → Variables** của repository. Workflow Pages sẽ dùng các biến này khi build. Sau lần deploy đầu tiên, bật GitHub Pages dùng GitHub Actions trong phần **Settings → Pages**.

## Dữ liệu và giới hạn bảo mật

- Danh sách môn học, bài học/kiểm tra và số lượt bắt đầu bài đang được lưu trong `localStorage` của trình duyệt hiện tại. Bản hiện tại chưa đồng bộ dữ liệu qua người dùng hoặc thiết bị.
- Firebase Authentication ở đây dùng để đăng nhập Google; không có backend/Firestore để đồng bộ nội dung quản trị.
- Quyền quản trị phía giao diện được so sánh với `VITE_ADMIN_EMAIL`, nhưng đây chỉ là cổng giao diện phía client, **không phải ranh giới bảo mật**. Không dùng bản này để lưu thông tin nhạy cảm hoặc cấp quyền quản trị an toàn cho dữ liệu thật. Trước khi phát hành công khai với nội dung quản trị dùng chung, cần kiểm tra quyền bằng backend hoặc Firebase Security Rules (custom claims), và lưu dữ liệu trong Firestore có quy tắc phù hợp.
- Đáp án, lời giải và tiến độ luyện câu được chạy ngay trong giao diện tích hợp. Tiến độ hiện vẫn lưu trong phiên trình duyệt/localStorage, chưa đồng bộ giữa thiết bị; số liệu từng trang gốc không tự hợp nhất vào tiến độ mới.
- **Không thể giấu hoặc bảo vệ nội dung câu hỏi bằng mã hóa phía trình duyệt.** `questionBank.json` và mã ứng dụng được gửi tới thiết bị người học; mã hóa/obfuscate trong bundle chỉ làm khó việc đọc chứ không ngăn tải hoặc giải mã. Website GitHub Pages cũng không thể chặn người dùng xem mã nguồn, lưu trang hay sao chép tài nguyên đã được tải về.
- Trạng thái `open` hiện là điều khiển giao diện lưu riêng trong `localStorage`, không phải quyền truy cập dùng chung hoặc kiểm soát truy cập an toàn. Muốn khóa thật và chỉ trả câu hỏi cho người được phép, cần đưa dữ liệu câu hỏi khỏi bundle công khai, lưu ở backend (ví dụ Firestore với Security Rules/custom claims hoặc API riêng), xác minh quyền ở máy chủ trên mỗi lần đọc, và chỉ phát khóa/đáp án sau khi máy chủ cho phép. Không nhúng khóa bí mật vào JavaScript.
