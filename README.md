# Website hồ sơ cá nhân – TS. Trầm Thị Trạch Oanh

Website tĩnh có trang quản trị nội dung (Decap CMS) tại `/admin`.
**Người dùng không chuyên: đọc `HUONG-DAN.md`.**

## Cấu trúc
- `content/*.json` – toàn bộ nội dung (trang quản trị chỉnh sửa các tệp này).
- `build.js` – đọc `content/` và sinh 7 trang HTML vào `dist/` (Node ≥ 18, không cần thư viện).
- `assets/` – CSS, JS, ảnh. Ảnh tải lên từ trang quản trị nằm ở `assets/img/uploads/`.
- `admin/` – Decap CMS 3.18.0 (`index.html`) và cấu hình biểu mẫu tiếng Việt (`config.yml`).
- `netlify.toml` – lệnh dựng cho Netlify.

## Chạy thử trên máy
```
node build.js
```
Mở `dist/index.html` bằng trình duyệt. Để thử trang quản trị trên máy, chạy `npx decap-server` rồi thêm `local_backend: true` vào `admin/config.yml` (nhớ xoá trước khi đưa lên).

## Lưu ý
- Đăng nhập dùng Netlify Identity + Git Gateway. Nếu sau này không dùng Netlify, có thể đổi `backend` trong `admin/config.yml` sang `github` (người sửa cần tài khoản GitHub).
- Thêm trường mới: khai báo trong `admin/config.yml` và dùng trong `build.js`.

## Bilingual
`node build.js` writes Vietnamese to `dist/` and English to `dist/en/`. Any content field `x` may have a sibling `x_en`; empty `_en` falls back to Vietnamese. Lists of `{vi, en}` items use `en`. Works and press items use `title_en` as a translation shown in parentheses after the original title. Works with `hidden: true` are left out of the build.
