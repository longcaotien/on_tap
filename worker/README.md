# Máy chủ chống gian lận (Cloudflare Worker)

Trình duyệt gửi tín hiệu (script lạ được chèn vào, dữ liệu tiến độ bị sửa tay, script tự bấm đáp án; mở F12 hay sửa giao diện không tính) tới Worker. Worker xác minh đăng nhập Firebase,
hỏi AI, và nếu AI quyết định chặn thì ghi `accessEntries/<email>` = `block`. Nhật ký nằm ở collection `securityEvents`.

## Cài đặt
1. Sửa `AI_MODEL` và `FIREBASE_PROJECT_ID` trong `wrangler.toml`.
2. Firebase Console → Project settings → Service accounts → Generate new private key (tải file JSON).
3. Trong thư mục `worker/`:

       npx wrangler login
       npx wrangler deploy
       npx wrangler secret put AI_API_KEY
       npx wrangler secret put FIREBASE_SERVICE_ACCOUNT < duong-dan-file.json

4. GitHub → Settings → Secrets and variables → Actions → Variables: thêm `VITE_SECURITY_URL` = URL Worker.
5. Chạy lại workflow deploy.

Không commit khóa API hay file JSON service account.

## Gỡ chặn
`/admin.html` → tab "Đang hoạt động" → bỏ chặn.

## Giới hạn
- Chỉ xử lý tài khoản đã đăng nhập. Người chưa đăng nhập (hoặc đăng xuất) không bị chặn ở chế độ mở cho tất cả.
  Muốn chặn chặt hơn, chọn chế độ "chỉ email được duyệt".
- Chưa phát hiện được việc sửa chữ/HTML trong tab Elements hay ghi đè tệp trong tab Sources.
- Người rành kỹ thuật có thể chặn request gửi tới Worker hoặc sửa mã đã tải về. Đây là răn đe, không phải bảo mật.
