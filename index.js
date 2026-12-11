const express = require('express')
require('dotenv').config()
require('./db/connection')
const morgan = require('morgan') 
const cors = require('cors')

const ProductRouter = require('./routes/productRoute')
const CategoryRouter = require('./routes/categoryRoutes')
const OrderRouter = require('./routes/orderRoute')
const UserRouter = require('./routes/userRoutes')
const CartRouter = require('./routes/cartRoute')
const wishlistRouter = require("./routes/wishlistRoutes");
const reviewRouter = require("./routes/reviewRoutes");

const app = express()
app.use(express.json())
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'))
app.use(cors())

const PORT = process.env.PORT
app.use('/api', ProductRouter)
app.use('/api', CategoryRouter)
app.use('/api', OrderRouter)
app.use('/api', UserRouter)
app.use('/api', CartRouter)
app.use('/api/wishlist', wishlistRouter);
app.use("/api/reviews", reviewRouter);

app.listen(PORT, ()=> {
    console.log(`Server is running on port ${PORT}`)
})