"""Export a Shopify store's products with the 88apps/shopify-catalog actor on Apify.

Store page: https://apify.com/88apps/shopify-catalog

Setup:
    pip install "apify-client>=3"
    export APIFY_TOKEN=your_token   # Apify Console > Settings > API & Integrations

Run:
    python run.py
"""
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])

# The first 200 products of one store, one row per product with its variants.
# For price and stock monitoring use "mode": "changes" and run it on a schedule.
run_input = {
    "stores": ["allbirds.com"],
    "mode": "catalog",
    "maxProductsPerStore": 200,
}

# Starts the actor and waits for it to finish. USD 0.001 per product: 200 products = USD 0.20.
run = client.actor("88apps/shopify-catalog").call(
    run_input=run_input,
    max_total_charge_usd=Decimal("0.25"),
)
if run is None:
    raise SystemExit("The run did not finish.")
print(f"Run {run.id} finished with status {run.status}")

for product in client.dataset(run.default_dataset_id).iterate_items():
    stock = "in stock" if product["anyAvailable"] else "sold out"
    print(f'{product["title"]} | {product["minPrice"]} {product["currency"]} | {product["variantCount"]} variants | {stock}')

# The SUMMARY record gives each store a status (ok, not-shopify, password-protected, blocked, not-found, error).
summary = client.key_value_store(run.default_key_value_store_id).get_record("SUMMARY")
if summary:
    print("SUMMARY:", summary["value"])
