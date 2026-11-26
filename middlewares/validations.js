const {check, validationResult} = require('express-validator')

exports.categoryAddRules = [
    check('category_name', "Category name is required")
        .notEmpty()
        .isLength({min:3})
        .withMessage("Category must be atleast 3 characters")

]

exports.categoryUpdateRules = [
    check('category_name')
         .optional()
         .isLength({min:3})
         .withMessage("Category must be atleast 3 characters")
]

exports.userRegisterRules = [
    check('username',"Username is required.").notEmpty()
        .isLength({min: 3}).withMessage("Username must be at least 3 characters")
        .not().isIn(['admin', 'test','user',"USER"])
        .withMessage("Username not available"),
    check('email',"Email is required").notEmpty()
        .isEmail().withMessage("Email format incorrect."),
    check('password', "Password is required").notEmpty()
        .matches(/[a-z]/).withMessage("Lowercase alphabet required")
        .matches(/[A-Z]/).withMessage("Uppercase alphabet required")
        .matches(/[0-9]/).withMessage("Number alphabet required")
        .matches(/[!@#$%_=+]/).withMessage("Special character required")
        .isLength({min:5}).withMessage("Minimum 5 characters required")
        .isLength({max:30}).withMessage("Maximum 30 characters required")
]

exports.validate = (req, res, next) => {
    let errors = validationResult(req)
    if(errors.isEmpty()){
        next()
    }
    else{
        return res.status(400).json({
            error: errors.array()[0].msg
        })
    }
}