const mongoose = require('mongoose')
const{ObjectId} = mongoose.Schema

const orderSchema = new mongoose.Schema({
    orderItems: [{
        type: ObjectId,
        ref: "OrderItems"
    }],
    user: {
        type: ObjectId,
        ref: "User",
        required: true
    },
    fullName: {
        type: String,
        required: true
    },
    street: {
        type: String,
        required: true
    },
    alternate_street: {
        type: String
    },
    city: {
        type: String,
        required: true
    },
    state: {
        type: String,
        required: true
    },
    postal_code: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    country: {
        type: String,
        required: true
    },  
    order_status: {
        type: String,
        required: true,
        default: "PENDING",
        enum: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]
    },
    payment_method: {
        type: String,
        required: true,
        default: "COD"
    },
    payment_status: {
        type: String,
        required: true,
        default: "PENDING",
        enum: ["PENDING", "PAID"]
    },
    order_total: {
        type: Number,
        required: true
    }
}, {timestamps: true})
module.exports = mongoose.model("Order", orderSchema)