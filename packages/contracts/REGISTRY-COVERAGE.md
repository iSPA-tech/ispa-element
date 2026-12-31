# Coverage of the component registry

Written by `node scripts/registry-coverage.mjs --write` from the stored registry. Do not edit it by hand.

**Coverage is not correctness.** Coverage says that something is in the registry: a component was found, a name was read, a concept was mapped. It does not say
that it is right. Correctness is the second table: what a check that does not use the generator compared with the packed package. A fact without such a check was
read by the generator alone, however complete it looks. A fact that was compared can still lack a name; the names that a check had to leave out are counted.

## Coverage: what is there

| Per adapter | vue | react | svelte | html | astro | blade |
| --- | --- | --- | --- | --- | --- | --- |
| Components with a contract | 118 | 118 | 118 | 118 | 118 | 118 |
| Available: found, and every name was read | 117 | 65 | 63 | 0 | 63 | 113 |
| Found, but a name could not be read | 1 | 0 | 0 | 62 | 0 | 2 |
| Unsupported: the adapter has none | 0 | 53 | 55 | 56 | 55 | 3 |
| With a tested example | 28 | 27 | 25 | 25 | 25 | 25 |
| With a page that the browser gate opens | 104 | 61 | 58 | 58 | 0 | 102 |
| With code in the documentation of a package | 19 | 5 | 8 | 4 | 10 | 5 |
| Without any example | 14 | 2 | 3 | 2 | 38 | 13 |
| Mapped to the other adapters | 53 | 46 | 47 | 46 | 47 | 53 |
| Mapped concepts | 369 | 320 | 327 | 325 | 327 | 369 |
| ... of them unknown | 2 | 1 | 3 | 145 | 28 | 7 |
| ... of them unsupported | 4 | 33 | 64 | 5 | 66 | 20 |
| With something not read in the source | 1 | 0 | 0 | 15 | 6 | 115 |
| With a name of the contract that is unknown here | 0 | 6 | 16 | 29 | 33 | 27 |

## Correctness: what an independent check compared

Entries that were compared, of the entries that have the fact. `0 / n`: no check of this kind, the generator alone read it. In brackets: names that the check had to leave out.

| Fact | vue | react | svelte | html | astro | blade | How |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Names of props | 111 / 111 | 65 / 65 | 63 / 63 | 0 / 15 | 62 / 62 | 110 / 110 | declarations, php, types |
| Names of events | 63 / 63 | 35 / 39 | 23 / 30 | 22 / 22 | 22 / 22 | 41 / 51 | declarations, events |
| Names of slots | 61 / 69 | 34 / 34 | 34 / 34 | none | 0 / 36 | 0 / 71 | declarations |
| Names of methods | 118 / 118 | 0 / 65 | 0 / 63 | 0 / 24 | 0 / 24 | 0 / 115 | declarations |
| Two-way bindings | 118 / 118 | 8 / 65 | 63 / 63 | none | none | 0 / 115 | runtime, types |
| The import | 118 / 118 | 65 / 65 | 63 / 63 | 62 / 62 | 0 / 63 | 0 / 115 | package |
| The example runs | 28 / 28 | 27 / 27 | 25 / 25 | 25 / 25 | 25 / 25 | 25 / 25 | tests |
| Types of props | 111 / 111 (6 left out) | 65 / 65 (17 left out) | 62 / 62 (5 left out) | none | 62 / 62 (15 left out) | 0 / 110 | types |
| Required props | 118 / 118 | 65 / 65 | 63 / 63 | none | 63 / 63 | 0 / 110 | types |
| Defaults of props | 111 / 111 | 47 / 55 (51 left out) | 47 / 49 (32 left out) | none | 52 / 56 (11 left out) | 110 / 110 | code, php, render, runtime |
| What events hand over | 22 / 63 | 37 / 39 (1 left out) | 30 / 30 | 21 / 22 (7 left out) | 21 / 22 (7 left out) | 26 / 51 (7 left out) | sent, types |
| What slots hand over | 66 / 69 (10 left out) | 34 / 34 | 34 / 34 | none | 0 / 36 | 0 / 71 | types |
| Exposed members | 16 / 16 | 9 / 11 | none | 23 / 23 | 0 / 24 | none | script, types |
| Importable types | 54 / 54 | 25 / 25 | 20 / 20 | none | 21 / 21 | 0 / 1 | types |
| The stylesheet | none | none | none | 61 / 61 | none | none | stylesheet |

