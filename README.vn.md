# iSPA Element

[English](README.md)

iSPA Element là thư viện component mã nguồn mở cho nhiều nền tảng: Vue 3, Laravel Blade, React, Astro, Svelte, HTML thuần, Shopify, Mendix, React Native và Flutter. Mọi package dùng chung một bộ design token và contract mô tả hành vi, gồm trạng thái, thao tác bàn phím, ARIA và chuyển động. Nhờ vậy, một component trông và hoạt động giống nhau ở mọi nơi.

**Tài liệu:** [element.ispa.tech](https://element.ispa.tech/vi), có tiếng Việt và [tiếng Anh](https://element.ispa.tech/en). Trang của từng component có ví dụ chạy trực tiếp, props, bảng phím và ARIA.

<p>
  <img src="examples/vue-admin-list/screenshots/list-desktop-vi.png" alt="Màn hình danh sách quản trị dựng bằng iSPA Element: thanh lọc, bảng người dùng có nhãn trạng thái và phân trang" width="72%">
  <img src="examples/vue-admin-list/screenshots/edit-mobile-vi.png" alt="Form chỉnh sửa của cùng màn hình trên điện thoại rộng 360px" width="20%">
</p>

**Bản demo:** [examples-element.ispa.tech/demo/admin-list](https://examples-element.ispa.tech/demo/admin-list/?lang=vi)

Màn hình trên là [`examples/vue-admin-list`](examples/vue-admin-list): bộ lọc, danh sách, form chỉnh sửa, xử lý khi yêu cầu chậm hoặc lỗi, có tiếng Anh và tiếng Việt, hiển thị tốt đến màn hình rộng 360px. Ví dụ dùng các package đã phát hành và không cần backend.

## Chạy thử

Chạy ví dụ mà không cần clone cả kho mã (Node 22.12 trở lên):

```sh
npx degit iSPA-tech/ispa-element/examples/vue-admin-list my-admin
cd my-admin
npm install
npm run dev
```

Thêm `?lang=vi` vào địa chỉ để xem bản tiếng Việt.

Hoặc thêm thư viện vào một dự án Vue 3 đã có Tailwind CSS 4:

```sh
npm install @ispa-tech/element-vue @ispa-tech/element-tokens
```

```css
/* main.css */
@import "tailwindcss";
@import "@ispa-tech/element-tokens";
@import "@ispa-tech/element-tokens/dark-variant.css";
@source "../node_modules/@ispa-tech/element-vue/dist";
```

```vue
<script setup lang="ts">
import { IButton, IInput } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const name = ref('')
</script>

<template>
  <IInput v-model="name" placeholder="Nhập họ tên" />
  <IButton variant="primary">Lưu</IButton>
</template>
```

Import component theo tên giúp bundle nhỏ. `app.use(IspaElement)` đăng ký toàn bộ component trong một lần; [hướng dẫn cho Vue](packages/vue/README.md) trình bày cả hai cách kèm kích thước đã đo. Hướng dẫn cho các framework khác nằm trong bảng bên dưới.

## Vì sao chọn iSPA Element

- **Giao diện và hành vi giống nhau trên mọi nền tảng.** Vue, Blade, React, Svelte, Astro, HTML thuần, Shopify, React Native và Flutter dùng chung design token và một contract cho từng component, gồm trạng thái, thao tác bàn phím, ARIA và chuyển động.
- **Được kiểm thử theo chính các contract đó.** Trước mỗi bản phát hành, mọi adapter web chạy cùng một bộ kiểm tra trên trình duyệt về bàn phím, focus, khả năng truy cập và hiển thị.
- **Ưu tiên màn hình quản trị.** Bảng, form, bộ lọc, hộp thoại và thông báo là nhóm component được đầu tư nhiều nhất, ở kích thước mà trang quản trị thực tế sử dụng.
- **Ví dụ chạy được.** Trang của từng component trong tài liệu có ví dụ chạy trực tiếp, và các ví dụ trong kho mã này cài package đã phát hành.
- **Tài liệu tiếng Anh và tiếng Việt, giấy phép MIT.**

## Chọn package

| Dự án của bạn | Cài đặt | Component | Hướng dẫn |
| --- | --- | --- | --- |
| Vue 3 | `npm install @ispa-tech/element-vue @ispa-tech/element-tokens` | Đủ mọi component | [Vue](https://element.ispa.tech/vi/getting-started/vue) |
| Laravel Blade | `composer require ispa-tech/element-blade` và `npm install alpinejs @ispa-tech/element-alpine @ispa-tech/element-tokens` | Đủ, trừ chart, hộp thoại confirm và notification | [Blade](https://element.ispa.tech/vi/getting-started/blade) |
| React, Next.js | `npm install @ispa-tech/element-react @ispa-tech/element-css` | Hơn 60 component thường dùng nhất | [React](https://element.ispa.tech/vi/getting-started/react) |
| Trang không dùng framework | `npm install @ispa-tech/element-html`, hoặc nạp hai file từ CDN | Hơn 60 component thường dùng nhất | [HTML thuần](https://element.ispa.tech/vi/getting-started/html) |
| Astro | `npm install @ispa-tech/element-astro` | Hơn 60 component thường dùng nhất | [Astro](https://element.ispa.tech/vi/getting-started/astro) |
| Svelte 5, SvelteKit | `npm install @ispa-tech/element-svelte` | Hơn 60 component thường dùng nhất | [Svelte](https://element.ispa.tech/vi/getting-started/svelte) |
| Shopify | Theme app extension, là file zip trong mục [releases](https://github.com/iSPA-tech/ispa-element/releases) | 26 block | [Shopify](https://element.ispa.tech/vi/getting-started/shopify) |
| Mendix | Widget trong repository [element-mendix-widget](https://github.com/iSPA-tech/element-mendix-widget) | 47 widget | [Mendix](https://element.ispa.tech/vi/getting-started/mendix) |

Chỉ component Vue và Blade cần Tailwind CSS. Các package còn lại có sẵn CSS đã dựng.

### Ứng dụng di động

| Dự án của bạn | Cài đặt | Component | Hướng dẫn |
| --- | --- | --- | --- |
| React Native, Expo | `npm install @ispa-tech/element-react-native react-native-svg react-native-safe-area-context` | Hơn 60, cùng danh sách với bản React | [React Native](packages/react-native/README.md) |
| Flutter | `flutter pub add ispa_element` | Hơn 60, cùng danh sách với bản React | [Flutter](packages/flutter/README.md) |

Đây là component native; sheet, hộp thoại và vùng chạm được làm riêng cho điện thoại. Ứng dụng Ionic hoặc Capacitor dùng các package web ở trên.

Mọi package có cùng số phiên bản dạng `YYYY.M.N`, gồm năm, tháng và thứ tự bản phát hành trong tháng. Hãy cập nhật chúng cùng lúc.

## Bản 0.x

Package `ispa-element` 0.x dành cho Vue 3 là thế hệ trước của thư viện, được giữ ở nhánh `legacy/0.x`. Dự án mới nên dùng các package trong bảng trên.

## Đóng góp

Cách cài đặt và quy tắc phát triển nằm trong [CONTRIBUTING.md](CONTRIBUTING.md).

## Ghi công

Các dự án mà thư viện này lấy ý tưởng hoặc sử dụng mã nguồn được liệt kê trong [CREDITS.md](CREDITS.md).

## Giấy phép

MIT
