const mongoose = require('mongoose')
const CartModel = require('../models/cartModel')
const CartItemsModel = require('../models/cartItemsModel')
const ProductModel = require('../models/productModel')

// Get existing cart or create a new cart
const getOrCreateCart = async (userId) => {
    let cart = await CartModel.findOne({ user: userId })

    if (!cart) {
        cart = await CartModel.create({
            user: userId,
            items: []
        })
    }

    return cart
}


// Populate cart items and their product details
const populateCart = async (query) => {
    const cart = await query.populate({
        path: 'items',
        populate: {
            path: 'product',
            select: 'product_name product_price product_image count_in_stock product_status product_condition product_seller'
        }
    })

    if (!cart) {
        return null
    }

    // Calculate cart total
    const total = cart.items.reduce((sum, item) => {
        return sum + (item.price * item.quantity)
    }, 0)

    return {
        ...cart.toObject(),
        total
    }
}

// Get logged-in user's cart
exports.getCart = async (req, res) => {
    try {
        let cart = await populateCart(
            CartModel.findOne({ user: req.user._id })
        )

        if (!cart) {
            const newCart = await CartModel.create({
                user: req.user._id,
                items: []
            })

            cart = await populateCart(
                CartModel.findById(newCart._id)
            )
        }

        res.status(200).json({
            success: true,
            cart
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}


// Add product to cart
exports.addToCart = async (req, res) => {
    try {
        const { productId, quantity } = req.body

        const itemQuantity = quantity === undefined
            ? 1
            : Number(quantity)

        // Check whether product ID is provided
        if (!productId) {
            return res.status(400).json({
                success: false,
                message: 'Product ID is required.'
            })
        }

        // Validate product ID
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID.'
            })
        }

        // Validate quantity
        if (!Number.isInteger(itemQuantity) || itemQuantity < 1) {
            return res.status(400).json({
                success: false,
                message: 'Quantity must be at least 1.'
            })
        }

        // Find product
        const product = await ProductModel.findById(productId)

        if (!product || product.product_status !== 'Active') {
            return res.status(404).json({
                success: false,
                message: 'Product not available.'
            })
        }

        // Check available stock
        if (product.count_in_stock < itemQuantity) {
            return res.status(400).json({
                success: false,
                message: 'Not enough product stock.'
            })
        }

        // Get or create user's cart
        let cart = await getOrCreateCart(req.user._id)

        // Check whether product already exists in cart
        let existingItem = await CartItemsModel.findOne({
            _id: { $in: cart.items },
            product: productId
        })

        if (existingItem) {

            const newQuantity = existingItem.quantity + itemQuantity

            if (product.count_in_stock < newQuantity) {
                return res.status(400).json({
                    success: false,
                    message: 'Not enough product stock.'
                })
            }

            existingItem.quantity = newQuantity
            existingItem.price = product.product_price

            await existingItem.save()

        } else {

            // Create a new cart item
            const newItem = await CartItemsModel.create({
                product: product._id,
                quantity: itemQuantity,
                price: product.product_price
            })

            // Add cart item reference to cart
            cart.items.push(newItem._id)
        }

        await cart.save()

        // Get updated cart with product details
        cart = await populateCart(
            CartModel.findById(cart._id)
        )

        res.status(200).json({
            success: true,
            message: 'Product added to cart successfully.',
            cart
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}


// Update cart item quantity
exports.updateCartItem = async (req, res) => {
    try {
        const itemQuantity = Number(req.body.quantity)
        const productId = req.params.productId

        // Validate product ID
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID.'
            })
        }

        // Validate quantity
        if (!Number.isInteger(itemQuantity) || itemQuantity < 1) {
            return res.status(400).json({
                success: false,
                message: 'Quantity must be at least 1.'
            })
        }

        // Find user's cart
        let cart = await CartModel.findOne({
            user: req.user._id
        })

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Cart not found.'
            })
        }

        // Find cart item
        const cartItem = await CartItemsModel.findOne({
            _id: { $in: cart.items },
            product: productId
        })

        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: 'Product not found in cart.'
            })
        }

        // Find product details
        const product = await ProductModel.findById(productId)

        if (!product || product.product_status !== 'Active') {
            return res.status(404).json({
                success: false,
                message: 'Product not available.'
            })
        }

        // Check available stock
        if (product.count_in_stock < itemQuantity) {
            return res.status(400).json({
                success: false,
                message: 'Not enough product stock.'
            })
        }

        // Update quantity and price
        cartItem.quantity = itemQuantity
        cartItem.price = product.product_price

        await cartItem.save()

        // Get updated cart
        cart = await populateCart(
            CartModel.findById(cart._id)
        )

        res.status(200).json({
            success: true,
            message: 'Cart item updated successfully.',
            cart
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}


// Remove product from cart
exports.removeCartItem = async (req, res) => {
    try {
        const productId = req.params.productId

        // Validate product ID
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID.'
            })
        }

        // Find user's cart
        let cart = await CartModel.findOne({
            user: req.user._id
        })

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'Cart not found.'
            })
        }

        // Find cart item
        const cartItem = await CartItemsModel.findOne({
            _id: { $in: cart.items },
            product: productId
        })

        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: 'Product not found in cart.'
            })
        }

        // Remove cart item reference from cart
        cart.items = cart.items.filter(
            item => item.toString() !== cartItem._id.toString()
        )

        // Delete cart item document
        await CartItemsModel.findByIdAndDelete(cartItem._id)

        // Save updated cart
        await cart.save()

        // Get updated cart
        cart = await populateCart(
            CartModel.findById(cart._id)
        )

        res.status(200).json({
            success: true,
            message: 'Product removed from cart successfully.',
            cart
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}


// // Clear user's cart
// exports.clearCart = async (req, res) => {
//     try {
//         // Find user's cart
//         let cart = await CartModel.findOne({
//             user: req.user._id
//         })

//         if (!cart) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Cart not found.'
//             })
//         }

//         // Delete all CartItems documents
//         await CartItemsModel.deleteMany({
//             _id: { $in: cart.items }
//         })

//         // Empty cart items array
//         cart.items = []

//         // Clear coupon code
//         cart.couponCode = ''

//         await cart.save()

//         // Get updated cart with total
//         cart = await populateCart(
//             CartModel.findById(cart._id)
//         )

//         res.status(200).json({
//             success: true,
//             message: 'Cart cleared successfully.',
//             cart
//         })

//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: error.message
//         })
//     }
// }


// // Apply coupon to cart
// exports.applyCoupon = async (req, res) => {
//     try {
//         const { couponCode } = req.body

//         // Check whether coupon code is provided
//         if (
//             typeof couponCode !== 'string' ||
//             !couponCode.trim()
//         ) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Coupon code is required.'
//             })
//         }

//         // Find user's cart
//         let cart = await getOrCreateCart(req.user._id)

//         // Save coupon code
//         cart.couponCode = couponCode.trim()

//         await cart.save()

//         // Get updated cart
//         cart = await populateCart(
//             CartModel.findById(cart._id)
//         )

//         res.status(200).json({
//             success: true,
//             message: 'Coupon saved successfully.',
//             cart
//         })

//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: error.message
//         })
//     }
// }