The quotes and names of the mapping are looked up on every run. That they were read rightly is the word of the person who wrote them, so no cell counts as compared.

## Details

### Components by adapter

A: available, every name was read. U: found, not every name could be read. `-`: the adapter has none. `e`: with an example that a test runs. `g`: with a page that the browser gate opens.

| Group | Component | vue | react | svelte | html | astro | blade |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Data entry | auto-complete | A g | - | - | - | - | A g |
| Data entry | cascader | A g | - | - | - | - | A g |
| Data entry | checkbox | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | checkbox-group | A e g | A e | A e | U e | A e | A e g |
| Data entry | chip-group | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | color-input | A g | - | - | - | - | A g |
| Data entry | date-picker | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | editable-text | A g | A g | A g | U g | A | A g |
| Data entry | form | A e g | - | A e | U e | A e | A e g |
| Data entry | form-item | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | input | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | input-number | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | otp-input | A g | - | - | - | - | A g |
| Data entry | password-strength | A g | - | - | - | - | A g |
| Data entry | pricing-toggle | A g | - | - | - | - | A g |
| Data entry | radio | A | A | A | U | A | A |
| Data entry | radio-button | A | - | - | - | - | A |
| Data entry | radio-group | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | range-picker | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | rate | A g | A g | A g | U g | A | A g |
| Data entry | segmented | A g | A g | A g | U g | A | A g |
| Data entry | select | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | select-opt-group | A | - | - | - | - | A |
| Data entry | select-option | A | - | - | - | - | A |
| Data entry | slider | A g | A g | A g | U g | A | A g |
| Data entry | sortable-list | A g | - | - | - | - | A g |
| Data entry | switch | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | textarea | A e g | A e g | A e g | U e g | A e | A e g |
| Data entry | theme-switch | A e g | A e g | - | - | - | A g |
| Data entry | time-picker | A g | A g | A g | U g | A | A g |
| Data entry | time-range-picker | A g | A g | A g | U g | A | A g |
| Data entry | upload | A g | - | - | - | - | A g |
| Navigation | announcement-pill | A g | - | - | - | - | A g |
| Navigation | back-to-top | A g | - | - | - | - | A g |
| Navigation | breadcrumb | A e g | A e g | A e g | U e g | A e | A e g |
| Navigation | command-palette | A g | - | - | - | - | A g |
| Navigation | dropdown | A g | - | - | - | - | A g |
| Navigation | language-switch | A g | - | - | - | - | A g |
| Navigation | menu | A g | - | - | - | - | A g |
| Navigation | menu-divider | A | - | - | - | - | A |
| Navigation | menu-item | A | - | - | - | - | A |
| Navigation | pagination | A e g | A e g | A e g | U e g | A e | A e g |
| Navigation | steps | A g | A g | A g | U g | A | A g |
| Navigation | tab-panel | A | - | - | - | - | A |
| Navigation | tabs | A e g | A e g | A e g | U e g | A e | A e g |
| Navigation | toc | A g | - | - | - | - | A g |
| Layout | action-bar | A g | A g | A g | U g | A | A g |
| Layout | backdrop | A g | - | - | - | - | A g |
| Layout | box | A g | - | - | - | - | A g |
| Layout | card | A e g | A e g | A e g | U e g | A e | A e g |
| Layout | collapse | A g | A g | A g | U g | A | A g |
| Layout | collapse-panel | A | - | - | - | - | A |
| Layout | divider | A g | A g | A g | U g | A | A g |
| Layout | sticky-header | A g | - | - | - | - | A g |
| Data display | avatar | A g | A g | A g | U g | A | A g |
| Data display | avatar-group | A g | A g | A g | U g | A | A g |
| Data display | badge | A g | A g | A g | U g | A | A g |
| Data display | badge-count | A g | A g | A g | U g | A | A g |
| Data display | calendar | A g | - | - | - | - | A g |
| Data display | chart | A g | - | - | - | - | - |
| Data display | code-block | U g | - | - | - | - | U g |
| Data display | compare-slider | A g | - | - | - | - | A g |
| Data display | count | A g | A g | A g | U g | A | A g |
| Data display | countdown | A g | A g | A g | U g | A | A g |
| Data display | descriptions | A g | A g | A g | U g | A | A g |
| Data display | descriptions-item | A | - | - | - | - | A |
| Data display | embed | A g | - | - | - | - | A g |
| Data display | empty | A e g | A e g | A e g | U e g | A e | A e g |
| Data display | image | A g | - | - | - | - | A g |
| Data display | lightbox | A g | A g | A g | U g | A | A g |
| Data display | list | A g | - | - | - | - | A g |
| Data display | list-item | A | - | - | - | - | A |
| Data display | list-item-meta | A | - | - | - | - | A |
| Data display | popover | A e g | A e g | A e g | U e g | A e | A e g |
| Data display | qr-code | A g | A g | A g | U g | A | A g |
| Data display | read-more | A g | A g | A g | U g | A | A g |
| Data display | stat-strip | A | A | A | - | A | A g |
| Data display | stat-tile | A g | A g | A g | U g | A | A g |
| Data display | statistic | A g | A g | A g | U g | A | A g |
| Data display | table | A e g | A e g | A e g | U e g | A e | A e g |
| Data display | tag | A e g | A e g | A e g | U e g | A e | A e g |
| Data display | ticker | A g | - | - | - | - | A g |
| Data display | timeline | A g | A g | A g | U g | A | A g |
| Data display | timeline-item | A | A | A | U | A | A |
| Data display | tooltip | A g | A g | A g | U g | A | A g |
| Data display | tree | A g | A g | A g | U g | A | A g |
| Feedback | alert | A g | A g | A g | U g | A | A g |
| Feedback | attention-strip | A g | A g | A g | U g | A | A g |
| Feedback | confirm | A e g | A e g | - | - | - | - g |
| Feedback | drawer | A e g | A e g | A e g | U e g | A e | A e g |
| Feedback | modal | A e g | A e g | A e g | U e g | A e | A e g |
| Feedback | network-status | A g | - | - | - | - | A g |
| Feedback | notification | A g | - | - | - | - | - g |
| Feedback | popconfirm | A e g | A e g | A e g | U e g | A e | A e g |
| Feedback | progress | A g | A g | A g | U g | A | A g |
| Feedback | reading-progress | A g | - | - | - | - | A g |
| Feedback | result | A g | A g | A g | U g | A | A g |
| Feedback | save-status | A g | - | - | - | - | A g |
| Feedback | skeleton | A g | A g | A g | U g | A | A g |
| Feedback | spin | A g | A g | A g | U g | A | A g |
| Feedback | toast | A e g | A e g | - | - | - | U g |
| Feedback | usage-meter | A g | A g | A g | U g | A | A g |
| General | add-to-calendar | A g | - | - | - | - | A g |
| General | app-download | A g | - | - | - | - | A g |
| General | button | A e g | A e g | A e g | U e g | A e | A e g |
| General | copy-button | A g | A g | A g | U g | A | A g |
| General | float-button | A g | - | - | - | - | A g |
| General | icon | A g | - | - | - | - | A g |
| General | share-button | A g | - | - | - | - | A g |
| General | text-effect | A g | - | - | - | - | A g |
| General | toggle-button | A g | A g | A g | U g | A | A g |
| Marketing | banner | A g | - | - | - | - | A g |
| Marketing | carousel | A g | - | - | - | - | A g |
| Marketing | carousel-item | A | - | - | - | - | A |
| Marketing | logo-marquee | A g | - | - | - | - | A g |
| Marketing | plan-compare | A g | - | - | - | - | A g |
| Marketing | rating-summary | A g | A g | A g | U g | A | A g |
| Marketing | testimonial | A g | - | - | - | - | A g |
| **Total** | 118 | 118 | 65 | 63 | 62 | 63 | 115 |
|  | available | 117 | 65 | 63 | 0 | 63 | 113 |
|  | with a tested example | 28 | 27 | 25 | 25 | 25 | 25 |
|  | with a gate page | 104 | 61 | 58 | 58 | 0 | 104 |

