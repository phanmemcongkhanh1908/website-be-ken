# Triển khai Bé Ken v2.5
1. Sao lưu repository và cấu hình `config.js`.
2. Giải nén ZIP, chép toàn bộ nội dung thư mục website vào thư mục gốc repository GitHub Pages.
3. Giữ nguyên `config.js` đã cấu hình; không đưa service_role/secret key vào frontend.
4. Mở Supabase SQL Editor, chạy `supabase-schema-v2.5.sql`. Script dùng `create table if not exists` và thêm bảng `hero_slides`, không xóa dữ liệu hiện hữu.
5. Commit/push lên nhánh `main`, chờ GitHub Pages deploy.
6. Mở trang bằng Ctrl+Shift+R; tải ảnh vào Toàn bộ media, sau đó vào Banner trang chủ để chọn ảnh.
7. Kiểm tra Lightbox, 4 chế độ album, video, nhạc và quyền quản trị.
