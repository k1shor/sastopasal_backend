const OrderModel = require('../models/orderModel')
const OrderItemsModel = require('../models/orderItemsModel')

//place order 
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