### Examples by kind, over the entries that exist

An entry can have more than one kind. `none`: there is no example of any kind.

| Kind | vue | react | svelte | html | astro | blade |
| --- | --- | --- | --- | --- | --- | --- |
| tested: a test of the package runs it | 28 | 27 | 25 | 25 | 25 | 25 |
| gate: a page of the repository that the browser gate opens | 104 | 61 | 58 | 58 | 0 | 102 |
| documentation: code that a text of a package shows | 19 | 5 | 8 | 4 | 10 | 5 |
| documentation only | 0 | 1 | 0 | 0 | 0 | 0 |
| none | 14 | 2 | 3 | 2 | 38 | 13 |

### Metadata accuracy: the state of each group, over the entries that exist

`verified`: an independent check compared it (`by`). `extracted`: the generator read it and nothing else compared it.

| Group | Adapter | verified | extracted | partial | unknown | unsupported | not_applicable | Checked by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| props | vue | 118 |  |  |  |  |  | declarations |
| props | react | 65 |  |  |  |  |  | declarations |
| props | svelte | 63 |  |  |  |  |  | declarations |
| props | html |  | 24 |  |  |  | 38 |  |
| props | astro | 63 |  |  |  |  |  | types |
| props | blade | 115 |  |  |  |  |  | php |
| events | vue | 118 |  |  |  |  |  | declarations |
| events | react | 59 |  | 6 |  |  |  | declarations |
| events | svelte | 47 |  | 16 |  |  |  | declarations |
| events | html | 22 | 8 |  |  |  | 32 | events |
| events | astro | 22 | 41 |  |  |  |  | events |
| events | blade | 41 | 73 | 1 |  |  |  | events |
| slots | vue | 109 | 8 | 1 |  |  |  | declarations |
| slots | react | 65 |  |  |  |  |  | declarations |
| slots | svelte | 63 |  |  |  |  |  | declarations |
| slots | html |  |  |  |  |  | 62 |  |
| slots | astro |  | 57 | 6 |  |  |  |  |
| slots | blade |  | 113 | 2 |  |  |  |  |
| methods | vue | 118 |  |  |  |  |  | declarations |
| methods | react |  | 65 |  |  |  |  |  |
| methods | svelte |  | 63 |  |  |  |  |  |
| methods | html |  | 24 |  |  |  | 38 |  |
| methods | astro |  | 24 |  |  |  | 39 |  |
| methods | blade |  |  |  | 115 |  |  |  |
| models | vue | 118 |  |  |  |  |  | runtime |
| models | react | 8 | 57 |  |  |  |  | types |
| models | svelte | 63 |  |  |  |  |  | types |
| models | html |  |  |  |  |  | 62 |  |
| models | astro |  |  |  |  |  | 63 |  |
| models | blade |  | 115 |  |  |  |  |  |
| import | vue | 118 |  |  |  |  |  | package |
| import | react | 65 |  |  |  |  |  | package |
| import | svelte | 63 |  |  |  |  |  | package |
| import | html | 62 |  |  |  |  |  | package |
| import | astro |  | 63 |  |  |  |  |  |
| import | blade |  | 115 |  |  |  |  |  |
| comparison | vue |  | 117 | 1 |  |  |  |  |
| comparison | react |  | 65 |  |  |  |  |  |
| comparison | svelte |  | 63 |  |  |  |  |  |
| comparison | html |  |  | 62 |  |  |  |  |
| comparison | astro |  | 63 |  |  |  |  |  |
| comparison | blade |  | 113 | 2 |  |  |  |  |
| mapping | vue |  |  | 53 | 65 |  |  |  |
| mapping | react |  |  | 46 | 19 |  |  |  |
| mapping | svelte |  |  | 47 | 16 |  |  |  |
| mapping | html |  |  | 46 | 16 |  |  |  |
| mapping | astro |  |  | 47 | 16 |  |  |  |
| mapping | blade |  |  | 53 | 62 |  |  |  |
| example | vue | 28 |  |  | 90 |  |  | tests |
| example | react | 27 |  |  | 38 |  |  | tests |
| example | svelte | 25 |  |  | 38 |  |  | tests |
| example | html | 25 |  |  | 37 |  |  | tests |
| example | astro | 25 |  |  | 38 |  |  | tests |
| example | blade | 25 |  |  | 90 |  |  | tests |

