const { placeOrder, getAllOrders, getOrderById, getOrdersByUser, updateOrderStatus, cancelOrder, updatePaymentStatus } = require('../controllers/orderController')
const router = require('express').Router()

router.post('/placeorder', placeOrder)
router.get('/getallorders', getAllOrders)
router.get('/getorderbyid/:id', getOrderById)
router.get('/getordersbyuser/:userId', getOrdersByUser)
router.put('/updateorderstatus/:id', updateOrderStatus)
router.put('/cancelorder/:id', cancelOrder)
router.put('/updatepaymentstatus/:id', updatePaymentStatus)

module.exports = router