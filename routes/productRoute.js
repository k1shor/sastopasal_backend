const { addProduct, getAllProducts, getProductDetails, getActiveProducts, getProductsByCategory, updateProduct, deleteProduct, getFilteredProducts, getProductsBySubCategory, getProductsBySeller, searchProducts } = require('../controllers/productController')
const upload = require('../middlewares/fileUpload')
const { productAddRules, validate } = require('../middlewares/validationScript')
const { checkLogin } = require('../middlewares/authController')
const router = require('express').Router()

const isSellerOrAdmin = (req, res, next) => {
    if (req.user.role === 1) {
        return next();
    }

    if (req.user.role === 2 && req.user.sellerStatus === "approved") {
        return next();
    }

    return res.status(403).json({
        error: "Only Admin or approved Sellers can add products"
    });
};

router.post('/product', checkLogin, isSellerOrAdmin, upload.array('product_image', 2),productAddRules,validate,addProduct)
router.get('/product', getAllProducts)
router.get('/product/active', getActiveProducts);
router.get('/product/category/:categoryId', getProductsByCategory)
router.get('/product/subCategory/:subCategoryId', getProductsBySubCategory)
router.get('/product/seller/:sellerId',getProductsBySeller)
router.get('/product/search',searchProducts)
router.put('/product/:id', checkLogin, isSellerOrAdmin, upload.array('product_image',2),updateProduct)
router.delete('/product/:id', checkLogin,
    isSellerOrAdmin, deleteProduct)
router.get('/product/:id', getProductDetails)
router.post('/filterproduct', getFilteredProducts)

module.exports = router