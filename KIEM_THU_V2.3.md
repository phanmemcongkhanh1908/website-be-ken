# Kiểm thử phiên bản 2.3 – Nhạc nền

## Đã kiểm tra tĩnh
- [x] Mã nguồn có thành phần điều khiển nhạc nền: bật/tắt, chọn bài, bài trước/sau, âm lượng.
- [x] Lưu lựa chọn bật/tắt và bài đang chọn bằng localStorage trên từng trình duyệt.
- [x] Tự chuyển bài khi audio phát đến cuối.
- [x] Khi video trong trang được phát, nhạc nền tạm dừng.
- [x] CMS có tab quản lý nhạc: tải lên, sửa tiêu đề/nghệ sĩ/thứ tự, ẩn/hiện, xóa.
- [x] SQL có bảng `music_tracks`, RLS đọc công khai chỉ với bài đã xuất bản, thao tác ghi chỉ dành cho admin.
- [x] Bucket Storage bổ sung MIME âm thanh và giới hạn tệp 50 MB.

## Chưa thể xác nhận trong môi trường đóng gói
- [ ] Chưa kết nối dự án Supabase thật để chạy SQL và kiểm tra quyền RLS/Storage.
- [ ] Chưa tải tệp âm thanh thực tế lên để thử phát trên Chrome/Edge/Safari và thiết bị di động.
- [ ] Chưa kiểm tra autoplay trên từng trình duyệt; chính sách autoplay do trình duyệt quyết định. Người dùng cần tương tác lần đầu để phát có tiếng.

## Cách kiểm thử sau triển khai
1. Chạy `supabase-schema-v2.3.sql` trong Supabase SQL Editor.
2. Đăng nhập CMS bằng tài khoản admin đã được cấp trong `admin_users`.
3. Mở tab **♫ Nhạc nền**, tải lên ít nhất hai tệp MP3/M4A có quyền sử dụng.
4. Mở trang ở cửa sổ ẩn danh, kiểm tra bài nhạc được liệt kê và nhấn nút ♫.
5. Thử tắt/bật, chọn bài khác, chuyển bài, chỉnh âm lượng và tải lại trang.
6. Phát video để xác nhận nhạc nền tạm dừng.
7. Dùng tài khoản không phải admin để xác nhận không thể thêm/sửa/xóa danh sách nhạc.

**Lưu ý:** Đây là kiểm tra mã nguồn và cấu trúc gói; chưa phải kiểm thử tích hợp trên Supabase thật.
