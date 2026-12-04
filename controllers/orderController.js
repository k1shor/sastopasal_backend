const OrderModel = require('../models/orderModel')
const OrderItemsModel = require('../models/orderItemsModel')

//Place order 
exports.placeOrder = async (req, res) => {
    let orderItemsIds = await Promise.all(req.body.orderItems.map(async orderItem => {
        let orderItemToAdd = await OrderItemsModel.create({
            product: orderItem.product,
            quantity: orderItem.quantity
        })
        if(!orderItemToAdd){
            return res.status(400).json({error: "Failed to add product"})
        }
        return orderItemToAdd._id
    })
    )
    let individual_total = await Promise.all(
        orderItemsIds.map(async(orderItemId)=>{
            let orderItem = await OrderItemsModel.findById(orderItemId).populate('product')
            return orderItem.product.product_price * orderItem.quantity
        })
    )
    let order_total = individual_total.reduce((acc, cur)=> { return acc + cur})

    let orderToPlace = await OrderModel.create({
        orderItems: orderItemsIds,
        user: req.body.user,
        street: req.body.street,
        alternate_street: req.body.alternate_street,
        city:req.body.city,
        state: req.body.state,
        postal_code: req.body.postal_code,
        phone: req.body.phone,
        country: req.body.country,
        order_total: order_total
    })
    if(!orderToPlace){
        return res.status(400).json({error:"Failed to place order"})
    }
    res.send({success: true, message: "Order palced successfully", orderToPlace})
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
        const order = await OrderModel.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            })
        }

        if (order.order_status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending orders can be cancelled"
            })
        }

        const updatedOrder = await OrderModel.findByIdAndUpdate(
            req.params.id,
            { order_status: "CANCELLED" },
            { new: true, runValidators: false }
        )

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