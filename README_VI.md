# BÉ KEN — WEBSITE & CMS 2.5

## 1. Thành phần
- Website responsive, tiếng Việt, timeline 365 ngày, album ảnh, nhiều video.
- CMS tích hợp trong website, đăng nhập Supabase Auth và kiểm tra `admin_users`.
- Upload media lên Supabase Storage; metadata lưu PostgreSQL.
- Timeline công khai chỉ hiển thị ảnh được xuất bản và bật `show_timeline`, sắp xếp `sort_order ASC`, tiếp theo `milestone_date`, `created_at`.
- Thắp nến, phát hiện tiếng thổi qua micro bằng Web Audio API; có nút chạm thay thế.
- PWA cache vỏ website và tài nguyên tĩnh cơ bản.

## 2. Cấu hình Supabase
1. Tạo project tại https://supabase.com/.
2. Mở SQL Editor, chạy toàn bộ `supabase-schema-v2.5.sql`.
3. Authentication → Users → Add user, tạo tài khoản gia đình.
4. Sao chép UUID của user, chạy:
   ```sql
   insert into public.admin_users(user_id)
   values ('UUID-TAI-KHOAN-AUTH');
   ```
5. Mở `config.js`, thay `supabaseUrl` và `supabaseAnonKey` bằng Project URL và anon/publishable key.
6. Không bao giờ đặt `service_role` key trong `config.js` hoặc bất kỳ mã frontend nào.
7. Đảm bảo project Storage bucket `ken-media` được tạo bởi SQL; giới hạn upload mặc định 50 MB/video.

## 3. Chạy thử và triển khai
- Có thể chạy local bằng một static HTTP server, ví dụ `python -m http.server 8080`, sau đó mở `http://localhost:8080`.
- Để micro hoạt động trên thiết bị thật, website phải chạy qua HTTPS (localhost được trình duyệt xem là secure context).
- Đưa toàn bộ thư mục lên GitHub repository, bật GitHub Pages (Settings → Pages → Deploy from branch).
- Có thể dùng Netlify/Vercel static hosting; không cần backend riêng ngoài Supabase.
- Sau khi deploy, mở website và kiểm tra đăng nhập CMS, upload, hiển thị trên thiết bị khác.

## 4. Quản lý timeline
1. Chọn Quản trị gia đình → đăng nhập.
2. Chọn file ảnh, nhập tên, số thứ tự, ngày dấu mốc, nhãn và chú thích.
3. Đánh dấu “Đưa ảnh vào timeline” và “Xuất bản công khai”.
4. Nhấn Tải lên và lưu. CMS upload object lên Storage rồi insert metadata.
5. Nếu insert metadata lỗi, ứng dụng cố gắng xóa object vừa upload để tránh file mồ côi.
6. Dùng nút Sửa để thay tiêu đề, chú thích, thứ tự và ngày. Dùng Ẩn/Xuất bản để điều khiển nội dung công khai.

`sort_order` là thứ tự chính. Ví dụ 10, 20, 30… giúp dễ chèn thêm ảnh giữa các mốc. Ngày chỉ là tiêu chí phụ khi trùng thứ tự.

## 5. Quản lý video và backup
- Chọn tab Video hoặc Toàn bộ media, upload file MP4/WebM/MOV được bucket cho phép.
- Nhiều video được hiển thị thành các thẻ video độc lập.
- Nút Xuất backup metadata JSON tải xuống danh sách metadata hiện có; đây không phải backup nội dung file. Muốn backup file ảnh/video, tải riêng từ Supabase Storage.

## 6. Tính năng thổi nến
- Trạng thái ban đầu: nến tắt.
- Nhấn Thắp nến: bật ngọn lửa.
- Nhấn Thổi nến bằng micro: trình duyệt xin quyền micro. Người dùng thổi gần micro; bộ dò RMS kiểm tra tín hiệu âm thanh vượt ngưỡng trong một khoảng liên tục. Khi phát hiện, ứng dụng dừng micro, tắt lửa, chạy khói/pháo giấy và thông điệp chúc mừng.
- Nếu không hỗ trợ, từ chối quyền, hoặc không phát hiện được tiếng thổi trong 12 giây, nút Tắt nến bằng chạm được mở để thay thế.
- Đây là nhận diện âm thanh thổi dựa trên ngưỡng, không phải cảm biến luồng khí chuyên dụng. Môi trường ồn, micro và thiết lập khử ồn có thể ảnh hưởng độ nhạy. Người dùng có thể dùng thao tác chạm thay thế.
- Không lưu hoặc gửi âm thanh micro lên máy chủ.

## 7. Offline/PWA
Service worker cache vỏ giao diện và tệp tĩnh. Dữ liệu Supabase và media cloud cần Internet; nội dung mới không được đảm bảo khả dụng offline nếu chưa từng tải về. Đây là offline shell, không phải bản sao offline đầy đủ của toàn bộ thư viện media.

