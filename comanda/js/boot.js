// Runs before the page is painted, so the right colors show from the start.
const SHOP_IDS = ["brasita", "doble-piso"];
const wantedShop = new URLSearchParams(window.location.search).get("shop");
document.documentElement.dataset.shop = SHOP_IDS.includes(wantedShop) ? wantedShop : SHOP_IDS[0];
