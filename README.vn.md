# iSPA Element

[English](README.md)

iSPA Element là thư viện component mã nguồn mở cho nhiều nền tảng: Vue 3, Laravel Blade, React, Astro, Svelte, HTML thuần, Shopify, Mendix, React Native và Flutter. Mọi package dùng chung một bộ design token và contract mô tả hành vi, gồm trạng thái, thao tác bàn phím, ARIA và chuyển động. Nhờ vậy, một component trông và hoạt động giống nhau ở mọi nơi.

**Tài liệu:** [element.ispa.tech](https://element.ispa.tech/vi), có tiếng Việt, [tiếng Anh](https://element.ispa.tech/en) và [tiếng Tây Ban Nha](https://element.ispa.tech/es). Trang của từng component có ví dụ chạy trực tiếp, props, bảng phím và ARIA.

<p>
  <img src="examples/vue-admin-list/screenshots/list-desktop-vi.png" alt="Màn hình danh sách quản trị dựng bằng iSPA Element: thanh lọc, bảng người dùng có nhãn trạng thái và phân trang" width="72%">
  <img src="examples/vue-admin-list/screenshots/edit-mobile-vi.png" alt="Form chỉnh sửa của cùng màn hình trên điện thoại rộng 360px" width="20%">
</p>

**Bản demo:** [examples-element.ispa.tech/demo/admin-list](https://examples-element.ispa.tech/demo/admin-list/?lang=vi)

Màn hình trên là [`examples/vue-admin-list`](examples/vue-admin-list): bộ lọc, danh sách, form chỉnh sửa, xử lý khi yêu cầu chậm hoặc lỗi, có tiếng Anh và tiếng Việt, hiển thị tốt đến màn hình rộng 360px. Ví dụ dùng các package đã phát hành và không cần backend.

## Bắt đầu một ứng dụng mới

Kho [`iSPA-tech/element-starters`](https://github.com/iSPA-tech/element-starters) có sẵn một ứng dụng nhỏ nhưng đầy đủ cho từng nền tảng Vue, React và Laravel Blade: menu, danh sách có tìm kiếm và phân trang, form trong hộp thoại, kiểm tra dữ liệu nhập, trạng thái đang tải và lỗi, giao diện sáng và tối. Bạn chỉ cần sao chép thư mục phù hợp:

```sh
npx degit iSPA-tech/element-starters/vue my-app            # hoặc .../react, hoặc .../laravel-blade
```

## Xem các ứng dụng lớn hơn

| Ứng dụng | Nền tảng | Nội dung |
| --- | --- | --- |
| [Quản lý thư viện](examples/library-management) ([bản chạy thử](https://element.ispa.tech/showcase/library)) | Vue | Mượn và trả sách: tìm kiếm trên máy chủ, hộp thoại, ngày tháng, quy tắc nghiệp vụ |
| [Quản lý dự án và công việc](examples/project-tasks) | React | Danh sách và bảng công việc, bộ lọc lưu trong địa chỉ trang, hoàn tác |
| [Đăng ký khóa học](examples/course-registration) | Laravel Blade, Alpine | Chỗ học và danh sách chờ, quy tắc được kiểm tra trên máy chủ trong transaction |

Dữ liệu trong các ứng dụng này đều là dữ liệu giả lập.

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
- **Tài liệu tiếng Anh, tiếng Việt và tiếng Tây Ban Nha, giấy phép MIT.**

## Chọn package

| Dự án của bạn | Cài đặt | Component | Hướng dẫn |
| --- | --- | --- | --- |
| Vue 3 | `npm install @ispa-tech/element-vue @ispa-tech/element-tokens` | Đủ mọi component | [Vue](https://element.ispa.tech/vi/getting-started/vue) |
| Laravel Blade | `composer require ispa-tech/element-blade` và `npm install alpinejs @ispa-tech/element-alpine @ispa-tech/element-tokens` | Đủ, trừ chart. Hộp thoại confirm và notification không có thẻ Blade: dùng `$ispaConfirm`, `x-ispa-confirm` và `$ispaNotify` | [Blade](https://element.ispa.tech/vi/getting-started/blade) |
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

Trong ứng dụng, hãy ghim đúng một phiên bản (`npm install --save-exact …`, `composer require ispa-tech/element-blade:VERSION`) và commit lockfile. Số phiên bản được đặt theo ngày tháng, không phải semantic version: khoảng `^` sẽ nhận mọi bản phát hành sau đó trong cùng năm, kể cả bản có thay đổi hành vi, và không nhận bản nào của năm sau.

## Tương thích

| Package | Yêu cầu |
| --- | --- |
| `element-vue` | Vue 3.5 trở lên, Tailwind CSS 4.2 trở lên; `dayjs` 1.11 cho các ô chọn ngày |
| `element-blade` | PHP 8.3 có `ext-intl`, Laravel 12 hoặc 13, Tailwind CSS 4.2 trở lên, Alpine.js 3.13 trở lên |
| `element-react` | React 18 trở lên |
| `element-svelte` | Svelte 5.57 trở lên |
| `element-astro` | Astro 5 trở lên |
| `element-react-native` | React 19, React Native 0.81, `react-native-svg` 15, `react-native-safe-area-context` 5 trở lên |
| `ispa_element` (Flutter) | Flutter 3.44 và Dart 3.12 trở lên |

**Trình duyệt.** Các package có CSS dựng sẵn chạy trên Chrome 114, Firefox 128 và Safari 17 trở lên. Package Vue và Blade cần tối thiểu [các trình duyệt mà Tailwind CSS 4 hỗ trợ](https://tailwindcss.com/docs/compatibility). Kiểm thử trên trình duyệt của mỗi pull request chạy bằng Chromium. Firefox và WebKit không nằm trong bộ kiểm thử đó, và các component chưa được thử trên Safari cài trên máy, trên iOS hay với trình đọc màn hình như VoiceOver.

## Dành cho coding agent

`@ispa-tech/element-contracts` chứa contract và registry của component, đúng theo phiên bản bạn cài. Kho mã này cũng là marketplace của agent skill `ispa-element` cho Claude Code và Codex:

```bash
claude plugin marketplace add iSPA-tech/ispa-element
claude plugin install ispa-element@ispa-element
```

Xem [Dùng iSPA Element với AI agent](https://element.ispa.tech/vi/guides/ai-agents).

## Giới hạn đã biết

- Component Vue được làm cho ứng dụng chạy trên trình duyệt. Việc render phía máy chủ, chẳng hạn bằng Nuxt, chưa được kiểm thử.
- Blade không có chart. React, Astro, Svelte và HTML thuần có những component mà phần lớn trang web cần, không phải toàn bộ.
- Package React không có component form tự kiểm tra dữ liệu.
- `send-once` và nút ở trạng thái bận chặn được phần lớn thao tác gửi hai lần, nhưng không thay thế được idempotency: khi một yêu cầu trùng gây hậu quả, máy chủ vẫn phải từ chối yêu cầu đó.

Các giới hạn khác của từng bản phát hành nằm trong [ghi chú nâng cấp](https://element.ispa.tech/vi/guides/upgrading).

## Phát hành, nâng cấp và báo lỗi

- [Các bản phát hành](https://github.com/iSPA-tech/ispa-element/releases), và file `CHANGELOG.md` trong thư mục của từng package.
- [Ghi chú nâng cấp](https://element.ispa.tech/vi/guides/upgrading). Nếu chuyển từ Ant Design Vue: [`@ispa-tech/element-codemod`](packages/codemod/README.md).
- [Báo lỗi](https://github.com/iSPA-tech/ispa-element/issues/new/choose) kèm ví dụ nhỏ tái hiện được lỗi. Nếu muốn sửa mã nguồn, hãy đọc [CONTRIBUTING.md](CONTRIBUTING.md). Lỗ hổng bảo mật vui lòng báo riêng theo hướng dẫn trong [SECURITY.md](SECURITY.md).

## Bản 0.x

Package `ispa-element` 0.x dành cho Vue 3 là thế hệ trước của thư viện, được giữ ở nhánh `legacy/0.x`. Dự án mới nên dùng các package trong bảng trên.

## Đóng góp

Cách cài đặt và quy tắc phát triển nằm trong [CONTRIBUTING.md](CONTRIBUTING.md).

## Ghi công

Các dự án mà thư viện này lấy ý tưởng hoặc sử dụng mã nguồn được liệt kê trong [CREDITS.md](CREDITS.md).

## Giấy phép

MIT
