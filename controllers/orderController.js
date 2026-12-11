
const OrderModel = require('../models/orderModel');
const OrderItemsModel = require('../models/orderItemsModel');
const ProductModel = require('../models/productModel');

// Place order
exports.placeOrder = async (req, res) => {
    let orderItemsIds = [];
    let deductedStock = [];

    try {
        const { orderItems } = req.body;

        if (!Array.isArray(orderItems) || orderItems.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one order item is required."
            });
        }

        let orderTotal = 0;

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
            );

            if (!product) {
                const existingProduct = await ProductModel.findById(item.product);

                if (!existingProduct || existingProduct.product_status !== "Active") {
                    throw new Error(`Product ${item.product} is not available.`);
                }

                throw new Error(`Not enough stock for ${existingProduct.product_name}.`);
            }

            // Record deducted stock for possible restoration
            deductedStock.push({
                productId: product._id,
                quantity: item.quantity
            });

            orderTotal += product.product_price * item.quantity;
        }

        // Create order items
        for (const item of orderItems) {
            const orderItem = await OrderItemsModel.create({
                product: item.product,
                quantity: item.quantity
            });

            orderItemsIds.push(orderItem._id);
        }

        // Create order
        const orderToPlace = await OrderModel.create({
            orderItems: orderItemsIds,
            user: req.user._id,
            fullName: req.body.fullName,
            street: req.body.street,
            alternate_street: req.body.alternate_street,
            city: req.body.city,
            state: req.body.state,
            postal_code: req.body.postal_code,
            phone: req.body.phone,
            country: req.body.country,
            payment_method: "COD",
            order_total: orderTotal
        });

        res.status(201).json({
            success: true,
            message: "Order placed successfully",
            orderToPlace
        });

    } catch (error) {

        // Restore deducted stock if order placement fails
        for (const item of deductedStock) {
            try {
                await ProductModel.findByIdAndUpdate(
                    item.productId,
                    {
                        $inc: { count_in_stock: item.quantity }
                    }
                );
            } catch (restoreError) {
                console.error(
                    "Failed to restore product stock:",
                    restoreError.message
                );
            }
        }

        // Delete order items created during failed order placement
        if (orderItemsIds.length > 0) {
            await OrderItemsModel.deleteMany({
                _id: { $in: orderItemsIds }
            });
        }

        res.status(400).json({
            success: false,
            message: "Failed to place order",
            error: error.message
        });
    }
};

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
            });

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
        });
    }
};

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
            });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (
            req.user.role !== 1 &&
            (!order.user || order.user._id.toString() !== req.user._id.toString())
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this order."
            });
        }

        res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve order",
            error: error.message
        });
    }
};

// Get orders by user
exports.getOrdersByUser = async (req, res) => {
    if (
        req.user.role !== 1 &&
        req.params.userId !== req.user._id.toString()
    ) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to view these orders."
        });
    }

    try {
        const orders = await OrderModel.find({ user: req.params.userId })
            .populate('user', 'username email')
            .populate({
                path: 'orderItems',
                populate: {
                    path: 'product'
                }
            });

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve user orders",
            error: error.message
        });
    }
};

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
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update order status",
            error: error.message
        });
    }
};

// Cancel order
exports.cancelOrder = async (req, res) => {
    try {
        const order = await OrderModel.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (
            req.user.role !== 1 &&
            (!order.user || order.user.toString() !== req.user._id.toString())
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to cancel this order."
            });
        }

        // Cancel only a pending order
        const updatedOrder = await OrderModel.findOneAndUpdate(
            {
                _id: req.params.id,
                order_status: "PENDING"
            },
            {
                $set: { order_status: "CANCELLED" }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(400).json({
                success: false,
                message: "Only pending orders can be cancelled"
            });
        }

        // Restore product stock after successful cancellation
        const orderItems = await OrderItemsModel.find({
            _id: { $in: updatedOrder.orderItems }
        });

        for (const item of orderItems) {
            await ProductModel.findByIdAndUpdate(
                item.product,
                {
                    $inc: { count_in_stock: item.quantity }
                }
            );
        }

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            order: updatedOrder
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to cancel order",
            error: error.message
        });
    }
};

// Update payment status
exports.updatePaymentStatus = async (req, res) => {
    try {
        const order = await OrderModel.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (!["PENDING", "PAID"].includes(req.body.payment_status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment status"
            });
        }

        order.payment_status = req.body.payment_status;
        await order.save();

        res.status(200).json({
            success: true,
            message: "Payment status updated successfully",
            order
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update payment status",
            error: error.message
        });
    }
};


// Get orders containing products belonging to the logged-in seller
exports.getSellerOrders = async (req, res) => {
    try {
        // Find products owned by the logged-in seller
        const sellerProducts = await ProductModel.find({
            product_seller: req.user._id
        }).select("_id");

        const sellerProductIds = sellerProducts.map(
            product => product._id
        );

        // Find order items containing the seller's products
        const sellerOrderItems = await OrderItemsModel.find({
            product: { $in: sellerProductIds }
        }).populate("product");

        const sellerOrderItemIds = sellerOrderItems.map(
            item => item._id
        );

        // Find orders containing those order items
        const orders = await OrderModel.find({
            orderItems: { $in: sellerOrderItemIds }
        })
            .populate("user", "username email")
            .populate({
                path: "orderItems",
                populate: {
                    path: "product"
                }
            })
            .sort({ createdAt: -1 });

        // Keep only this seller's products in each order
        const filteredOrders = orders.map(order => {
            const orderObject = order.toObject();

            orderObject.orderItems = orderObject.orderItems.filter(
                item =>
                    item.product &&
                    item.product.product_seller &&
                    item.product.product_seller.toString() ===
                    req.user._id.toString()
            );

            return orderObject;
        });

        res.status(200).json({
            success: true,
            count: filteredOrders.length,
            orders: filteredOrders
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve seller orders",
            error: error.message
        });
    }
};
