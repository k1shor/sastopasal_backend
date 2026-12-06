const { register, verifyAccout, resendVerification, getAllUsers, getUserDetails, updateUser, deleteUser, forgetPassword, resetPassword, login } = require('../controllers/userController')
const { userRegisterRules, validate } = require('../middlewares/validations')

const {checkLogin, isSeller, isAdmin, isCustomer } = require("../middlewares/authController")

const router = require('express').Router()

router.post('/register',userRegisterRules,validate, register)
router.get('/verify/:token', verifyAccout)

router.post('/resendverification', resendVerification)

router.get('/getallusers', getAllUsers)
router.get('/getuserdetails/:id', getUserDetails)

router.put('/updateuser/:id', updateUser)
router.delete('/deleteuser/:id', deleteUser)

router.post('/forgetpassword',forgetPassword)
router.post('/resetpassword/:token',resetPassword)

router.post('/login',login)

// Admin only
router.get("/admin/users", isAdmin)

// Seller dashboard access
router.get("/seller/dashboard", checkLogin, isSeller, (req, res) => {
    res.json({ message: "Seller access granted" });
});

// Customer dashboard access
router.get("/customer/dashboard", checkLogin, isCustomer, (req, res) => {
    res.json({ message: "Customer access granted" });
});



module.exports = router