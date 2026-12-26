# Báo cáo rà soát lỗi khu vực quản trị

Ngày: 26/12/2026 · Nhánh: `arena/766318eb-on-tap`
Phạm vi: toàn bộ luồng quản trị (môn học, bài học, ngân hàng câu hỏi, báo cáo, người dùng)
và các lỗi "trang nhảy" khi luyện tập / xáo trộn.

---

## 1. Bấm "Tạm đóng / Sửa đáp án / Tạo câu hỏi" mà không thấy gì (lỗi nặng nhất)

**Nguyên nhân gốc:** hiệu ứng mở trang dùng `animejs` với `y: [10, 0]`.
anime.js ghi `transform: translateY(0px)` trực tiếp vào `style` của phần tử và
**không dọn dẹp** sau khi chạy xong. Theo chuẩn CSS, một phần tử có `transform`
khác `none` sẽ trở thành *containing block* cho mọi con `position: fixed`.

Hệ quả: modal `.qa-editor-backdrop { position: fixed; inset: 0 }` không còn neo vào
viewport mà neo vào khối `.question-admin-v2`, tức là:

- modal bị vẽ ở giữa một khối cao vài nghìn px → thường nằm ngoài màn hình;
- backdrop (nền mờ) phủ lên đúng khối đó và nuốt mọi cú bấm;
- người dùng thấy "bấm nút không có phản ứng", đôi khi chỉ thấy màn hình tối đi một nhịp.

Đã kiểm chứng bằng thực nghiệm: sau khi animation kết thúc, `el.style.cssText` còn
`transform: translateY(...)`; nếu animation bị `cancel()` giữa đường thì `opacity`
bị kẹt ở giá trị dở dang (ví dụ `0.06`) khiến cả bảng quản trị gần như vô hình.

**Cách sửa:** thay bằng hook `usePanelEntrance` (GSAP) chỉ animate `opacity` và
`clearProps` sau khi xong — không bao giờ để lại `transform`/`opacity` nội tuyến.

- `src/motion/index.jsx` — thêm `usePanelEntrance`
- `src/App.jsx` — dùng cho `.page-content` và cho các tab của `AdminPage`
- Bỏ hẳn phụ thuộc `animejs` trong `App.jsx`

## 2. `window.confirm` bị chặn → nút Xóa/Tạm đóng luôn "không làm gì"

Trong WebView của Zalo, Messenger, Facebook, TikTok (và một số bản Safari),
`window.confirm()` bị chặn và **luôn trả về `false`**. Toàn bộ nút xóa phụ thuộc
`if (!window.confirm(...)) return;` nên bấm vào là thoát ngay, không có phản hồi.

**Cách sửa:** thêm `src/ui/confirm.jsx` (`ConfirmProvider` + `useConfirm`), hộp thoại
được portal vào `<body>` nên không bị ảnh hưởng bởi transform của phần tử cha.
Đã thay cho: xóa môn, xóa bài, đặt lại tiến độ, xóa email khỏi lịch sử truy cập,
tạm đóng câu hỏi.

## 3. Firestore Rules từ chối cả lần ghi vì gửi kèm trường lạ

`saveQuestion` gửi nguyên object câu hỏi đã trộn (bank + override). 7 câu Hóa học
(`chem-1, chem-13, chem-20, chem-21, chem-71, chem-72, chem-74`) có trường
`explanationFigure`, nhưng Rules của `questionOverrides` dùng
`request.resource.data.keys().hasOnly([...])` **không** có trường này ⇒ toàn bộ
`setDoc` bị `permission-denied`, nên "Tạm đóng"/"Bật lại"/"Lưu" không có tác dụng.

**Cách sửa:** `buildQuestionOverridePayload()` chỉ gửi đúng 17 trường Rules cho phép
(`+ updatedAt`), đồng thời lọc sạch `undefined` (Firestore cũng từ chối field
`undefined`). Đã kiểm thử với cả 524 câu: 0 payload chứa trường bị Rules từ chối.

## 4. Nút bị "đóng băng" vĩnh viễn khi mạng kém

`setDoc`/`updateDoc`/`deleteDoc` chỉ resolve khi máy chủ phản hồi. Trên mạng trường
học hoặc 3G yếu, promise treo vô hạn ⇒ `finally` không chạy ⇒
`disabled={togglingId === question.id}` giữ nút ở trạng thái khóa mãi.

**Cách sửa:** thêm `withTimeout(..., 20s)` cho mọi thao tác ghi của quản trị; khi hết
thời gian thì báo "đã ghi trên thiết bị, chờ máy chủ xác nhận" và mở khóa nút thay vì
treo. Kèm hàm dịch mã lỗi Firestore sang tiếng Việt dễ hiểu (permission-denied,
unauthenticated, unavailable, resource-exhausted, invalid-argument).

