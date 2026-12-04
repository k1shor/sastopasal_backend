const {getCart, addToCart, updateCartItem, removeCartItem, clearCart,
    applyCoupon } = require('../controllers/cartController');
const router = require('express').Router()

const { checkLogin } = require('../middlewares/authController')

const {addToCartRules, updateCartItemRules, removeCartItemRules, applyCouponRules, validate} = require('../middlewares/validationScript')


router.get('/getcart', checkLogin, getCart)
router.post('/addtocart', checkLogin, addToCartRules, validate, addToCart)
router.put('/updatecartitem/:productId', checkLogin, updateCartItemRules, validate, updateCartItem)
router.delete('/removecartitem/:productId', checkLogin, removeCartItemRules, validate, removeCartItem)
router.delete('/clearcart', checkLogin, clearCart)
router.post('/applycoupon', checkLogin, applyCouponRules, validate, applyCoupon)

module.exports = router