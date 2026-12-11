
const router = require("express").Router();

const { createReview, getProductReviews, deleteReview } = require("../controllers/reviewController");

const { checkLogin } = require("../middlewares/authController");

// Get all reviews for a product
router.get("/product/:productId", getProductReviews);

// Create a review (login required)
router.post("/", checkLogin, createReview);

// Delete a review (owner or admin authorization in controller)
router.delete("/:id", checkLogin, deleteReview);

module.exports = router;
