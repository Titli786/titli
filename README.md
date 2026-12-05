# Titli: innerwear store website

A fast shop website with an admin panel, hosted free on Cloudflare Pages.
Customers add items to their bag and send the order to your WhatsApp. Payment is Cash on Delivery.

## Admin panel (add and edit products)

Open **your-site-address/admin/** and sign in with GitHub. There you can:

- add, edit or delete products, with photos, sizes, colours, prices and sale prices
- change your WhatsApp number, delivery charges, homepage banners and discount codes
- edit category tiles, filter styles and policies

Every change you save is stored in this GitHub repository, and the website updates by itself in about a minute.

## Cloudflare Pages settings

- Build command: `node build.js`
- Build output directory: `dist`

## Files

- `index.html`, `style.css`, `app.js`: the website
- `build.js`: joins all products into one list when Cloudflare builds the site
- `admin/`: the admin panel (Sveltia CMS)
- `content/products/`: one file per product
- `content/settings/`: store details, banners, coupons, categories
- `images/uploads/`: photos you upload in the admin panel
