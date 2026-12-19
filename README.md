# Góc Ôn Tập

Không gian ôn tập tiếng Việt tích hợp dữ liệu và bài làm của Sinh học 11, Vật lý 11 và Hóa học 11 vào cùng một giao diện. Frontend vẫn là website tĩnh trên GitHub Pages; ngân hàng câu hỏi không được đóng gói vào ứng dụng mà chỉ tải từ Firestore sau khi Firebase xác minh tài khoản Google. Giao diện lấy cảm hứng từ nét vẽ tay, giấy màu và bảng màu truyện tranh.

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

Trang **Luyện tập** chứa 266 câu: 203 trắc nghiệm, 41 câu đúng/sai và 22 câu trả lời ngắn. Có bộ lọc môn/chuyên đề/loại câu, chấm đáp án và lời giải ngay trong ứng dụng. Người học có thể báo lỗi từng câu ngay trên website; khi cấu hình Realtime Database, báo cáo được lưu tại đó để quản trị viên xem xét (Firestore là phương án dự phòng). Liên kết tới các trang nguồn chỉ để tham khảo hoặc đối chiếu; hoạt động làm bài mặc định diễn ra ngay tại đây.

Ảnh Sinh học ở `public/images/biology/`; hình SVG cho Hóa học và Vật lý nằm trong `src/integrated/`. Ngân hàng câu hỏi được lưu trong Firestore collection `bankQuestions`, tách khỏi bundle frontend. Tệp nhập cục bộ tùy chọn `questionBank.import.json` bị Git bỏ qua; kiểm tra cấu trúc tệp đó bằng `npm run test:data`.

## Trang quản trị riêng

Trang học không hiển thị liên kết hoặc mục menu quản trị. Quản trị viên mở trực tiếp đường dẫn `/admin.html` trên tên miền đã triển khai (ví dụ `https://<username>.github.io/<repository>/admin.html`) rồi đăng nhập bằng tài khoản Google có email trùng `VITE_ADMIN_EMAIL`. Trang quản trị được xuất thành tệp HTML riêng và đặt `noindex`. Tại `/admin.html`, quản trị viên có thể nhập ngân hàng câu hỏi JSON một lần vào Firestore, sửa/thêm/ẩn câu hỏi và đáp án, xử lý báo cáo lỗi, đồng thời tạo bài học kèm ảnh, câu hỏi và đáp án tham khảo. Các thay đổi quản trị được đồng bộ qua Firestore; ảnh dùng Firebase Storage.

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
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_EMAILJS_SERVICE_ID=service_id
VITE_EMAILJS_TEMPLATE_ID=template_id
VITE_EMAILJS_PUBLIC_KEY=public_key
VITE_ADMIN_EMAIL=admin@example.com
```

Khởi động lại Vite sau khi thay đổi biến môi trường. Không đưa file `.env.local` lên Git. Nút **Dùng bản xem trước quản trị** chỉ xuất hiện trong môi trường phát triển và không phải đăng nhập thật.

### Chuyển ngân hàng câu hỏi lên Firestore (làm một lần)

1. Đặt `VITE_ADMIN_EMAIL` và email quản trị trong `firestore.rules`/`storage.rules` trùng nhau; deploy Rules theo hướng dẫn bên dưới.
2. Deploy phiên bản web mới. Mở `/admin.html`, đăng nhập bằng Google admin đã xác minh. Nếu đang dùng chế độ allowlist hoặc có email bị chặn từ trước, vào tab **Quyền truy cập** và nhấn lưu chính sách một lần để chuyển ID các bản ghi email cũ sang định dạng Rules có thể kiểm tra.
3. Nếu cần lấy lại ngân hàng từ phiên bản cũ, chạy tại thư mục repo: `git show 86a8a4b:src/data/questionBank.json > questionBank.import.json`. Tệp này chỉ nằm trên máy của bạn và đã được thêm vào `.gitignore`; **không commit hoặc tải tệp lên nơi công khai**.
4. Vào **Câu hỏi & đáp án** → **Nhập ngân hàng JSON**, chọn `questionBank.import.json` và chờ hoàn tất. Xác nhận các câu hỏi đã xuất hiện ở trang quản trị và có thể mở phần Luyện tập.
5. Sau khi xác minh xong, xóa tệp nhập cục bộ. Nếu còn bản cũ của GitHub Pages đang hoạt động, hãy deploy lại để thay bundle cũ.

`src/data/questionBank.json` đã được gỡ khỏi bản hiện tại và không còn được import vào JavaScript. Vì repository công khai, xóa file ở commit mới **không xóa được bản sao trong lịch sử Git đã công khai trước đó**; người từng truy cập lịch sử vẫn có thể lấy dữ liệu cũ.

Khi triển khai bằng GitHub Actions, thêm các biến Firebase và EmailJS cần dùng trong **Settings → Secrets and variables → Actions → Variables** của repository. EmailJS cần `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` và `VITE_EMAILJS_PUBLIC_KEY`; các giá trị này là thông tin client/public, không bao giờ đưa SMTP password hay private key vào frontend. Thêm `https://longcaotien.github.io` vào Allowed Origins của EmailJS. Realtime Database URL là tùy chọn; nếu bật, báo cáo cũng được lưu làm bản lưu trong app admin. Storage bucket có thể để trống nếu không tải ảnh. Workflow Pages dùng các biến này khi build. Sau lần deploy đầu tiên, bật GitHub Pages dùng GitHub Actions trong phần **Settings → Pages**.

