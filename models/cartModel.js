const mongoose = require('mongoose')
const { ObjectId } = mongoose.Schema

const cartSchema = new mongoose.Schema({
    user: {
        type: ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },

    items: [{
        type: ObjectId,
        ref: 'CartItems'
    }],

    couponCode: {
        type: String,
        default: ''
    }

}, { timestamps: true })

module.exports = mongoose.model('Cart', cartSchema)