const { check, validationResult } = require('express-validator');

exports.productAddRules = [
    // Product Name
    check('product_name', "Product name is required.")
        .notEmpty()
        .isLength({ min: 3 })
        .withMessage("Product name must be at least 3 characters"),

    // Product Description
    check('product_description', "Product description is required.")
        .notEmpty()
        .isLength({ min: 15 })
        .withMessage("Description must be at least 15 characters"),

    // Product Brand
    check('product_brand', "Product brand is required.")
        .notEmpty()
        .isLength({ min: 2 })
        .withMessage("Product brand must be at least 2 characters"),

    // Product Price
    check('product_price', "Product price is required.")
        .notEmpty()
        .isNumeric()
        .withMessage("Price must be a number"),

    // Category
    check('category', "Category is required.")
        .optional()
        .isMongoId()
        .withMessage("Category must be a MongoDB ID"),

    // Sub Category
    check('subCategory')
        .optional()
        .isMongoId()
        .withMessage("Sub Category must be a MongoDB ID"),

    // Count in Stock
    check('count_in_stock', "Count in stock is required.")
        .notEmpty()
        .isNumeric()
        .withMessage("Count must be a number.")
        .custom((value) => {
            if (Number(value) < 0) {
                throw new Error('Count in stock cannot be negative');
            }
            return true;
        }),

    // Product Condition
    check('product_condition', "Product condition is required")
        .notEmpty()
        .isIn(['New', 'Used'])
        .withMessage("Product condition must be either New or Used"),

    // Product Status
    check('product_status')
        .optional()
        .isIn(['Active', 'Inactive'])
        .withMessage('Product status must be either Active or Inactive'),

    // Used Product Condition
    check('usedCondition')
    .if((value, { req }) => req.body.product_condition === 'Used')
    .notEmpty()
    .withMessage('Used condition is required for used products')
    .isIn(['Like New', 'Excellent', 'Good', 'Fair'])
    .withMessage('Used condition must be Like New, Excellent, Good, or Fair'),

    // Product Age
    check('productAge')
    .if((value, { req }) => req.body.product_condition === 'Used')
    .notEmpty()
    .withMessage('Product age is required for used products')
    .isNumeric()
    .withMessage('Product age must be a number')
    .custom((value) => {
        if (Number(value) < 0) {
            throw new Error('Product age cannot be negative');
        }
        return true;
    }),

    // Defects
    check('defects')
        .optional()
        .isString()
        .withMessage('Defects must be text'),

    // Repair History
    check('repairHistory')
        .optional()
        .isString()
        .withMessage('Repair history must be text'),

    // Accessories
    check('accessories')
        .optional()
        .isString()
        .withMessage('Accessories must be text')
];

// Category Add Validation
exports.categoryAddRules = [
    check('category_name', "Category name is required")
        .notEmpty()
        .isLength({ min: 3 })
        .withMessage("Category must be at least 3 characters")
];

// Category Update Validation
exports.categoryUpdateRules = [
    check('category_name')
        .optional()
        .isLength({ min: 3 })
        .withMessage("Category must be at least 3 characters")
];

// User Registration Validation
exports.userRegisterRules = [
    check('username', "Username is required.")
        .notEmpty()
        .isLength({ min: 3 })
        .withMessage("Username must be at least 3 characters")
        .not()
        .isIn(['admin', 'test', 'user', 'USER'])
        .withMessage("Username not available"),

    check('email', "Email is required")
        .notEmpty()
        .isEmail()
        .withMessage("Email format incorrect."),

    check('password', "Password is required")
        .notEmpty()
        .matches(/[a-z]/)
        .withMessage("Lowercase alphabet required")
        .matches(/[A-Z]/)
        .withMessage("Uppercase alphabet required")
        .matches(/[0-9]/)
        .withMessage("Number required")
        .matches(/[!@#$%_=+]/)
        .withMessage("Special character required")
        .isLength({ min: 5 })
        .withMessage("Minimum 5 characters required")
        .isLength({ max: 30 })
        .withMessage("Maximum 30 characters required"),

    check('accountType', "Account type is required.")
        .notEmpty()
        .isIn(['customer', 'seller'])
        .withMessage("Account type must be customer or seller")
];


// Add to Cart Validation
exports.addToCartRules = [
    check('productId', 'Product ID is required.')
        .notEmpty()
        .isMongoId()
        .withMessage('Invalid product ID.'),

    check('quantity')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Quantity must be at least 1.')
];

// Update Cart Item Validation
exports.updateCartItemRules = [
    check('productId')
        .isMongoId()
        .withMessage('Invalid product ID.'),

    check('quantity', 'Quantity is required.')
        .notEmpty()
        .isInt({ min: 1 })
        .withMessage('Quantity must be at least 1.')
];

exports.removeCartItemRules = [
    check('productId')
        .isMongoId()
        .withMessage('Invalid product ID.')
];

// // Apply Coupon Validation
// exports.applyCouponRules = [
//     check('couponCode', 'Coupon code is required.')
//         .notEmpty()
//         .isString()
//         .withMessage('Coupon code must be a string.')
//         .trim()
// ];


// Place Order Validation
exports.placeOrderRules = [
    check('orderItems')
        .notEmpty()
        .withMessage('Order items are required.')
        .isArray({ min: 1 })
        .withMessage('At least one order item is required.'),

    check('orderItems.*.product')
        .notEmpty()
        .withMessage('Product ID is required.')
        .isMongoId()
        .withMessage('Invalid product ID.'),

    check('orderItems.*.quantity')
        .notEmpty()
        .withMessage('Quantity is required.')
        .isInt({ min: 1 })
        .withMessage('Quantity must be at least 1.'),

    check('fullName')
    .notEmpty()
    .withMessage('Full name is required.'),

    check('street')
        .notEmpty()
        .withMessage('Street is required.'),

    check('alternate_street')
        .optional()
        .isString()
        .withMessage('Alternate street must be text.'),

    check('city')
        .notEmpty()
        .withMessage('City is required.'),

    check('state')
        .notEmpty()
        .withMessage('State is required.'),

    check('postal_code')
        .notEmpty()
        .withMessage('Postal code is required.'),

    check('phone')
        .notEmpty()
        .withMessage('Phone number is required.')
        .isMobilePhone()
        .withMessage('Invalid phone number.'),

    check('country')
        .notEmpty()
        .withMessage('Country is required.')
];


// Update Order Status Validation
exports.updateOrderStatusRules = [
    check('order_status')
        .notEmpty()
        .withMessage('Order status is required.')
        .isString()
        .withMessage('Order status must be text.')
        .isIn(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
        .withMessage('Invalid order status.')
];


// Update Payment Status Validation
exports.updatePaymentStatusRules = [
    check('payment_status')
        .notEmpty()
        .withMessage('Payment status is required.')
        .isIn(['PENDING', 'PAID'])
        .withMessage('Payment status must be PENDING or PAID.')
];


// Validate Order ID in URL
exports.orderIdRules = [
    check('id')
        .isMongoId()
        .withMessage('Invalid order ID.')
];

// Validate User ID in URL
exports.userIdRules = [
    check('userId')
        .isMongoId()
        .withMessage('Invalid user ID.')
];

exports.validate = async (req, res, next) => {

    const errors = validationResult(req);

    if (errors.isEmpty()) {
        next();
    } else {
        return res.status(400).json({
            error: errors.array()[0].msg
        });
    }
};