## Báo cáo câu hỏi gửi thẳng tới email admin

Khi EmailJS được cấu hình, người học gửi báo cáo ngay trong trang luyện tập; email được gửi tới người nhận cố định trong EmailJS template. Nếu `VITE_FIREBASE_DATABASE_URL` cũng được cấu hình, ứng dụng lưu thêm một bản sao trong Realtime Database để xem ở trang admin.

1. Tạo tài khoản EmailJS, thêm email admin làm Email Service, rồi tạo template mới. Đặt trường **To Email** cố định cho email admin — không lấy người nhận từ dữ liệu do người học nhập. Đặt **Reply To** là `{{email}}` để admin có thể trả lời người gửi. Nếu người học chưa đăng nhập, giá trị email sẽ để trống.
2. Trong template, dùng các tham số: `{{question_id}}`, `{{subject}}`, `{{topic}}`, `{{prompt}}`, `{{reason}}`, `{{details}}`, `{{email}}`, `{{reported_at}}`, `{{site_url}}`. Khi người học đăng nhập Google trên website, ứng dụng tự lấy email tài khoản Firebase Authentication; người học không cần nhập lại.
3. Trong GitHub Actions Variables, thêm `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` và `VITE_EMAILJS_PUBLIC_KEY`. Chỉ dùng Public Key dành cho client; không đưa SMTP password hay private key vào website.
4. Trong EmailJS, thêm `https://longcaotien.github.io` vào Allowed Origins. Chạy lại workflow Pages để build bundle với các biến mới.

Khi đủ ba biến EmailJS, báo cáo được gửi qua email; Realtime Database chỉ là bản lưu tùy chọn. Nếu EmailJS chưa cấu hình, website vẫn dùng Realtime Database hoặc Firestore làm phương án dự phòng. Gói miễn phí EmailJS có hạn mức riêng; kiểm tra Usage và bật giới hạn chống lạm dụng.

## Quyền truy cập trang

Trong trang quản trị, tab **Đang hoạt động** hiển thị tài khoản đã đăng nhập đang dùng website gần đây và cho phép chặn ngay; tab **Quyền truy cập** chọn mở cho tất cả hoặc chỉ email được duyệt, đồng thời quản lý danh sách email chặn/cho phép. Presence chỉ ghi email, trang hiện tại và lần hoạt động gần nhất; dữ liệu chỉ admin đọc được. Chỉ chế độ truy cập không chứa email được công khai trong `siteConfig/accessMode`; danh sách email ở collection `accessEntries` chỉ quản trị viên được liệt kê, còn người học đã đăng nhập chỉ truy vấn được mục khớp email tài khoản của chính họ theo Firestore Rules. Rules cũng khóa tài liệu `siteConfig/access` cũ (có thể chứa danh sách trước đây); khi admin lưu chính sách mới, ứng dụng sẽ xóa tài liệu cũ. Cần triển khai `firestore.rules` để dùng tính năng này. Vì website chạy tĩnh trên GitHub Pages, kiểm tra quyền ở giao diện vẫn có thể bị vượt qua và không thể chặn IP hoặc dải mạng; không dùng tính năng này như ranh giới bảo mật.

## Đồng bộ nội dung và Rules Firebase

Firestore đồng bộ môn học, bài học, ngân hàng câu hỏi và câu hỏi override. Tạo Firestore Database trong cùng project Firebase nếu chưa có. Nếu muốn lưu bản sao báo cáo trong admin, tạo Realtime Database ở chế độ khóa, thêm URL vào `VITE_FIREBASE_DATABASE_URL`, và kiểm tra email trong `database.rules.json`, `firestore.rules`, `storage.rules` khớp với `VITE_ADMIN_EMAIL`.

