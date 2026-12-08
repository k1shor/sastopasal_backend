const OrderModel = require('../models/orderModel')
const OrderItemsModel = require('../models/orderItemsModel')

const ProductModel = require('../models/productModel')


// Place order
exports.placeOrder = async (req, res) => {
    let orderItemsIds = []
    let deductedStock = []

    try {
        const { orderItems } = req.body

        if (!Array.isArray(orderItems) || orderItems.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one order item is required."
            })
        }

        let orderTotal = 0

        // Check and deduct stock for each product
        for (const item of orderItems) {

            const product = await ProductModel.findOneAndUpdate(
                {
                    _id: item.product,
                    product_status: "Active",
                    count_in_stock: { $gte: item.quantity }
                },
                {
                    $inc: { count_in_stock: -item.quantity }
                },
                {
                    new: true,
                    runValidators: true
                }
            )

            if (!product) {
                const existingProduct = await ProductModel.findById(item.product)

                if (!existingProduct || existingProduct.product_status !== "Active") {
                    throw new Error(`Product ${item.product} is not available.`)
                }

                throw new Error(`Not enough stock for ${existingProduct.product_name}.`)
            }

            // Record deducted stock so it can be restored if order creation fails
            deductedStock.push({
                productId: product._id,
                quantity: item.quantity
            })

            orderTotal += product.product_price * item.quantity
        }

        // Create order items
        for (const item of orderItems) {
            const orderItem = await OrderItemsModel.create({
                product: item.product,
                quantity: item.quantity
            })

            orderItemsIds.push(orderItem._id)
        }

        // Create order
        const orderToPlace = await OrderModel.create({
            orderItems: orderItemsIds,
            user: req.user._id,
            street: req.body.street,
            alternate_street: req.body.alternate_street,
            city: req.body.city,
            state: req.body.state,
            postal_code: req.body.postal_code,
            phone: req.body.phone,
            country: req.body.country,
            payment_method: "COD",
            order_total: orderTotal
        })

        res.status(201).json({
            success: true,
            message: "Order placed successfully",
            orderToPlace
        })

    } catch (error) {

        // Restore deducted stock if order placement fails
        for (const item of deductedStock) {
            try {
                await ProductModel.findByIdAndUpdate(
                    item.productId,
                    {
                        $inc: { count_in_stock: item.quantity }
                    }
                )
            } catch (restoreError) {
                console.error("Failed to restore product stock:", restoreError.message)
            }
        }

        // Delete any order items created during the failed operation
        if (orderItemsIds.length > 0) {
            await OrderItemsModel.deleteMany({
                _id: { $in: orderItemsIds }
            })
        }

        res.status(400).json({
            success: false,
            message: "Failed to place order",
            error: error.message
        })
    }
}

// Get all orders
exports.getAllOrders = async (req, res) => {
    try {
        const orders = await OrderModel.find()
            .populate('user', 'username email')
            .populate({
                path: 'orderItems',
                populate: {
                    path: 'product'
                }
            })

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve orders",
            error: error.message
        })
    }
}

// Get order by ID
exports.getOrderById = async (req, res) => {
    try {
        const order = await OrderModel.findById(req.params.id)
            .populate('user', 'username email')
            .populate({
                path: 'orderItems',
                populate: {
                    path: 'product'
                }
            })

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found"
                })
            }
            if (
                req.user.role !== 1 &&
                (!order.user || order.user._id.toString() !== req.user._id.toString())
            ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this order."
            })
        }

        res.status(200).json({
            success: true,
            order
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve order",
            error: error.message
        })
    }
}

// Get orders by user
exports.getOrdersByUser = async (req, res) => {

    if (
        req.user.role !== 1 &&
        req.params.userId !== req.user._id.toString()
    ) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to view these orders."
        })
    }
    try {
        const orders = await OrderModel.find({ user: req.params.userId })
            .populate('user', 'username email')
            .populate({
                path: 'orderItems',
                populate: {
                    path: 'product'
                }
            })

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve user orders",
            error: error.message
        })
    }
}

// Update order status
exports.updateOrderStatus = async (req, res) => {
    try {
        const order = await OrderModel.findByIdAndUpdate(
            req.params.id,
            {
                order_status: req.body.order_status
            },
            {
                new: true,
                runValidators: true
            }
        )

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            })
        }

        res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update order status",
            error: error.message
        })
    }
}


// Cancel order
exports.cancelOrder = async (req, res) => {
    try {
        const order = await OrderModel.findById(req.params.id)

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            })
        }

        if (
            req.user.role !== 1 &&
            (!order.user || order.user.toString() !== req.user._id.toString())
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to cancel this order."
            })
        }

        // Atomically cancel only a pending order
        const updatedOrder = await OrderModel.findOneAndUpdate(
            {
                _id: req.params.id,
                order_status: "PENDING"
            },
            { $set: { order_status: "CANCELLED" } },
            { new: true, runValidators: true }
        )

        if (!updatedOrder) {
            return res.status(400).json({
                success: false,
                message: "Only pending orders can be cancelled"
            })
        }

        // Restore product stock only after successful cancellation
        const orderItems = await OrderItemsModel.find({
            _id: { $in: updatedOrder.orderItems }
        })

        for (const item of orderItems) {
            await ProductModel.findByIdAndUpdate(
                item.product,
                { $inc: { count_in_stock: item.quantity } }
            )
        }

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            order: updatedOrder
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to cancel order",
            error: error.message
        })
    }
}

// Update payment status
exports.updatePaymentStatus = async (req, res) => {
    try {
        const order = await OrderModel.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            })
        }

        if (!["PENDING", "PAID"].includes(req.body.payment_status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment status"
            })
        }

        order.payment_status = req.body.payment_status;
        await order.save();

        res.status(200).json({
            success: true,
            message: "Payment status updated successfully",
            order
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update payment status",
            error: error.message
        })
    }
}