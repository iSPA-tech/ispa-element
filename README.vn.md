# iSPA Element

[English](README.md)

iSPA Element là thư viện component mã nguồn mở cho nhiều nền tảng: Vue 3, Laravel Blade, React, Astro, Svelte, HTML thuần, Shopify, Mendix, React Native và Flutter. Mọi package dùng chung một bộ design token và contract mô tả hành vi, gồm trạng thái, thao tác bàn phím, ARIA và chuyển động. Nhờ vậy, một component trông và hoạt động giống nhau ở mọi nơi.

**Tài liệu:** [element.ispa.tech](https://element.ispa.tech/vi), có tiếng Việt và [tiếng Anh](https://element.ispa.tech/en). Trang của từng component có ví dụ chạy trực tiếp, props, bảng phím và ARIA.

## Chọn package

| Dự án của bạn | Cài đặt | Component | Hướng dẫn |
| --- | --- | --- | --- |
| Vue 3 | `npm install @ispa-tech/element-vue @ispa-tech/element-tokens` | Đủ mọi component | [Vue](https://element.ispa.tech/vi/getting-started/vue) |
| Laravel Blade | `composer require ispa-tech/element-blade` và `npm install @ispa-tech/element-alpine @ispa-tech/element-tokens` | Đủ, trừ chart, hộp thoại confirm và notification | [Blade](https://element.ispa.tech/vi/getting-started/blade) |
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
