# Góc Ôn Tập

Bảng điều khiển tiếng Việt để truy cập nhanh các trang ôn tập Sinh học 11, Vật lý 11 và Hóa học 11. Giao diện lấy cảm hứng từ nét vẽ tay, giấy màu và bảng màu truyện tranh; nội dung câu hỏi tiếp tục được cung cấp bởi các trang gốc.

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

Các liên kết được mở trong thẻ mới. Bài học/kiểm tra được cấu hình trong bảng quản trị là các mục điều hướng tới trang ôn tập của môn tương ứng; nội dung kiểm tra vẫn nằm ở ứng dụng nguồn.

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
- Tiến độ trên bảng điều khiển là số lần bắt đầu bài từ danh sách “Bài học & kiểm tra”; tiến độ câu hỏi chi tiết vẫn được từng trang môn học lưu riêng.