### Mapping by component and status

Cells of the five adapters beside Vue, whose names are those of the contract.

| Component | Concepts | equivalent | renamed | partial | different | unsupported | unknown |
| --- | --- | --- | --- | --- | --- | --- | --- |
| auto-complete | 9 | 4 |  | 1 | 3 |  | 1 |
| checkbox | 4 | 8 | 5 |  | 4 | 1 | 2 |
| checkbox-group | 7 | 10 | 3 | 7 | 5 | 6 | 4 |
| chip-group | 8 | 21 | 2 | 5 | 8 | 2 | 2 |
| date-picker | 11 | 10 | 6 | 2 | 21 | 9 | 7 |
| form | 7 | 3 |  |  | 6 | 10 | 9 |
| form-item | 6 | 7 | 3 | 6 | 4 | 5 | 5 |
| input | 8 | 14 | 4 | 2 | 8 | 3 | 9 |
| input-number | 9 | 15 | 4 |  | 11 | 7 | 8 |
| radio | 3 | 6 | 4 |  | 2 |  | 3 |
| radio-group | 7 | 12 | 1 | 9 | 6 | 3 | 4 |
| range-picker | 9 | 7 | 5 |  | 17 | 8 | 8 |
| rate | 7 | 15 | 4 | 3 | 4 | 4 | 5 |
| segmented | 5 | 12 | 3 | 3 | 7 |  |  |
| select | 10 | 10 | 8 | 4 | 9 | 12 | 7 |
| slider | 3 |  | 1 | 2 | 12 |  |  |
| switch | 7 | 9 | 3 |  | 11 | 8 | 4 |
| textarea | 7 | 14 | 3 |  | 9 | 3 | 6 |
| time-picker | 9 | 6 | 4 |  | 17 | 10 | 8 |
| time-range-picker | 11 | 11 | 4 | 5 | 17 | 10 | 8 |
| upload | 10 | 3 |  | 2 | 4 | 1 |  |
| back-to-top | 4 | 4 |  |  |  |  |  |
| breadcrumb | 6 | 10 |  | 4 | 4 | 8 | 4 |
| dropdown | 7 | 4 |  |  | 3 |  |  |
| menu | 6 | 2 |  | 1 | 3 |  |  |
| menu-item | 6 | 3 |  |  | 2 | 1 |  |
| pagination | 8 | 11 | 5 |  | 12 | 7 | 5 |
| steps | 4 | 16 |  |  | 4 |  |  |
| tabs | 6 | 8 | 3 |  | 13 | 3 | 3 |
| action-bar | 5 | 13 | 1 | 1 | 8 |  | 2 |
| card | 7 | 25 |  |  | 4 | 3 | 3 |
| collapse | 7 | 17 |  | 2 | 12 |  | 4 |
| avatar | 6 | 17 | 3 | 2 | 5 |  | 3 |
| badge | 6 | 19 | 3 | 1 | 6 |  | 1 |
| descriptions | 4 | 9 |  | 4 | 6 |  | 1 |
| empty | 5 | 16 |  | 1 | 7 |  | 1 |
| popover | 7 | 13 | 5 | 4 | 8 | 1 | 4 |
| stat-strip | 2 | 1 | 1 | 4 | 2 |  |  |
| stat-tile | 13 | 34 |  | 11 | 10 | 1 | 9 |
| table | 11 | 10 | 3 | 4 | 18 | 11 | 9 |
| tag | 5 | 13 | 2 | 1 | 4 | 3 | 2 |
| timeline | 3 | 6 | 2 | 1 | 2 | 3 | 1 |
| tooltip | 6 | 18 | 2 | 1 | 4 | 3 | 2 |
| tree | 15 | 22 | 13 | 6 | 27 | 5 | 2 |
| alert | 7 | 17 | 2 |  | 7 | 4 | 5 |
| drawer | 8 | 13 | 3 | 4 | 12 | 3 | 5 |
| modal | 10 | 9 | 4 | 4 | 22 | 6 | 5 |
| popconfirm | 7 | 9 | 7 | 5 | 5 | 6 | 3 |
| progress | 6 | 20 |  | 4 | 6 |  |  |
| result | 6 | 22 | 2 |  | 5 |  | 1 |
| skeleton | 5 | 11 |  |  | 2 | 9 | 3 |
| spin | 5 | 18 | 2 |  | 3 |  | 2 |
| button | 9 | 12 | 7 | 8 | 5 | 9 | 4 |
| **Total** | 369 | 619 | 137 | 124 | 416 | 188 | 184 |
| in react |  | 151 | 68 | 23 | 44 | 33 | 1 |
| in svelte |  | 119 | 50 | 33 | 58 | 64 | 3 |
| in html |  | 8 | 9 | 14 | 144 | 5 | 145 |
| in astro |  | 121 | 7 | 27 | 78 | 66 | 28 |
| in blade |  | 220 | 3 | 27 | 92 | 20 | 7 |

