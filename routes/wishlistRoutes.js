
const router = require("express").Router();

const { getMyWishlist, addToWishlist, removeFromWishlist } = require("../controllers/wishlistController");

const { checkLogin } = require("../middlewares/authController");

// Get the logged-in user's wishlist
router.get("/", checkLogin, getMyWishlist);

// Add a product to the wishlist
router.post("/add", checkLogin, addToWishlist);

// Remove a product from the wishlist
router.delete("/remove/:productId", checkLogin, removeFromWishlist);

module.exports = router;
