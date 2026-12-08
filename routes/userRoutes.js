const { register, verifyAccout, resendVerification, getAllUsers, getUserDetails, updateUser, deleteUser, forgetPassword, resetPassword, login,  getPendingSellerApplications, updateSellerApplicationStatus } = require('../controllers/userController')
const { userRegisterRules, validate } = require('../middlewares/validationScript.js')
const {checkLogin, isSeller, isAdmin, isCustomer } = require("../middlewares/authController") 

const router = require('express').Router()

// Check whether the user owns the profile or is an Admin
const isOwnerOrAdmin = (req, res, next) => {
    if (
        req.user &&
        (
            req.user._id.toString() === req.params.id ||
            req.user.role === 1
        )
    ) {
        return next();
    }

    return res.status(403).json({
        error: "You are not authorized to access this user"
    });
};
router.post('/register',userRegisterRules,validate, register)
router.get('/verify/:token', verifyAccout)

router.post('/resendverification', resendVerification)

router.get('/getallusers', checkLogin, isAdmin, getAllUsers);

router.get('/getuserdetails/:id', checkLogin, isOwnerOrAdmin, getUserDetails);

router.put('/updateuser/:id', checkLogin, isOwnerOrAdmin, updateUser);
router.delete('/deleteuser/:id', checkLogin, isAdmin, deleteUser);

router.post('/forgetpassword',forgetPassword)
router.post('/resetpassword/:token',resetPassword)

router.post('/login',login)

// Admin only
// Admin dashboard access
router.get("/admin/dashboard", checkLogin, isAdmin, (req, res) => {
    res.json({ message: "Admin access granted" });
});

// Seller dashboard access
router.get("/seller/dashboard", checkLogin, isSeller, (req, res) => {
    res.json({ message: "Seller access granted" });
});

// Customer dashboard access
router.get("/customer/dashboard", checkLogin, isCustomer, (req, res) => {
    res.json({ message: "Customer access granted" });
});

// Admin: View pending seller applications
router.get(
    '/admin/pending-sellers',
    checkLogin,
    isAdmin,
    getPendingSellerApplications
);

// Admin: Approve or reject seller application
router.put(
    '/admin/seller-application/:id/status',
    checkLogin,
    isAdmin,
    updateSellerApplicationStatus
);

module.exports = router