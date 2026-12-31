---
"@ispa-tech/element-alpine": patch
---

Blade: with the Tailwind setup of the README, 21 classes that stand in PHP files did not reach the CSS of the application. The days of a date picker stood in one column, and a field in the state of a warning had no edge. The package now lists these classes among its views, which the two `@source` lines already read, and a test builds the documented setup. An extra `@source` line for `element-blade/src` does no harm and can go.