## 5. Lỗi chính tả hiển thị ở đầu trang nên "không thấy lỗi"

Thông báo lỗi của thao tác trên câu hỏi chỉ được đặt ở banner đầu trang. Khi đang
xem câu thứ 300, banner nằm ngoài màn hình ⇒ người dùng tưởng nút không chạy.

**Cách sửa:** hiển thị lỗi ngay trong thẻ câu hỏi (`.qa-card-error`) + vẫn giữ banner
tổng hợp. Trạng thái tạm đóng được cập nhật lạc quan (optimistic UI) ngay khi bấm và
tự đồng bộ lại khi Firestore trả dữ liệu thật.

## 6. Xóa môn/bài nhưng vài giây sau lại xuất hiện

`normalizeSubjects` / `normalizeLessons` có khối "nếu thiếu thì thêm lại
`Vật lý làm thêm`, `Tin học`, `lesson-phys-extra`, `lesson-it`". Khối này chạy **cả
trên dữ liệu Firestore**, nên: quản trị viên xóa → vòng đồng bộ kế tiếp thêm lại →
ghi đè lên máy chủ. Đây chính là "xóa không được".

**Cách sửa:** bỏ cơ chế thêm lại, chỉ giữ phần nâng cấp dữ liệu cũ (map theo dấu hiệu
dữ liệu phiên bản trước). Lưu ý: từ nay môn mặc định mới (nếu có) phải được thêm qua
trang quản trị thay vì tự chèn.

## 7. Trang "nhảy" khi chuyển trang / xáo trộn

Ba nguyên nhân cộng dồn:

1. `AnimatePresence mode="wait"` gỡ trang cũ **trước khi** gắn trang mới: trong ~80ms
   tài liệu không còn nội dung, trình duyệt kéo vị trí cuộn về đầu, trang mới hiện ra
   ở chỗ khác ⇒ giật. → Bỏ `AnimatePresence`, chỉ animate lúc vào trang.
2. `scrollbar.js` bật OverlayScrollbars cho `document.body`; khi đó OverlayScrollbars
   đặt `html{overflow:hidden}` và biến `<body>` thành khung cuộn thật, làm
   `window.scrollTo()` / `window.scrollY` **mất tác dụng**. Mọi chỗ "cuộn về đầu trang"
   và "neo lại vị trí câu hỏi" đều sai. → thêm `src/utils/pageScroll.js`
   (`pageScrollTop`, `scrollPageTo`, `scrollPageToTop`) nhận biết đúng khung cuộn.
3. `useQuestionScrollAnchor` tự kéo trang khi khung câu chỉ cần nằm dưới 55% màn hình,
   nên mỗi lần xáo trộn / tự chuyển câu là một lần trang tự cuộn. → nới ngưỡng lên 72%
   (máy tính) và 42% (điện thoại).

## 8. Danh sách 524 câu bị khựng khi gõ tìm / lọc

Mỗi lần render lại bóc HTML của cả 524 câu (`plain(prompt)`) và 524 thẻ đều được vẽ.
**Cách sửa:** tính sẵn `plainPrompt` + `searchIndex` một lần cho mỗi câu (chỉ tính lại
khi override thay đổi) và thêm `content-visibility: auto` cho thẻ câu hỏi.

## 9. Nút "Tạm đóng" chỉ có icon, khó nhận biết

Đổi thành nút có nhãn "Tạm đóng" / "Đang đóng…" (và "Bật lại" / "Đang bật…"), có
trạng thái `disabled` riêng theo từng câu và chặn bấm trùng.

---

## Đã kiểm tra và không thấy vấn đề

- `src/security/antiCheat.js`, `seal.js`: không chặn click (chỉ báo toast khi bị chặn).
- `src/security` + `storage.rules`, `database.rules.json`: quyền ghi đúng như code dùng.
- `src/scrollbar.css`: thanh cuộn OverlayScrollbars có `pointer-events: none`.
- `src/motion/practice.jsx`: các hiệu ứng sóng/xáo trộn đều `clearProps` đúng.
- Vòng lặp `onSnapshot(siteConfig/content)` — chữ ký nội dung ổn định, không lặp ghi.

## Việc cần làm khi phát hành

1. `npm run build` (đã chạy: thành công) và deploy như cũ.
2. Không cần deploy lại Firestore Rules cho thay đổi này.
3. Kiểm tra nhanh trên điện thoại, mở trong Zalo/Messenger: tạo câu hỏi → sửa → tạm
   đóng → bật lại → xóa môn/bài.
