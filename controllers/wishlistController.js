
const mongoose = require("mongoose");
const WishlistModel = require("../models/wishlistModel");
const ProductModel = require("../models/productModel");

// Get an existing wishlist or create a new one
const getWishlist = async (userId) => {
    let wishlist = await WishlistModel.findOne({ user: userId });

    if (!wishlist) {
        wishlist = await WishlistModel.create({
            user: userId,
            products: []
        });
    }

    return wishlist;
};

// Get the logged-in user's wishlist
exports.getMyWishlist = async (req, res) => {
    try {
        let wishlist = await WishlistModel.findOne({
            user: req.user._id
        }).populate(
            "products",
            "product_name product_price product_image count_in_stock product_condition usedCondition product_status"
        );

        if (!wishlist) {
            wishlist = await WishlistModel.create({
                user: req.user._id,
                products: []
            });
        }

        return res.status(200).json(wishlist);

    } catch (error) {
        return res.status(500).json({
            error: "Failed to retrieve wishlist.",
            details: error.message
        });
    }
};

// Add a product to the wishlist
exports.addToWishlist = async (req, res) => {
    try {
        const { productId } = req.body;

        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                error: "Please provide a valid product ID."
            });
        }

        const product = await ProductModel.findById(productId);

        if (!product) {
            return res.status(404).json({
                error: "Product not found."
            });
        }

        if (product.product_status !== "Active") {
            return res.status(400).json({
                error: "This product is not currently available."
            });
        }

        const wishlist = await getWishlist(req.user._id);

        // Prevent duplicate products
        const alreadyExists = wishlist.products.some(
            (id) => id.toString() === productId.toString()
        );

        if (alreadyExists) {
            return res.status(409).json({
                error: "Product is already in your wishlist."
            });
        }

        wishlist.products.push(product._id);
        await wishlist.save();

        const updatedWishlist = await WishlistModel.findById(wishlist._id)
            .populate(
                "products",
                "product_name product_price product_image count_in_stock product_condition usedCondition product_status"
            );

        return res.status(200).json({
            message: "Product added to wishlist successfully.",
            wishlist: updatedWishlist
        });

    } catch (error) {
        return res.status(500).json({
            error: "Failed to add product to wishlist.",
            details: error.message
        });
    }
};

// Remove a product from the wishlist
exports.removeFromWishlist = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                error: "Please provide a valid product ID."
            });
        }

        const wishlist = await getWishlist(req.user._id);

        const originalLength = wishlist.products.length;

        wishlist.products = wishlist.products.filter(
            (id) => id.toString() !== productId.toString()
        );

        if (wishlist.products.length === originalLength) {
            return res.status(404).json({
                error: "Product was not found in your wishlist."
            });
        }

        await wishlist.save();

        const updatedWishlist = await WishlistModel.findById(wishlist._id)
            .populate(
                "products",
                "product_name product_price product_image count_in_stock product_condition usedCondition product_status"
            );

        return res.status(200).json({
            message: "Product removed from wishlist successfully.",
            wishlist: updatedWishlist
        });

    } catch (error) {
        return res.status(500).json({
            error: "Failed to remove product from wishlist.",
            details: error.message
        });
    }
};
