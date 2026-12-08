const jwt = require("jsonwebtoken");
const userModel = require("../models/userModel");

exports.checkLogin = async (req, res, next) => {
    try {
        if (!req.headers.authorization) {
            return res.status(401).json({
                error: "user not logged in"
            });
        }

        let token = req.headers.authorization.toString().split(" ")[1];

        if (!token) {
            return res.status(401).json({
                error: "TOKEN ERROR"
            });
        }

        let decoded = jwt.verify(token, process.env.JWT_SECRET);

        let user = await userModel.findById(decoded._id);

        if (!user) {
            return res.status(401).json({
                error: "user not found"
            });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({
            error: "Invalid or expired token"
        });
    }
};

// check whether user is Admin
exports.isAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: "user not logged in"
        });
    }

    if (req.user.role !== 1) {
        return res.status(403).json({
            error: "user not admin"
        });
    }

    next();
};

//check whether user is Seller
exports.isSeller = async (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: "user not logged in"
        })
    }

    if (
        req.user.role !== 2 ||
        req.user.sellerStatus !== "approved"
    ) {
        return res.status(403).json({
            error: "Approved seller access required"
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
