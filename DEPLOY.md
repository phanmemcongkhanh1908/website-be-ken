# Triển khai Bé Ken v2.3
1. Giải nén toàn bộ gói và tải các tệp trong thư mục này lên thư mục gốc của GitHub Pages.
2. Cập nhật `config.js` bằng Supabase Project URL và anon/publishable key.
3. Trong Supabase SQL Editor, chạy toàn bộ `supabase-schema-v2.3.sql`.
4. Tạo tài khoản admin trong Authentication > Users và thêm UUID vào `public.admin_users` như hướng dẫn README.
5. Mở trang, đăng nhập CMS, thêm nhạc tại tab **♫ Nhạc nền**.
6. Kiểm tra website qua HTTPS. Không đưa service_role key vào mã nguồn trình duyệt.


Phiên bản 2.4 không yêu cầu thay đổi schema Supabase so với v2.3. Chỉ cần cập nhật các tệp website lên GitHub Pages.
