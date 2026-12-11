# Shopify Products Scraper and Price and Stock Change Monitor

Export every product of any public Shopify store (variants, prices, compare-at prices, stock, SKUs, images, tags) to JSON, CSV or Excel, or schedule the change monitor and get only what changed since your last run: new and removed products, price drops and increases, items back in stock or sold out. It runs as the Apify actor [88apps/shopify-catalog](https://apify.com/88apps/shopify-catalog). In changes mode you pay per change row plus a small fee per products checked, not for the whole catalog every day. Every store gets a status in the run summary (`ok`, `not-shopify`, `password-protected`, `blocked`, `not-found`, `error`) with a plain reason, so "0 products" always comes with an explanation. Stores with a custom (headless) front end are retried on the bare domain and the store's `myshopify.com` address. No app install, login or cookies.

**Run it on Apify:** https://apify.com/88apps/shopify-catalog

This repository holds usage examples (Python and JavaScript). The actor runs on Apify; its source code is not here.

## Two modes

- **`catalog`:** every product of each store. One row per product with its variants, or one row per variant (`variantRows: true`) for spreadsheets.
- **`changes`:** compares each store with your previous run and returns only the differences. The first run saves a baseline and returns no rows for that store.

## What you get

- **Store currency on every row**, from the store's own settings.
- **Change rows are all or nothing per store.** If your maximum charge cannot cover a store's changes, none are saved or charged and the snapshot is kept, so the next run reports them.
- **No false "everything was removed".** If a store's feed comes back empty after being full, the actor reports that instead of thousands of removed-product rows.
- **One collection or the whole store.** Give a store address or a collection link.

## Quick start

1. Create an Apify account and copy your API token (Apify Console, Settings, API & Integrations).
2. Run one of the examples:

```bash
export APIFY_TOKEN=your_token

# Python
pip install "apify-client>=3"
python examples/run.py

# JavaScript (Node.js 18+)
npm install apify-client@3
node examples/run.mjs
```

The core of the Python example:

```python
import os
from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])
run = client.actor("88apps/shopify-catalog").call(run_input={
    "stores": ["allbirds.com"],
    "mode": "catalog",
    "maxProductsPerStore": 200,
})
for product in client.dataset(run.default_dataset_id).iterate_items():
    print(product["title"], product["minPrice"], product["currency"], product["anyAvailable"])
```

For price monitoring, set `"mode": "changes"`, save it as a task on Apify and schedule it.

## Sample output

Field names are the actor's real output; the values below are samples.

Product row (`mode: "catalog"`):

```json
{
  "type": "product",
  "store": "allbirds.com",
  "storeName": "Allbirds",
  "currency": "USD",
  "productId": "7000000000001",
  "handle": "sample-product-handle",
  "title": "Sample Product - Light Grey",
  "vendor": "Allbirds",
  "productType": "Shoes",
  "tags": ["sample-tag"],
  "url": "https://allbirds.com/products/sample-product-handle",
  "minPrice": 130,
  "maxPrice": 130,
  "compareAtMinPrice": null,
  "onSale": false,
  "anyAvailable": true,
  "variantCount": 2,
  "availableVariantCount": 1,
  "image": "https://cdn.shopify.com/s/files/sample.png",
  "imageCount": 5,
  "options": [{ "name": "Size", "values": ["8", "9"] }],
  "description": "Sample product description.",
  "createdAt": "2025-11-20T19:47:42-08:00",
  "updatedAt": "2026-12-09T03:32:56-08:00",
  "publishedAt": "2026-12-04T10:30:26-08:00",
  "variants": [
    { "id": "41000000000001", "title": "8", "sku": "SAMPLE-SKU-080", "price": 130, "compareAtPrice": null, "available": false,
      "option1": "8", "option2": null, "option3": null, "barcode": null, "grams": 978, "requiresShipping": true },
    { "id": "41000000000002", "title": "9", "sku": "SAMPLE-SKU-090", "price": 130, "compareAtPrice": null, "available": true,
      "option1": "9", "option2": null, "option3": null, "barcode": null, "grams": 978, "requiresShipping": true }
  ]
}
```

With `variantRows: true`, each variant is its own row (`type: "variant"`) with the product fields plus `variantId`, `variantTitle`, `sku`, `price`, `compareAtPrice`, `available`, `option1` to `option3`, `barcode`, `grams` and `requiresShipping`.

Change row (`mode: "changes"`):

```json
{
  "type": "change",
  "store": "example-store.com",
  "storeName": "Sample Store",
  "currency": "USD",
  "productId": "6500000000001",
  "productTitle": "Sample Jumpsuit - Black",
  "url": "https://example-store.com/products/sample-jumpsuit-black",
  "changeType": "out-of-stock",
  "variantId": "39300000000001",
  "variantTitle": "XL",
  "sku": "SAMPLE-SKU-XL",
  "oldValue": true,
  "newValue": false,
  "available": null,
  "compareAtPrice": null,
  "previousCheckedAt": "2026-12-09T11:36:21.968Z",
  "checkedAt": "2026-12-10T11:37:53.335Z"
}
```

`changeType` is one of `new-product`, `removed-product`, `price-drop`, `price-increase`, `back-in-stock`, `out-of-stock`, `new-variant`, `removed-variant`. Prices are numbers in the store's currency; for stock changes `oldValue` and `newValue` are `true` or `false`.

## Input

| Field | Type | Default | Notes |
|---|---|---|---|
| `stores` | array of strings | required | Store addresses (`allbirds.com`, `https://www.gymshark.com`) or one collection link. Duplicates are read once. Product links are not accepted. |
| `mode` | `catalog`, `changes` | `catalog` | |
| `variantRows` | boolean | `false` | Catalog mode: one row per variant. |
| `maxProductsPerStore` | integer | `0` | Catalog mode: `0` = all. Changes mode always reads whole catalogs. |
| `historyStoreName` | string | `shopify-catalog-history` | Changes mode: key-value store with the last snapshot of each store. One name per project. |
| `maxConcurrency` | integer 1-10 | `3` | Stores in parallel. Pages within a store are read one by one. |
| `proxyConfiguration` | object | direct, proxy on block | By default only a blocked or failed request is retried through the Apify proxy. |

## Price

- USD 1.00 per 1,000 products (catalog)
- USD 0.50 per 1,000 variant rows
- USD 2.00 per 1,000 change rows
- Changes mode also costs USD 0.0005 per started 1,000 products checked in each store, baseline included. A store with 25,000 products checked every day comes to about USD 0.38 a month before any changes.

Pass a maximum charge per run (`max_total_charge_usd` in Python, `maxTotalChargeUsd` in JavaScript) and the actor stops there. Check the [Store page](https://apify.com/88apps/shopify-catalog) for the current price.

## Ready-made examples on Apify

- [Export a Shopify store's product catalog to CSV](https://apify.com/88apps/shopify-catalog/examples/export-shopify-store-catalog)
- [Monitor competitor Shopify prices and stock](https://apify.com/88apps/shopify-catalog/examples/monitor-shopify-competitor-prices)
- [Shopify variant export: SKU, price and stock](https://apify.com/88apps/shopify-catalog/examples/shopify-variant-sku-inventory)

## FAQ

**How do I export all products from a Shopify store?**
Put the store's domain in `stores`, keep `mode: "catalog"` and `maxProductsPerStore: 0`. Download the dataset as CSV, Excel or JSON.

**How do I monitor a competitor's Shopify prices?**
Use `mode: "changes"` and schedule the run. The first run saves a baseline; later runs return only price, stock and product changes.

**Can I see inventory quantities?**
No. Shopify's public product feed does not publish quantities. Each variant is in stock or out of stock (`available`).

**How do I know if a site runs on Shopify?**
Just add it. Its status in the run's `SUMMARY` says `ok`, `not-shopify`, `password-protected`, `blocked`, `not-found` or `error`, with a reason.

**Why did my first changes run return nothing?**
The first changes run of a store saves its baseline. From the next run on you get the changes.

## Limits

- Shopify's public feed serves at most 25,000 products per store (100 pages). Larger stores are read up to that point and flagged `truncatedAtFeedLimit`. Add collection links to read further. In changes mode such a store reports price, stock and variant changes only.
- Stores that hide their product feed, or sit behind a password or a bot wall, are reported with that status.
- Product links use the host that answered the feed (`readFrom` in the summary when it differs from your input).

## Related

- [app-store-google-play-reviews-scraper](https://github.com/manduks/app-store-google-play-reviews-scraper): App Store and Google Play reviews, every country, no 500 cap
- [app-store-keyword-rank-tracker](https://github.com/manduks/app-store-keyword-rank-tracker): App Store and Google Play keyword ranks per country
- [telegram-channel-scraper](https://github.com/manduks/telegram-channel-scraper): posts, views and reactions from public Telegram channels
- [website-contact-details-extractor](https://github.com/manduks/website-contact-details-extractor): emails, phones and social profiles per website
- [google-ads-transparency-scraper](https://github.com/manduks/google-ads-transparency-scraper): a competitor's Google ads from the Ads Transparency Center
- [youtube-transcript-scraper](https://github.com/manduks/youtube-transcript-scraper): transcripts of YouTube videos, playlists and channels

## License

MIT for the code in this repository. See [LICENSE](LICENSE).
