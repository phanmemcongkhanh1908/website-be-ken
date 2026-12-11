# Báo cáo kiểm thử Bé Ken v2.5

## Đã kiểm tra tĩnh trong gói mã nguồn
- JavaScript parse bằng Node.js.
- HTML có đủ vùng hero slider, gallery mode selector và lightbox.
- CSS có layout Grid/List/Thumb/Masonry, popup, responsive và reduced-motion.
- SQL có bảng `hero_slides` cùng RLS select công khai cho slide active và thao tác ghi dành cho admin.
- ZIP được kiểm tra CRC và danh sách tệp.

## Cần kiểm thử sau khi triển khai với Supabase thật
- Chạy `supabase-schema-v2.5.sql` và xác nhận bảng `hero_slides`.
- Tải ảnh lên thư viện, thêm ảnh vào banner, ẩn/hiện, sắp xếp và xóa slide.
- Kiểm tra RLS bằng tài khoản admin và phiên khách.
- Kiểm tra Lightbox với ảnh lớn, video MP4 và thao tác cảm ứng trên iOS/Android.
- Autoplay có âm thanh phụ thuộc chính sách trình duyệt; cần thử trên Chrome, Edge, Safari.
- Kiểm tra dữ liệu hiện có v2.4 không bị thay đổi.

## Giới hạn xác nhận
Không có thông tin đăng nhập Supabase của người dùng trong môi trường build; do đó chưa thực hiện kiểm thử end-to-end trên project Supabase hoặc thiết bị di động thật.
