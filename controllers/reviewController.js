
const mongoose = require("mongoose");

const ReviewModel = require("../models/reviewModel");
const ProductModel = require("../models/productModel");

// CREATE REVIEW
exports.createReview = async (req, res) => {
    try {
        const { productId, rating, comment } = req.body;

        // Validate product ID
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                error: "Invalid product ID."
            });
        }

        // Validate rating before saving
        const numericRating = Number(rating);

        if (
            !Number.isInteger(numericRating) ||
            numericRating < 1 ||
            numericRating > 5
        ) {
            return res.status(400).json({
                error: "Rating must be an integer between 1 and 5."
            });
        }

        // Validate comment before saving
        if (
            typeof comment !== "string" ||
            !comment.trim()
        ) {
            return res.status(400).json({
                error: "Review comment is required."
            });
        }

        if (comment.trim().length > 1000) {
            return res.status(400).json({
                error: "Review comment cannot exceed 1000 characters."
            });
        }

        // Check whether product exists
        const product = await ProductModel.findById(productId);

        if (!product) {
            return res.status(404).json({
                error: "Product not found."
            });
        }

        // Prevent duplicate reviews
        const alreadyReviewed = await ReviewModel.findOne({
            product: productId,
            user: req.user._id
        });

        if (alreadyReviewed) {
            return res.status(409).json({
                error: "You already reviewed this product."
            });
        }

        // Save review
        const review = await ReviewModel.create({
            product: productId,
            user: req.user._id,
            rating: numericRating,
            comment: comment.trim()
        });

        return res.status(201).json({
            message: "Review added successfully.",
            review
        });

    } catch (error) {
        console.error("Create Review Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                error: "You already reviewed this product."
            });
        }

        return res.status(500).json({
            error: "Unable to add review."
        });
    }
};


// GET REVIEWS FOR A PRODUCT
exports.getProductReviews = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                error: "Invalid product ID."
            });
        }

        const product = await ProductModel.findById(productId);

        if (!product) {
            return res.status(404).json({
                error: "Product not found."
            });
        }

        const reviews = await ReviewModel.find({
            product: productId
        })
            .populate("user", "username")
            .sort({ createdAt: -1 });

        return res.status(200).json(reviews);

    } catch (error) {
        console.error("Get Reviews Error:", error);

        return res.status(500).json({
            error: "Unable to retrieve reviews."
        });
    }
};


// DELETE REVIEW
exports.deleteReview = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Invalid review ID."
            });
        }

        const review = await ReviewModel.findById(id);

        if (!review) {
            return res.status(404).json({
                error: "Review not found."
            });
        }

        // Only review owner or Admin can delete.
        // Customer = 0, Admin = 1, Seller = 2.
        const isOwner =
            review.user.toString() === req.user._id.toString();

        const isAdmin = Number(req.user.role) === 1;

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                error: "You are not allowed to delete this review."
            });
        }

        await ReviewModel.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Review deleted successfully."
        });

    } catch (error) {
        console.error("Delete Review Error:", error);

        return res.status(500).json({
            error: "Unable to delete review."
        });
    }
};


// GET REVIEWS WRITTEN BY THE LOGGED-IN CUSTOMER
exports.getMyReviews = async (req, res) => {
    try {
        // Only customers can access their own review history.
        if (Number(req.user.role) !== 0) {
            return res.status(403).json({
                error: "Only customers can access this resource."
            });
        }

        const reviews = await ReviewModel.find({
            user: req.user._id
        })
            .populate(
                "product",
                "product_name product_image product_price product_condition"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json(reviews);

    } catch (error) {
        console.error("Get My Reviews Error:", error);

        return res.status(500).json({
            error: "Unable to retrieve your reviews."
        });
    }
};


// GET REVIEWS RECEIVED BY THE LOGGED-IN SELLER'S PRODUCTS
exports.getSellerProductReviews = async (req, res) => {
    try {
        // Only sellers can access this resource.
        if (Number(req.user.role) !== 2) {
            return res.status(403).json({
                error: "Only sellers can access this resource."
            });
        }

        // Find products belonging to this seller.
        const sellerProducts = await ProductModel.find({
            product_seller: req.user._id
        }).select("_id");

        const productIds = sellerProducts.map(
            (product) => product._id
        );

        if (productIds.length === 0) {
            return res.status(200).json([]);
        }

        // Find reviews written on those products.
        const reviews = await ReviewModel.find({
            product: { $in: productIds }
        })
            .populate(
                "user",
                "username"
            )
            .populate(
                "product",
                "product_name product_image product_price product_condition"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json(reviews);

    } catch (error) {
        console.error("Get Seller Product Reviews Error:", error);

        return res.status(500).json({
            error: "Unable to retrieve product reviews."
        });
    }
};
