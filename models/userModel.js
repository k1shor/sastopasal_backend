const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true
    },
    email:{
        type:String,
        required: true,
        unique: true
    },
    password:{
        type: String,
        required: true
    },
    role:{
        type:  Number,
        required: true,
        // 0=customer, 1=admin, 2=seller
        enum: [0, 1, 2],
        default: 0
    },
    isVerified:{
        type: Boolean,
        default:false
    },
    sellerStatus: {
        type: String,
        enum: ["not_applicable", "pending", "approved", "rejected"],
        default: "not_applicable"
    },
    address:{
        type: String,
        default: ""
    },
    phone:{
        type: String,
        default: ""
    }

},{timestamps: true})

module.exports = mongoose.model("User", userSchema);