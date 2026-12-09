# KIỂM THỬ PHIÊN BẢN 2.4

## Thay đổi
1. Tách rõ ý nghĩa các tab Timeline, Video, Toàn bộ media và Nhạc nền.
2. Timeline chỉ nhận ảnh; Video chỉ nhận video; thư viện media nhận cả ảnh và video.
3. Bổ sung chọn nhiều tệp và kéo thả nhiều tệp cho media và nhạc nền.
4. Tải tuần tự từng tệp, báo số lượng thành công và lỗi theo tên tệp; nếu metadata không lưu được thì xóa file vừa tải khỏi Storage.
5. Tên từng tệp khi tải hàng loạt lấy từ tên file; khi chỉ tải một tệp, tiêu đề nhập tay được ưu tiên.

## Kiểm tra tĩnh
- Kiểm tra cú pháp JavaScript bằng Node.js.
- Kiểm tra cấu trúc ZIP và sự hiện diện các tệp cần thiết.
- Kiểm tra các input file có thuộc tính multiple và drop handlers.

## Chưa kiểm thử
- Chưa đăng nhập vào Supabase thực tế.
- Chưa tải tệp lên project Supabase của người dùng.
- Chưa kiểm thử trên thiết bị di động/trình duyệt thực tế.
- Kéo thả sắp xếp danh sách là thao tác desktop; trên điện thoại có thể dùng trường số thứ tự trong chức năng Sửa.
