const jwt = require("jsonwebtoken");
const userModel = require("../models/userModel");

exports.checkLogin = async (req, res, next) => {
  if (!req.headers.authorization) {
    return res.status(401).json({ error: "user not logged in" });
  }

  let token = req.headers.authorization.toString().split(" ")[1];
  console.log(token)
  if (!token) {
    return res.status(401).json({ token: "TOKEN ERROR" });
  }
  let decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (!decoded) {
    return res.status(401).json({ error: "invalid token" });
  }
  let user = await userModel.findById(decoded._id);
  if (!user) {
    return res.status(401).json({ error: "user not found" });
  }
  req.user = user;
  next();
};

//check whether user is Admin
exports.isAdmin = async (req, res, next) => {
    if (!req.headers.authorization) {
        return res.status(401).json({
            error: "user not logged in"
        })
    }

    let token = req.headers.authorization.toString().split(" ")[1]

    if (!token) {
        return res.status(401).json({
            token: "TOKEN ERROR"
        })
    }

    let decoded = jwt.verify(token, process.env.JWT_SECRET)

    if (!decoded) {
        return res.status(401).json({
            error: "invalid token"
        })
    }

    let user = await userModel.findById(decoded._id)

    if (!user) {
        return res.status(401).json({
            error: "user not found"
        })
    }

    if (user.role !== 1) {
        return res.status(403).json({
            error: "user not admin"
        })
    }

    req.user = user
    next()
};


//check whether user is Seller
exports.isSeller = async (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: "user not logged in"
        })
    }

    if (req.user.role !== 2) {
        return res.status(403).json({
            error: "user not seller"
        })
    }

    next()
};


//check whether user is Customer
exports.isCustomer = async (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: "user not logged in"
        })
    }

    if (req.user.role !== 0) {
        return res.status(403).json({
            error: "user not customer"
        })
    }

    next()
};

