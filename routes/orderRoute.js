
const {placeOrder, getAllOrders, getOrderById, getOrdersByUser,
updateOrderStatus, cancelOrder, updatePaymentStatus} = require('../controllers/orderController')

const router = require('express').Router()

const {checkLogin, isAdmin, isCustomer} = require('../middlewares/authController')

const {placeOrderRules, updateOrderStatusRules,updatePaymentStatusRules, orderIdRules, userIdRules, validate } = require('../middlewares/validationScript')

// Only logged-in customers can place orders
router.post('/placeorder', checkLogin, isCustomer, placeOrderRules, validate, placeOrder)

// Only Admin can view all orders
router.get('/getallorders', checkLogin, isAdmin, getAllOrders)

// Logged-in users can access these for now; ownership will be checked in the controller
router.get('/getorderbyid/:id', checkLogin, orderIdRules, validate, getOrderById)
router.get('/getordersbyuser/:userId', checkLogin, userIdRules, validate, getOrdersByUser)

// Only Admin can update order and payment status
router.put('/updateorderstatus/:id', checkLogin, isAdmin, orderIdRules, updateOrderStatusRules, validate, updateOrderStatus)

// Logged-in users can request cancellation; ownership will be checked in the controller
router.put('/cancelorder/:id', checkLogin, orderIdRules, validate, cancelOrder)

router.put('/updatepaymentstatus/:id', checkLogin, isAdmin, orderIdRules, updatePaymentStatusRules, validate, updatePaymentStatus)

module.exports = router
