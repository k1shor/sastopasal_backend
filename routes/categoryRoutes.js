const express = require("express");

const { addCategory, getAllCategories, getCategoryDetails, updateCategory, deleteCategory } = require("../controllers/categoryController");

const upload = require("../middlewares/fileUpload");

const { categoryAddRules, validate, categoryUpdateRules } = require("../middlewares/validationScript");
const { checkLogin, isAdmin } = require("../middlewares/authController");
const router = express.Router();

router.post('/addcategory', checkLogin, isAdmin,upload.single("category_image"), categoryAddRules, validate, addCategory)
router.get("/getallcategories", getAllCategories)
router.get("/getcategorydetails/:id", getCategoryDetails);
router.put("/updatecategory/:id",checkLogin, isAdmin, upload.single("category_image"), categoryUpdateRules, validate, updateCategory);
router.delete("/deletecategory/:id",  checkLogin, isAdmin, deleteCategory);

module.exports = router
