
const router = require("express").Router();

const {
    createReview,
    getProductReviews,
    deleteReview,
    getMyReviews,
    getSellerProductReviews
} = require("../controllers/reviewController");

const {
    checkLogin
} = require("../middlewares/authController");

// Get reviews for a particular product
router.get("/product/:productId", getProductReviews);

// Customer: Get reviews written by the logged-in customer
router.get("/my-reviews", checkLogin, getMyReviews);

// Seller: Get reviews received by the seller's products
router.get("/seller-reviews", checkLogin, getSellerProductReviews);

// Create a review
router.post("/", checkLogin, createReview);

// Delete a review
router.delete("/:id", checkLogin, deleteReview);

module.exports = router;
