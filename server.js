require("dotenv").config();
const express = require("express");
const cors = require("cors");

require("./config/db")

const CategoryRouter = require('./routes/categoryRoutes');
const ProductRouter = require('./routes/productRoute');
const UserRouter = require('./routes/userRoutes');
const OrderRouter = require('./routes/orderRoutes');
const CartRouter = require('./routes/cartRoutes');
const wishlistRouter = require("./routes/wishlistRoutes");
const reviewRouter = require("./routes/reviewRoutes");

const app = express();

//middlewares
app.use(cors({
    origin: "http://localhost:3000"
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT;

app.use('/api', CategoryRouter);
app.use('/api', ProductRouter);
app.use('/api', UserRouter);
app.use('/api', OrderRouter);
app.use('/api', CartRouter);
app.use('/api/wishlist', wishlistRouter);
app.use("/api/reviews", reviewRouter);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
