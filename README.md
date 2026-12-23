# Gia Phả Dòng Họ

Web app gia phả phong cách cổ phong. Có cây gia phả trên nền Phả Đồ, đời và trưởng họ tự tính, xưng hô, ngày giỗ âm lịch và nhiều vợ. Mỗi người có album ảnh và tiểu sử. App có bản đồ 34 tỉnh, thành mới kèm ranh giới xã, phường, và in được bản 8K.

## Cấu trúc

```
index.html      app (một file)
shim.js         lớp kết nối: dữ liệu, ảnh, AI, tải file
api/            hàm máy chủ Vercel
  db.js         đọc/ghi dữ liệu (Upstash Redis)
  upload.js     tải ảnh lên (Vercel Blob)
  blob.js       trả ảnh tại /_blob/<id>, xóa ảnh
  ai.js         AI lọc tiểu sử (Google Gemini API)
  auth.js       kiểm tra mật khẩu sửa
bg/ f/ map/     nền Phả Đồ, font thư pháp, ranh giới hành chính
```

Ai có link cũng **xem** được. Muốn **thêm, sửa, xóa, tải ảnh hay dùng AI** thì phải bấm "Đăng nhập để sửa" ở góc dưới bên trái và nhập mật khẩu.

## Đưa lên GitHub

```bash
cd gia-pha
git init && git add . && git commit -m "Gia phả"
git branch -M main
git remote add origin https://github.com/<tai-khoan>/gia-pha.git
git push -u origin main
```

## Triển khai lên Vercel

1. Vào vercel.com, bấm **Add New → Project**, rồi chọn repo `gia-pha`. Framework Preset để **Other**, không cần lệnh build. Bấm **Deploy**.
2. Trong project, vào tab **Storage**:
   - **Create → Upstash (Redis)** rồi nối vào project. Bước này tự thêm `KV_REST_API_URL` và `KV_REST_API_TOKEN`.
   - **Create → Blob** rồi nối vào project. Bước này tự thêm `BLOB_READ_WRITE_TOKEN`.
3. Vào **Settings → Environment Variables** và thêm:
   | Tên | Giá trị |
   |---|---|
   | `EDIT_PASSWORD` | mật khẩu để sửa gia phả (bắt buộc nên đặt) |
   | `GEMINI_API_KEY` | khóa Gemini API, lấy miễn phí tại aistudio.google.com/apikey; chỉ cần nếu muốn dùng nút AI lọc |
   | `GEMINI_MODEL` | tùy chọn, mặc định `gemini-3.5-flash-lite`; muốn chính xác hơn thì đặt `gemini-3.6-flash` |
4. Vào **Deployments**, bấm **Redeploy** để các biến mới có hiệu lực.

Nếu không đặt `EDIT_PASSWORD` thì ai có link cũng sửa được.

## Chạy không có máy chủ

Mở `index.html` qua bất kỳ web tĩnh nào, ví dụ GitHub Pages hoặc `npx serve`. Khi đó dữ liệu chỉ lưu trong trình duyệt đang dùng, không tải ảnh lên được và không có AI.

## Nhiều dòng họ trên cùng một Upstash

Đặt `GP_KEY` khác nhau cho mỗi project, ví dụ `giapha-nguyendinh`.
