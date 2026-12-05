# Titli: innerwear store website

A fast, simple shop website. No server or database, so it is hosted free on Cloudflare Pages.
Customers add items to their bag and send the order to your WhatsApp. Payment is Cash on Delivery.

## How to change things

Everything you normally need to edit is in **products.js**:

- `whatsapp`: your WhatsApp number, digits only, starting with 92 (e.g. 923001234567)
- `deliveryFee` and `freeDeliveryOver`: delivery charges
- `PRODUCTS`: your product list (name, category, price, sizes, colours, photo)

To add photos: upload them into an `images` folder, then set `image: "images/your-photo.jpg"` on the product.

Edit files directly on github.com (open the file, click the pencil icon, then "Commit changes").
The website updates by itself within a minute or two.

## Files

- index.html: page layout and text
- style.css: colours and design
- products.js: store settings and products
- app.js: bag and WhatsApp ordering
