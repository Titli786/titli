// =============================================
//  STORE SETTINGS: edit these to change the shop
// =============================================
const STORE = {
  name: "Titli",
  // WhatsApp number in international format, digits only (92 = Pakistan)
  whatsapp: "923000000000",
  currency: "Rs",
  deliveryFee: 200,        // flat delivery charge
  freeDeliveryOver: 3000,  // free delivery above this amount (set 0 to turn off)
};

// =============================================
//  PRODUCTS: add, remove or edit items here
//  image: put photo files in the "images" folder and write e.g. "images/bra1.jpg"
//         leave empty ("") to show a coloured placeholder
// =============================================
const PRODUCTS = [
  { id: "b1", name: "Everyday Cotton Bra", category: "Bras", price: 1200, oldPrice: 1500,
    sizes: ["32B", "34B", "36B", "38B"], colors: ["Skin", "Black", "White"], image: "", tint: "#f6d5d0" },
  { id: "b2", name: "Padded T-Shirt Bra", category: "Bras", price: 1650,
    sizes: ["32B", "34B", "34C", "36C"], colors: ["Skin", "Pink", "Black"], image: "", tint: "#f2c4cf" },
  { id: "b3", name: "Non-Wired Sports Bra", category: "Bras", price: 1400,
    sizes: ["S", "M", "L", "XL"], colors: ["Black", "Grey", "Maroon"], image: "", tint: "#d9d2e9" },
  { id: "p1", name: "Cotton Panties (Pack of 3)", category: "Panties", price: 950, oldPrice: 1200,
    sizes: ["S", "M", "L", "XL"], colors: ["Mixed"], image: "", tint: "#fbe3c8" },
  { id: "p2", name: "Seamless Comfort Panty", category: "Panties", price: 550,
    sizes: ["S", "M", "L"], colors: ["Skin", "Black"], image: "", tint: "#e8d7c3" },
  { id: "s1", name: "Lace Bra & Panty Set", category: "Sets", price: 2400,
    sizes: ["32B", "34B", "36B"], colors: ["Red", "Black", "Navy"], image: "", tint: "#e7b6b6" },
  { id: "n1", name: "Satin Nightwear Set", category: "Nightwear", price: 2900,
    sizes: ["S", "M", "L", "XL"], colors: ["Maroon", "Teal", "Pink"], image: "", tint: "#c9e4de" },
  { id: "n2", name: "Cotton Night Suit", category: "Nightwear", price: 2200,
    sizes: ["M", "L", "XL"], colors: ["Printed Blue", "Printed Pink"], image: "", tint: "#cfe0f3" },
];
