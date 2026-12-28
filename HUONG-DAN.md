# Hướng dẫn đưa website lên mạng và tự chỉnh sửa nội dung

Website của TS. Trầm Thị Trạch Oanh có **trang quản trị** tại địa chỉ `/admin`. Sau khi cài đặt một lần theo hướng dẫn này, cô Oanh chỉ cần đăng nhập bằng email và mật khẩu để sửa chữ, thêm ảnh tác phẩm, thêm bài báo… mà không phải động vào mã. Mỗi lần bấm **Xuất bản**, website tự cập nhật sau khoảng 1–2 phút.

Cần hai tài khoản miễn phí:
- **GitHub**: nơi lưu trữ mã nguồn và nội dung website.
- **Netlify**: nơi đưa website lên Internet và quản lý đăng nhập trang quản trị.

Thời gian cài đặt: khoảng 20–30 phút, chỉ làm một lần. Tên nút trên GitHub/Netlify có thể thay đổi đôi chút theo thời gian.

---

## Bước 1 – Đưa mã nguồn lên GitHub

1. Vào https://github.com/signup, tạo tài khoản (nên dùng email công việc).
2. Bấm dấu **+** góc trên bên phải → **New repository**.
   - Repository name: `website-tram-thi-trach-oanh`
   - Chọn **Private** (riêng tư) hoặc Public đều được.
   - Bấm **Create repository**.
3. Giải nén tệp `website-tram-thi-trach-oanh.zip` trên máy.
4. Trong trang repository vừa tạo, bấm liên kết **uploading an existing file**.
5. Mở thư mục đã giải nén, **chọn tất cả** các tệp và thư mục bên trong (admin, assets, content, build.js, netlify.toml…) rồi kéo thả vào trang GitHub. Lưu ý: kéo **nội dung bên trong** thư mục, không kéo chính thư mục ngoài cùng.
6. Kéo xuống dưới, bấm **Commit changes**.

## Bước 2 – Đưa website lên Internet bằng Netlify

1. Vào https://app.netlify.com/signup, chọn **Sign up with GitHub** và cho phép truy cập.
2. Bấm **Add new project** (hoặc *Add new site*) → **Import an existing project** → **GitHub**.
3. Chọn repository `website-tram-thi-trach-oanh`.
4. Netlify tự đọc cấu hình trong tệp `netlify.toml` (lệnh dựng `node build.js`, thư mục `dist`). Không cần sửa gì, bấm **Deploy**.
5. Sau khoảng 1 phút, website có địa chỉ dạng `https://ten-ngau-nhien.netlify.app`. Có thể đổi tên trong **Project configuration → Change project name** (ví dụ `tramthitrachoanh.netlify.app`).

## Bước 3 – Bật đăng nhập cho trang quản trị

1. Trong Netlify, mở website vừa tạo → **Project configuration** → **Identity** → bấm **Enable Identity**.
2. Trong phần **Registration** chọn **Invite only** (chỉ người được mời mới đăng nhập được). Rất quan trọng để người lạ không sửa được website.
3. Kéo xuống **Services → Git Gateway** → bấm **Enable Git Gateway**.
4. Mở thẻ **Identity** (thanh trên cùng của website) → **Invite users** → nhập email của cô Oanh (và người hỗ trợ nếu cần) → **Send**.

## Bước 4 – Cô Oanh nhận lời mời và đặt mật khẩu

1. Mở email từ Netlify, bấm **Accept the invite**.
2. Trang web mở ra với một hộp thoại: nhập mật khẩu mới → **Sign up**.
3. Từ nay đăng nhập tại: `https://<địa-chỉ-website>/admin/`

## Bước 5 – Chỉnh sửa nội dung hằng ngày

1. Vào `/admin/`, đăng nhập.
2. Chọn mục cần sửa ở cột trái: *Trang chủ & thông tin chung*, *Tin mới*, *Giới thiệu*, *Nghiên cứu & Công bố*, *Tác phẩm*, *Giải thưởng*, *Triển lãm*, *Hoạt động & Truyền thông*, *Giảng dạy*, *Liên hệ*.
3. Sửa chữ, bấm **Thêm** để thêm một dòng mới vào danh sách (bài báo, tác phẩm, tin…). Có thể kéo thả để đổi thứ tự.
4. Bấm **Xuất bản → Xuất bản ngay**. Chờ 1–2 phút rồi tải lại website.

