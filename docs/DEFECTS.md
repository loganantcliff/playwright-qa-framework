# Defects found by this suite

Demo Shop was written alongside the tests, and the suite caught real defects in it while it was being built. Each one shows a different kind of testing paying off.

| ID         | Severity      | Found by                     | Status                               |
| ---------- | ------------- | ---------------------------- | ------------------------------------ |
| DEFECT-001 | Medium        | Pricing decision table (API) | **Open**: tracked with `test.fail()` |
| DEFECT-002 | High          | API smoke check              | Fixed                                |
| A11Y-001   | Serious (axe) | Accessibility scan           | Fixed                                |

---

## DEFECT-001: A promo code can make an order cost more

**Found by:** working through pricing boundaries by hand while writing [`pricing.api.spec.ts`](../tests/api/pricing.api.spec.ts).

**Steps:** Add Wireless Mouse ($24.99), Steel Water Bottle ($19.99) and Notebook Set ($8.99) to the cart. Subtotal: $53.97.

|           | Without promo | With SAVE10 |
| --------- | ------------- | ----------- |
| Subtotal  | $53.97        | $53.97      |
| Discount  |               | −$5.40      |
| Shipping  | Free          | $5.99       |
| Tax       | $4.32         | $3.89       |
| **Total** | **$58.29**    | **$58.45**  |

**Cause:** the free-shipping threshold ($50) is checked against the _discounted_ subtotal. The 10% discount drops the order to $48.57, which brings back the $5.99 shipping fee, more than the $5.40 saved.

**Impact:** customers are charged more for using a promotion. That's a trust and support-ticket problem, and it gets worse with any larger discount codes.

**Suggested fix (product decision needed):** check the threshold against the pre-discount subtotal, or never let the discount push an order out of free shipping.

**How it's tracked:** the test `applying a promo code never increases the order total` is marked `test.fail()` with an issue annotation. The suite stays green, the defect stays visible in every report, and once the bug is fixed the test passes unexpectedly, so Playwright flags it for the marker to be removed.

---

## DEFECT-002: Placing an order lost the shipping address

**Found by:** the first API smoke check of `POST /api/orders`.

**Cause:** the order record had two fields named `shipping`: the address and the shipping cost. The cost overwrote the address, so every order was saved without anywhere to ship it.

**Fix:** the address now lives in `shippingAddress`. The contract schema (`OrderSchema`) and the test `places an order that matches the contract` now require both fields, so this can't come back unnoticed.

---

## A11Y-001: Button labels didn't match their visible text (WCAG 2.5.3, Label in Name)

**Found by:** the axe-core scan of the catalog page.

**Cause:** the buttons showed "Add to cart" on screen, but their accessible name was "Add Canvas Backpack to cart". Voice-control users who say "click Add to cart" may not be able to activate them, because the visible words aren't a continuous part of the name.

**Fix:** the accessible name now starts with the visible text: "Add to cart: Canvas Backpack". It's still unique per product for screen readers, and the page objects locate buttons by that name.
