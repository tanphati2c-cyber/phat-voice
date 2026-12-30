# ngotanphat.com

Static site on GitHub Pages (custom domain in `CNAME`). English at `/en/`, Vietnamese at `/vi/`.

- Text: `src/strings.json` · Credits: `src/data.json` · Metro script and booking email: `src/metro.json`
- After editing anything in `src/`, run `node src/build.mjs` and commit the regenerated `en/index.html` and `vi/index.html`.
- Preview locally: `npx serve .` then open `/en/`.

## Testimonials and marketplace links (`src/data.json`)

- `testimonials`: empty on purpose. The "What producers say" block appears only when this list has entries. Add only real quotes the person has approved for publication, with their name and company:
  `{"quote_vi": "...", "quote_en": "...", "name": "...", "role_vi": "...", "role_en": "...", "company": "..."}`
- `platforms`: a link shows under the contact details only when `"live": true`. Both stay `false` until the profile there matches the site (Upwork: after the 17/12 rewrite is applied; Fiverr: after the gig is published).

## Form xin nhận xét sau job

- Link gửi khách: `https://ngotanphat.com/vi/nhan-xet/` (tiếng Anh: `https://ngotanphat.com/en/review/`).
- Thêm `?p=` để điền sẵn tên dự án, ví dụ `https://ngotanphat.com/vi/nhan-xet/?p=vivo%20Y39%20TVC`.
- Trang không có trên menu, không vào sitemap, có `noindex`.
- Câu trả lời về cùng hộp thư Formspree với form đặt dự án. Tiêu đề thư dạng `Nhận xét · dự án · tên · quyền đăng`.
- Quyền đăng: `full` (kèm tên), `role-only` (giấu tên), `private` (không đăng). Chỉ chép vào `testimonials` trong `src/data.json` những nhận xét `full` hoặc `role-only`. Với `role-only`, để `name` là chức danh và bỏ tên người.
- Nội dung trang nằm ở `src/review.json`, xử lý gửi ở `review.js`.