**Mẹo:**
- **Ảnh chân dung**: mục *Trang chủ & thông tin chung* → *Ảnh chân dung* → tải ảnh lên. Nên dùng ảnh dọc, rộng khoảng 1200–1600 px, dung lượng dưới 1 MB.
- **Ảnh tác phẩm**: mục *Tác phẩm* → chọn tác phẩm → *Ảnh tác phẩm*. Ảnh hiển thị nguyên tỷ lệ, không bị cắt. Đánh dấu *Hiện ở Trang chủ* để đưa lên phần tác phẩm tiêu biểu.
- **Bài báo**: mục *Nghiên cứu & Công bố* → *Bài báo quốc tế / trong nước* → **Thêm**. Ô *Trích dẫn* viết theo mẫu: `Trầm Thị Trạch Oanh (2025). Tên bài. *Tên tạp chí*, 12(3), 45–60.`. Dấu `*…*` sẽ thành chữ nghiêng. Ô *DOI* dán đường dẫn `https://doi.org/...`.
- Trong các ô văn bản dài: để **một dòng trống** giữa hai đoạn; `**chữ**` thành chữ đậm; `[chữ](https://link)` thành liên kết.
- Ô nào để trống thì website tự hiển thị “Đang cập nhật”.

## Bước 6 – Tên miền riêng và Google (khi sẵn sàng)

1. Mua tên miền (ví dụ `.vn` hoặc `.com`) tại một nhà đăng ký tên miền.
2. Netlify → **Domain management** → **Add a domain** → làm theo hướng dẫn trỏ DNS. Netlify tự cấp HTTPS miễn phí.
3. Trong `/admin/` → *Trang chủ & thông tin chung* → ô **Địa chỉ website** → nhập tên miền mới (ví dụ `https://ten-mien.vn`) → Xuất bản.
4. Đăng ký website tại Google Search Console (https://search.google.com/search-console), xác minh tên miền, rồi gửi sơ đồ trang `https://ten-mien.vn/sitemap.xml`.
5. Điền đường dẫn ORCID, Google Scholar trong mục *Liên hệ*: các liên kết này giúp Google và công cụ AI nhận diện đúng hồ sơ học thuật.

---

## Khi cần hỗ trợ

- Website không cập nhật sau khi Xuất bản: vào Netlify → **Deploys** để xem lần dựng gần nhất có báo lỗi không.
- Quên mật khẩu: tại `/admin/` chọn **Forgot password?**.
- Muốn đổi bố cục, màu sắc hoặc thêm mục mới: phần này cần sửa mã (`build.js`, `assets/css/style.css`, `admin/config.yml`), hãy nhờ người hỗ trợ kỹ thuật.

## Tiếng Anh và ẩn tác phẩm

- Website có hai ngôn ngữ: tiếng Việt ở địa chỉ chính, tiếng Anh ở `/en/`. Nút **VI | EN** ở góc trên bên phải để chuyển.
- Trong trang quản trị, mỗi ô có thêm một ô cùng tên ghi **(English)**. Sửa ô tiếng Việt thì nhớ sửa luôn ô English. Nếu để trống ô English, trang tiếng Anh tạm hiện nội dung tiếng Việt.
- Tên tác phẩm và tên bài báo luôn giữ nguyên tiếng Việt; ô dịch tiếng Anh chỉ hiện thêm trong ngoặc.
- Bài sinh viên: vào mục *Bài sinh viên (trang trưng bày)* → *Thêm học phần* → ghi tên học phần **đúng y như** ở mục *Học phần giảng dạy* → tải ảnh bài lên (ghi tên bài, tên sinh viên, chất liệu, năm). Khi đã có ảnh, trang "Bài sinh viên" tự hiện và học phần đó trên trang Giảng dạy có nút "Xem bài sinh viên". Nếu muốn dẫn ra trang ngoài (Drive, Facebook…), dán link vào ô "Link xem bài sinh viên" của học phần.
- Thứ tự trên trang Hoạt động và Giảng dạy: các phần có hình ảnh hiện trước, phần chỉ có chữ xếp sau và tự sắp theo mốc thời gian (mới nhất lên đầu). Trong mỗi danh sách ảnh, ảnh nằm trên cùng sẽ hiện trước, nên kéo ảnh quan trọng lên đầu.
- Tác phẩm chưa có ảnh: bật **Ẩn khỏi website (tạm thời)**. Tác phẩm không bị xóa; khi có ảnh, tải ảnh lên rồi tắt ô này để hiện lại.