Without a mapping: 65 components.

### Fields, over the entries that exist

Names with the fact, of all names of that kind in the adapter.

| Field | vue | react | svelte | html | astro | blade |
| --- | --- | --- | --- | --- | --- | --- |
| Props with a type | 780 / 780 | 564 / 564 | 526 / 526 | 0 / 81 | 450 / 450 | 0 / 804 |
| Props with a default in the source | 773 / 780 | 201 / 564 | 134 / 526 | 0 / 81 | 154 / 450 | 804 / 804 |
| Props with a comment | 492 / 780 | 242 / 564 | 251 / 526 | 0 / 81 | 271 / 450 | 0 / 804 |
| Events with a declared signature | 45 / 188 | 107 / 107 | 48 / 48 | 0 / 45 | 0 / 45 | 0 / 92 |
| Events with the arguments where they are raised | 143 / 188 | 0 / 107 | 0 / 48 | 45 / 45 | 45 / 45 | 92 / 92 |
| Slots with what they hand over read | 124 / 124 | 80 / 80 | 70 / 70 | none | 74 / 74 | 117 / 117 |
| Entries whose exposed members were read | 118 / 118 | 65 / 65 | 63 / 63 | 62 / 62 | 63 / 63 | 0 / 115 |
| Entries that expose something | 16 / 118 | 11 / 65 | 0 / 63 | 23 / 62 | 24 / 63 | 0 / 115 |
| Entries with a two-way binding | 49 / 118 | 8 / 65 | 30 / 63 | 0 / 62 | 0 / 63 | 18 / 115 |
| Entries with a message to the developer | 8 / 118 | 0 / 65 | 0 / 63 | 0 / 62 | 0 / 63 | 2 / 115 |
| Entries with a note about the adapter | 43 / 118 | 18 / 65 | 12 / 63 | 5 / 62 | 10 / 63 | 49 / 115 |
| Entries with a deprecated name | 4 / 118 | 3 / 65 | 3 / 63 | 3 / 62 | 3 / 63 | 3 / 115 |

### Not read

| Adapter | What | Where |
| --- | --- | --- |
| vue | names | code-block `slots` |
| html | props.type | 15 entries |
| astro | names | steps `slots`, tabs `slots`, collapse `slots`, descriptions `slots`, stat-strip `slots`, tree `slots` |
| blade | exposed | 115 entries |
| blade | props.type | 110 entries |
| blade | names | code-block `slots`, toast `events` |
