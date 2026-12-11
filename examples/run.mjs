// Export a Shopify store's products with the 88apps/shopify-catalog actor on Apify.
//
// Store page: https://apify.com/88apps/shopify-catalog
//
// Setup:
//   npm install apify-client@3
//   export APIFY_TOKEN=your_token   # Apify Console > Settings > API & Integrations
//
// Run:
//   node run.mjs
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });

// The first 200 products of one store, one row per product with its variants.
// For price and stock monitoring use "mode": "changes" and run it on a schedule.
const input = {
    "stores": ["allbirds.com"],
    "mode": "catalog",
    "maxProductsPerStore": 200
};

// Starts the actor and waits for it to finish. USD 0.001 per product: 200 products = USD 0.20.
const run = await client.actor('88apps/shopify-catalog').call(input, { maxTotalChargeUsd: 0.25 });
console.log(`Run ${run.id} finished with status ${run.status}`);

for await (const product of client.dataset(run.defaultDatasetId).listItems({ chunkSize: 1000 })) {
    const stock = product.anyAvailable ? 'in stock' : 'sold out';
    console.log(`${product.title} | ${product.minPrice} ${product.currency} | ${product.variantCount} variants | ${stock}`);
}

// The SUMMARY record gives each store a status (ok, not-shopify, password-protected, blocked, not-found, error).
const summary = await client.keyValueStore(run.defaultKeyValueStoreId).getRecord('SUMMARY');
if (summary) console.log('SUMMARY:', JSON.stringify(summary.value));
