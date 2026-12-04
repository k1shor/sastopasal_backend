const {placeOrder, getAllOrders, getOrderById, getOrdersByUser, updateOrderStatus, cancelOrder, updatePaymentStatus} = require('../controllers/orderController')

const router = require('express').Router()

const {placeOrderRules, updateOrderStatusRules, updatePaymentStatusRules, orderIdRules,  userIdRules, validate} = require('../middlewares/validationScript')


router.post('/placeorder', placeOrderRules, validate, placeOrder)
router.get('/getallorders', getAllOrders)
router.get('/getorderbyid/:id', orderIdRules, validate, getOrderById)
router.get('/getordersbyuser/:userId',userIdRules,validate, getOrdersByUser)
router.put('/updateorderstatus/:id', orderIdRules, updateOrderStatusRules, validate, updateOrderStatus)
router.put('/cancelorder/:id', orderIdRules, validate, cancelOrder)
router.put('/updatepaymentstatus/:id', orderIdRules, updatePaymentStatusRules, validate, updatePaymentStatus)

module.exports = router