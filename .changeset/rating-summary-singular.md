---
"@ispa-tech/element-react": patch
"@ispa-tech/element-react-native": patch
"@ispa-tech/element-svelte": patch
"@ispa-tech/element-astro": patch
---

Rating summary: English says "1 star" and "1 review", not "1 stars" and "1 reviews", as the Vue component already did. The Blade component does the same.

The two texts have keys of their own: `ispa.rating-summary.star` (`{n} star`) and `ispa.rating-summary.review` (`{count} review`). A page that gives its own texts should add both, beside `ispa.rating-summary.stars` and `ispa.rating-summary.reviews`. Without them the one-star row, and the count when there is one review, show the English text, as for every other key that a page does not translate. React Native with a `vi` locale has both in Vietnamese.