## 8. Bảo mật và giới hạn
- Bucket public read vì website công khai cần tải media; không dùng bucket này cho dữ liệu riêng tư.
- Ghi/sửa/xóa yêu cầu tài khoản Auth nằm trong `admin_users`, được kiểm soát bằng RLS.
- Anon key là public key, quyền thực tế phải được giới hạn bằng RLS.
- Không bật đăng ký tài khoản công khai nếu không cần.
- Quota Supabase, giới hạn dung lượng và băng thông phụ thuộc gói hiện hành; kiểm tra trang Billing/Usage của project.
- Xóa media: mã nguồn xóa object Storage trước rồi xóa metadata. Nếu xóa object lỗi, metadata được giữ lại để tránh mất liên kết.
- Đổi `config.js` sau mỗi lần cập nhật cấu hình; không commit mật khẩu admin vào repository.


## Nhạc nền website (v2.3)
- Quản trị viên đăng nhập CMS, chọn tab **♫ Nhạc nền** để tải MP3/M4A/OGG/WAV/AAC, đặt tên, nghệ sĩ, thứ tự phát và trạng thái công khai/ẩn. Có thể sửa thông tin, ẩn/hiện hoặc xóa bài nhạc.
- Người xem dùng thanh điều khiển cố định ở góc dưới: bật/tắt, chọn bài, chuyển bài trước/sau và chỉnh âm lượng. Khi hết bài, danh sách tự chuyển bài tiếp theo.
- Website ghi nhớ lựa chọn bật/tắt và bài đang chọn trên trình duyệt của người xem.
- Website thử autoplay ở âm lượng 10% mỗi lần mở trang, trừ khi người xem đã chủ động tắt nhạc. Nếu trình duyệt chặn autoplay có tiếng, trang sẽ thử phát lại sau tương tác đầu tiên; người xem luôn có thể bật bằng nút ♫.
- Khi người xem phát video trong trang, nhạc nền tạm dừng để tránh chồng âm.
- Chạy `supabase-schema-v2.3.sql` trong Supabase SQL Editor để tạo bảng danh sách nhạc và cập nhật MIME cho bucket `ken-media`.
- Chỉ tải lên tệp nhạc mà gia đình có quyền sử dụng/phát công khai.


## Cập nhật phiên bản 2.4 – Quản trị media và tải nhiều tệp

- Tab **Timeline 365 ngày** chỉ nhận ảnh và tự đưa ảnh mới vào hành trình.
- Tab **Video** chỉ nhận video.
- Tab **Toàn bộ media** là thư viện tổng hợp ảnh/video; ảnh chỉ xuất hiện trên timeline nếu bật tùy chọn.
- Tab **Nhạc nền** quản lý riêng danh sách bài hát.
- Các mục tải lên hỗ trợ chọn nhiều tệp cùng lúc hoặc kéo thả nhiều tệp.
- Khi tải nhiều tệp, tiêu đề mặc định lấy từ tên tệp; ngày/nhãn/chú thích áp dụng chung theo biểu mẫu (chú thích chỉ áp dụng nếu tải một tệp).
- Thứ tự phát/hiển thị tăng theo bước 10 từ số thứ tự bắt đầu.


## Tính năng mới v2.5
- Album hỗ trợ Grid, List, Thumb và Masonry; lựa chọn được lưu trong trình duyệt.
- Nhấn ảnh để mở Lightbox; hỗ trợ ảnh/video, điều hướng bằng nút và phím mũi tên, ESC để đóng, vuốt trên điện thoại và zoom ảnh.
- Trình chiếu album với hiệu ứng Fade, Slide, Zoom hoặc Wipe được chọn ngẫu nhiên khi bắt đầu.
- Banner trang chủ dùng ảnh từ thư viện media; quản trị thêm, ẩn/hiện, đổi thứ tự và xóa slide trong tab Banner trang chủ.
- Nhạc nền thử autoplay khi mở trang ở âm lượng mặc định 10%; nếu trình duyệt chặn, nhạc được thử lại sau tương tác đầu tiên. Người dùng có thể tắt nhạc; lựa chọn tắt được lưu.

## Cập nhật Supabase v2.5
Chạy `supabase-schema-v2.5.sql` trong SQL Editor. File này giữ lại các bảng và chính sách v2.3/v2.4, đồng thời tạo bảng `hero_slides`. Không xóa hoặc tạo lại bảng `media_assets`, `music_tracks` hay `admin_users`.
Banner chỉ tham chiếu ảnh đã công khai trong thư viện media. Trước tiên tải ảnh lên tab Toàn bộ media, sau đó chọn ảnh trong tab Banner trang chủ.

## Autoplay và giới hạn trình duyệt
Website tự thử phát nhạc với âm lượng 10%. Trình duyệt có thể chặn autoplay có âm thanh; khi đó người xem cần tương tác lần đầu. Đây là giới hạn chính sách trình duyệt, không thể khắc phục bằng mã website.
