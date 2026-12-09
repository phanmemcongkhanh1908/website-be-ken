# KIỂM THỬ & NGHIỆM THU — BÉ KEN 2.2

## A. Kiểm thử tĩnh
- [ ] `node --check app.js` không báo lỗi.
- [ ] `python -m json.tool manifest.webmanifest` hợp lệ.
- [ ] Mở `index.html` qua HTTP(S), không mở bằng `file://`.
- [ ] Trình duyệt tải được `styles.css`, `config.js`, `app.js`, `sw.js`.
- [ ] ZIP kiểm tra bằng `unzip -t` không lỗi CRC.

## B. Supabase / quyền
- [ ] Chạy `supabase-schema-v2.2.sql` không lỗi.
- [ ] Tạo user Auth và thêm UUID vào `admin_users`.
- [ ] Admin hợp lệ đăng nhập được.
- [ ] User Auth không nằm trong `admin_users` không được thao tác CMS.
- [ ] Người chưa đăng nhập chỉ đọc được media đã xuất bản.
- [ ] Không có `service_role` key trong source frontend.

## C. Timeline
- [ ] Upload tối thiểu 5 ảnh, số thứ tự lần lượt 50, 10, 40, 20, 30.
- [ ] Nhập ngày, tên, nhãn và chú thích khác nhau.
- [ ] Timeline hiển thị theo `sort_order` tăng dần.
- [ ] Ảnh không bật `show_timeline` không xuất hiện trên timeline.
- [ ] Ảnh chưa xuất bản không xuất hiện công khai.
- [ ] Sửa thứ tự và ngày; tải lại trang, xác nhận dữ liệu vẫn đúng.
- [ ] Mở trên thiết bị/trình duyệt khác, xác nhận dữ liệu đọc từ Supabase.

## D. Video và Storage
- [ ] Upload ít nhất 2 video hợp lệ; cả hai hiển thị và phát được.
- [ ] File quá giới hạn bị từ chối.
- [ ] Thử upload MIME không nằm trong allowlist; Storage từ chối.
- [ ] Ẩn/xuất bản lại một video.
- [ ] Xóa file thử nghiệm; xác nhận object Storage và metadata đều bị xóa.
- [ ] Thử lỗi metadata insert; ứng dụng cố gắng dọn object vừa upload.
- [ ] Tải backup JSON; xác nhận có metadata và timestamp export.

## E. Thổi nến
- [ ] Tải trang: ngọn nến tắt, hai nút thổi/chạm bị khóa.
- [ ] Nhấn Thắp nến: lửa bật, hai lựa chọn tắt nến được mở.
- [ ] Trên HTTPS, cấp quyền micro và thổi gần micro: kiểm tra tắt lửa, khói, pháo giấy, lời chúc.
- [ ] Không thổi trong thời gian chờ: hệ thống báo chưa nhận diện, mở phương án chạm.
- [ ] Từ chối quyền micro: có thông báo và phương án chạm.
- [ ] Trình duyệt không hỗ trợ micro: phương án chạm hoạt động.
- [ ] Sau khi kết thúc, track micro được dừng; không có âm thanh gửi lên Supabase.

## F. PWA / responsive
- [ ] Kiểm tra giao diện điện thoại, tablet, desktop.
- [ ] Service worker đăng ký trên HTTPS.
- [ ] Sau lần tải đầu, shell giao diện còn mở được khi offline.
- [ ] Xác nhận dữ liệu cloud/media chưa cache có thể không hiển thị offline.

## G. Phạm vi kiểm thử và nghiệm thu
Các bài kiểm thử A có thể thực hiện cục bộ. Các mục B–F cần project Supabase, trình duyệt, thiết bị và quyền micro thật. Không ghi “đạt” cho kiểm thử tích hợp nếu chưa chạy trên project thật. Độ nhạy micro phụ thuộc phần cứng/môi trường; nút chạm là đường thay thế được thiết kế có chủ đích.
