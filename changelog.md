## Removed functions and code

- dsa.py: the three normalize_* functions, get_by_id, the amenity constants and min_rating
- main.py: normalize_record, _attach_search_cache, _to_public_record, resolve_sort_key, health_check, get_bhaus, the separate /images mount and BhausUpdate
- ui.js: extractPhone, resetFilters

## Removed from the screen

- "Browse" link
- "Clear filters" button
- "+ Add boarding house" button above the listings
- Contact field, contact details and "Call now" button

## Changed

- Curfew: text box → dropdown
- Rating: decimal typing → 1–5 dropdown, with sample ratings rounded to whole numbers
- Rent: any positive number, not only steps of 100
- Sample curfews rounded to the dropdown choices
- BhausCreate became Bhaus, used for both add and edit
- _merge → merge, _next_id → next_id
- "+ Add listing" in the top bar now stays visible on phones, since it's your only add button
