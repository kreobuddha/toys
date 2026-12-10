# Analytics

Google Analytics 4 (`GOOGLE_TAG_ID`), Google Ads (`GOOGLE_ADS_ID`) and the Meta pixel
(`META_PIXEL_ID`) load only after the visitor allows them in the CookieYes banner: Analytics for
Google Analytics, Advertisement for Google Ads and Meta. Both Google products share one Google tag
and receive the same events. Code in `src/analytics/`; events follow the team's analytics brief and
GA4's recommended e-commerce events.

Google Ads is linked to the GA4 property; its conversions are GA4 key events (`purchase`,
`generate_lead`) imported in Google Ads, so the site sends no Ads conversion labels of its own.

The data stream's enhanced measurement keeps scrolls, outbound clicks, site search, video and
file downloads. Two of its options are off, because the app sends them itself: page views on
browser history changes (`page_view` goes out once per new path, so shop filters, which change
only the query, are not pages) and form interactions (`form_start` carries the form type).

| Event                                         | When                                                                                                                               | Parameters                                                                        |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `page_view`                                   | A new path, the first page included                                                                                                | page_location, page_path, page_title, page_type                                   |
| `view_item_list`                              | A page of the catalog or an article's toys is shown                                                                                | item_list_id (`shop`, `article`), items                                           |
| `filter_apply` / `filter_no_results`          | Filter change, once its results are in                                                                                             | filter_type, category, brand, age, condition, price, result_count                 |
| `filter_reset`                                | Reset in the sidebar or the empty state                                                                                            | source_page, placement                                                            |
| `sort_change`                                 | Sort changed                                                                                                                       | sort_order                                                                        |
| `select_item`                                 | A toy card opened from a list                                                                                                      | items, item_list_id                                                               |
| `view_item`                                   | Product page                                                                                                                       | items, currency, value                                                            |
| `product_photo_open` / `product_photo_change` | Lightbox opened / another photo shown                                                                                              | item_id, photo_index                                                              |
| `product_section_expand`                      | What's included / Product details opened                                                                                           | item_id, section                                                                  |
| `buyback_policy_click`                        | A link to the Buyback Policy: Click for details (Sell to Us), How buyback works (product), Terms of service                        | source_page, placement (`handover`, `product_buyback`, `terms`), item_id          |
| `buyback_section_click`                       | A link in the Buyback Policy contents                                                                                              | section_id                                                                        |
| `buyback_brands_expand`                       | Selected brands opened in the Buyback Policy                                                                                       | —                                                                                 |
| `buyback_brand_group_change`                  | Selected / Other brands switched in the price table (not on load)                                                                  | brand_group (`selected`, `other`)                                                 |
| `article_click`                               | An article card in the journal or under a product                                                                                  | article_id (slug), placement, item_id                                             |
| `add_to_cart` / `remove_from_cart`            | Added, removed or quantity changed; the change, not the total                                                                      | items, currency, value, source (`shop`, `article`, `product`, `cart`, `checkout`) |
| `view_cart`                                   | Cart panel opened with toys in it                                                                                                  | items, currency, value                                                            |
| `begin_checkout`                              | Checkout opened                                                                                                                    | items, currency, value                                                            |
| `form_start`                                  | First field entered                                                                                                                | form_type (`checkout`, `sell_to_us`, `notify_me`)                                 |
| `form_error`                                  | Any error the form shows: fields, cart changes, missing delivery prices, photos, submit                                            | form_type, field_name, error_code                                                 |
| `delivery_select`                             | Delivery method changed                                                                                                            | shipping_tier                                                                     |
| `add_shipping_info`                           | Checkout submitted with valid details                                                                                              | items, currency, value, shipping_tier                                             |
| `payment_start`                               | Order created, right before Stripe                                                                                                 | currency, value                                                                   |
| `purchase`                                    | Backend reports the order paid                                                                                                     | transaction_id, items, currency, value, shipping                                  |
| `payment_not_completed`                       | Backend reports it failed or expired, or the customer came back from Stripe                                                        | status                                                                            |
| `handover_select`                             | Sell to Us handover changed                                                                                                        | handover_method                                                                   |
| `toy_photo_add`                               | A photo uploaded                                                                                                                   | photo_count                                                                       |
| `faq_expand`                                  | A Sell to Us question opened                                                                                                       | faq_id                                                                            |
| `generate_lead`                               | Sell to Us offer accepted by the backend                                                                                           | form_type, handover_method                                                        |
| `notify_me_success`                           | Launch notification subscribed                                                                                                     | form_type                                                                         |
| `cta_click`                                   | Home hero, How it works, article footer, launch page, Buyback Policy (`bottom_cta` → `sell_to_us_form`)                            | source_page, placement, destination                                               |
| `play_activity_click`                         | Play activities → shop                                                                                                             | age_group                                                                         |
| `site_error`                                  | Backend unreachable, catalog or product failed, 404, a page's files failed to load (`page`/`load`) or it crashed (`page`/`render`) | page_type, operation, error_code                                                  |

Meta receives PageView, ViewContent, AddToCart, InitiateCheckout, Purchase and Lead.

Not sent: `add_payment_info` (card details are entered on Stripe's page, out of the site's
reach), `refund` and `purchase.tax` (the backend has no signal or breakdown for them yet).
