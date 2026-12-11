const mongoose = require('mongoose')
const { ObjectId } = mongoose.Schema

const cartItemsSchema = new mongoose.Schema({
    product: {
        type: ObjectId,
        ref: 'Product',
        required: true
    },

    quantity: {
        type: Number,
        required: true,
        min: 1,
        default: 1
    },

    price: {
        type: Number,
        required: true,
        min: 0
    }
})

module.exports = mongoose.model('CartItems', cartItemsSchema)