Triển khai Rules trong đúng project:

```bash
npx firebase-tools deploy --only database --project <FIREBASE_PROJECT_ID>
npx firebase-tools deploy --only firestore:rules --project <FIREBASE_PROJECT_ID>
npx firebase-tools deploy --only storage --project <FIREBASE_PROJECT_ID>
```

Database Rules chỉ cho phép tạo báo cáo giới hạn và chỉ admin đã xác minh mới đọc/xử lý được. Mỗi dịch vụ miễn phí vẫn có quota; nếu Realtime Database hoặc EmailJS báo hết hạn mức, kiểm tra Usage của dịch vụ và đợi quota được làm mới. GitHub Pages không tự triển khai Firebase Rules.

## Tự nhận bản cập nhật sau khi GitHub deploy

Workflow Pages ghi commit SHA vào `build-info.json`. Trang đang mở kiểm tra manifest khi tải, mỗi phút và khi người dùng quay lại tab. Nếu phát hiện bản mới trong lúc luyện tập, ứng dụng hiện thông báo và chờ bạn hoàn thành; nhấn **“Làm xong · cập nhật”** để tải bản mới ngay, hoặc rời màn hình luyện tập để ứng dụng tự cập nhật. Ngoài màn hình luyện tập, bản mới tự được tải sau một nhịp ngắn. Đây là **làm mới ứng dụng/cache**, không xóa tiến độ học, câu trả lời đã lưu, dữ liệu bài học hoặc nội dung quản trị. Nội dung đã đồng bộ trên Firestore tiếp tục là nguồn chung; dữ liệu localStorage được giữ lại.

## Dữ liệu và giới hạn bảo mật

- `localStorage` là bộ nhớ cục bộ/dự phòng và đồng bộ tức thì giữa các tab trên cùng trình duyệt. Firestore đồng bộ môn học, bài học và question overrides; khi `VITE_FIREBASE_DATABASE_URL` được cấu hình, báo cáo được lưu/đồng bộ qua Realtime Database. Tiến độ cá nhân vẫn chỉ lưu cục bộ.
- Firebase Authentication dùng cho đăng nhập Google; Firestore Rules yêu cầu tài khoản Google đã xác minh để đọc `bankQuestions`, `questionOverrides` và nội dung bài học. Báo cáo dùng Realtime Database nếu được cấu hình, nếu không thì Firestore là phương án dự phòng; ảnh cần Firebase Storage và Rules tương ứng.
- Cổng quản trị trên giao diện được so sánh với `VITE_ADMIN_EMAIL` và có thể bị bỏ qua phía client. **Firebase Database Rules mới là ranh giới quyền đọc/ghi báo cáo**; thay email mẫu trong `database.rules.json` (và trong Firestore/Storage Rules cho các tính năng tương ứng), rồi triển khai lên đúng Firebase project.
- Đáp án, lời giải và tiến độ luyện câu được chạy ngay trong giao diện tích hợp. Tiến độ hiện vẫn lưu trong phiên trình duyệt/localStorage, chưa đồng bộ giữa thiết bị; số liệu từng trang gốc không tự hợp nhất vào tiến độ mới.
- Nội dung câu hỏi/đáp án trong Firestore không còn nằm trong bundle hoặc được tải từ đường dẫn public của website. Firestore Rules chặn đọc dữ liệu khi chưa có phiên Google đã xác minh; GitHub Pages vẫn chỉ host frontend tĩnh. Ảnh minh họa cũ trong `public/images/biology/` vẫn là tài nguyên tĩnh công khai; ảnh mới trên Firebase Storage yêu cầu đăng nhập Google.
- Đây là phương án miễn phí trong quota Firestore, không phải backend API tùy biến. Người dùng đã đăng nhập hợp lệ vẫn có thể dùng Firebase SDK/DevTools để đọc hoặc sao chép các câu hỏi mà Rules cho phép, kể cả truy vấn nhiều môn; Firestore Rules không có rate-limit theo tài khoản hay cơ chế chỉ trả một câu tại một thời điểm. Vì vậy cách này giảm lộ dữ liệu cho khách chưa đăng nhập nhưng không ngăn trích xuất bởi người được phép. Muốn kiểm soát từng câu, giới hạn tốc độ hoặc chấm đáp án kín cần backend Functions/Cloud Run và có thể cần bật billing.
- Các nội dung được đóng gói ở các bản phát hành/commit công khai cũ không thể bị thu hồi chỉ bằng cách xóa file ở nhánh hiện tại. Tệp nhập JSON chỉ dùng tạm trên máy admin; không commit tệp đó.
