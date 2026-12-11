const ProductModel = require('../models/productModel')
const CategoryModel = require('../models/categoryModel')
const cloudinary = require('../config/cloudinary')
const fs = require('fs')

//To add product
exports.addProduct = async (req, res) => {
    try {

        // Check whether the selected category exists
        const category = await CategoryModel.findById(req.body.category);

        if (!category) {
            return res.status(400).json({
                error: "Selected category does not exist."
            });
        }

        // Check whether the selected subcategory exists
        const subCategory = await CategoryModel.findById(req.body.subCategory);

        if (!subCategory) {
            return res.status(400).json({
                error: "Selected subcategory does not exist."
            });
        }

        // Ensure the subcategory belongs to the selected category
        if (
            !subCategory.parent_category ||
            subCategory.parent_category.toString() !== category._id.toString()
        ) {
            return res.status(400).json({
                error: "Selected subcategory does not belong to the selected category."
            });
        }

        if(!req.files || req.files.length === 0){
            return res.status(400).json({error: "At least one image is required"})
        }
        // Upload all images to Cloudinary
        const imageUrls = [];

        for (const file of req.files){

            const result = await cloudinary.uploader.upload(file.path, {
                folder: 'sasto_pasal/product'
            })

            // Cloudinary image URL
            imageUrls.push(result.secure_url);
            
            // Delete local image after uploading to Cloudinary
            fs.unlinkSync(file.path)
        }
        
        let newProduct = await ProductModel.create({
            product_name: req.body.product_name,
            product_description: req.body.product_description,
            product_image: imageUrls,
            product_brand: req.body.product_brand,
            product_price: req.body.product_price,
            category: req.body.category,
            subCategory: req.body.subCategory,
            count_in_stock: req.body.count_in_stock,
            product_condition: req.body.product_condition,
            product_seller: req.user._id,
            product_status: req.body.product_status,
            rating: req.body.rating,
            usedCondition: req.body.usedCondition,
            productAge: req.body.productAge,
            defects: req.body.defects,
            repairHistory: req.body.repairHistory,
            accessories: req.body.accessories
        })
        if (!newProduct) {
            return res.status(400).json({error:"Something went wrong"})
        }
        res.send(newProduct)
    }catch (error) {
         console.log(error)

        res.status(500).json({
            error: error.message
        })

    }

}

//To list all products
exports.getAllProducts = async (req, res) => {
    let products = await ProductModel.find()
      .populate('category', 'category_name')
      .populate('subCategory', 'category_name')
    if(!products){
        return res.status(400).json({error: "SOmething went wrong"})
    }
    res.send(products)
}

// To list only active products for customers
exports.getActiveProducts = async (req, res) => {
    try {
        const products = await ProductModel.find({
            product_status: "Active"
        })
            .populate('category', 'category_name')
            .populate('subCategory', 'category_name');

        res.status(200).json(products);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            error: error.message
        });
    }
};

// To get products of a particular category
exports.getProductsByCategory = async (req, res) => {
    let products = await ProductModel.find({category: req.params.categoryId})
    if(!products){
        return res.status(400).json({error: "Somethings went wrong"})
    }
    res.send(products)
}

// To get products of a particular sub category
exports.getProductsBySubCategory = async (req, res) => {
    let products = await ProductModel.find({subCategory: req.params.subCategoryId})
    if(!products){
        return res.status(400).json({error: "Somethings went wrong"})
    }
    res.send(products)
}

// To get products by seller
exports.getProductsBySeller = async (req, res) => {
    let products = await ProductModel.find({product_seller: req.params.sellerId})
    if (!products){
        return res.status(400).json({error: "Something went wrong"})
    }
    res.send(products)
}

// To search product
exports.searchProducts = async(req, res) => {
    const keyword = req.query.keyword

    let products = await ProductModel.find({
        product_name: {
            $regex: keyword,
            $options: 'i'
        }
    })

    if(!products){
        return res.status(400).json({error: "Something went wrong"})
    }
    res.send(products)
}

// To update product
exports.updateProduct = async (req, res) => {
    try {
        // Find existing product
        let productToUpdate = await ProductModel.findById(req.params.id);

        // Check whether product exists
        if (!productToUpdate) {
            return res.status(404).json({
                error: "Product not found"
            });
        }

        // Only Admin can change product status
        if (req.body.product_status !== undefined) {

            if (Number(req.user.role) !== 1) {
                return res.status(403).json({
                    error: "Only Admin can change product status"
                });
            }

            // Validate product status
            if (!["Active", "Inactive"].includes(req.body.product_status)) {
                return res.status(400).json({
                    error: "Invalid product status"
                });
            }
        }

        // Only Admin or the product owner can update the product
        if (
            Number(req.user.role) !== 1 &&
            (
                !productToUpdate.product_seller ||
                productToUpdate.product_seller.toString() !== req.user._id.toString()
            )
        ) {
            return res.status(403).json({
                error: "You are not authorized to update this product"
            });
        }

        // Validate category and subcategory
        const categoryId = req.body.category || productToUpdate.category;
        const subCategoryId = req.body.subCategory || productToUpdate.subCategory;

        const selectedCategory = await CategoryModel.findById(categoryId);

        if (!selectedCategory) {
            return res.status(400).json({
                error: "Selected category does not exist."
            });
        }

        const selectedSubCategory = await CategoryModel.findById(subCategoryId);

        if (!selectedSubCategory) {
            return res.status(400).json({
                error: "Selected subcategory does not exist."
            });
        }

        // Check whether subcategory belongs to selected category
        if (
            !selectedSubCategory.parent_category ||
            selectedSubCategory.parent_category.toString() !== selectedCategory._id.toString()
        ) {
            return res.status(400).json({
                error: "Selected subcategory does not belong to the selected category."
            });
        }

        // Update images if new images are uploaded
        if (req.files && req.files.length > 0) {

            // Upload new images first
            const imageUrls = [];

            for (const file of req.files) {
                const result = await cloudinary.uploader.upload(file.path, {
                    folder: "sasto_pasal/product"
                });

                imageUrls.push(result.secure_url);

                // Delete temporary local file
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            }

            // Delete old images from Cloudinary
            if (
                productToUpdate.product_image &&
                productToUpdate.product_image.length > 0
            ) {
                for (const imageUrl of productToUpdate.product_image) {
                    try {
                        const publicId = imageUrl
                            .split("/upload/")[1]
                            .split("/")
                            .slice(1)
                            .join("/")
                            .split(".")[0];

                        await cloudinary.uploader.destroy(publicId);

                    } catch (error) {
                        console.log(
                            "Error deleting old image:",
                            error.message
                        );
                    }
                }
            }

            // Replace old images with new images
            productToUpdate.product_image = imageUrls;
        }

        // Get updated fields from request body
        const {
            product_name,
            product_description,
            product_brand,
            product_price,
            category,
            subCategory,
            count_in_stock,
            product_condition,
            product_status,
            rating,
            usedCondition,
            productAge,
            defects,
            repairHistory,
            accessories
        } = req.body;

        // Update product fields
        // Check !== undefined so values like 0 and empty strings can also be updated

        if (product_name !== undefined)
            productToUpdate.product_name = product_name;

        if (product_description !== undefined)
            productToUpdate.product_description = product_description;

        if (product_brand !== undefined)
            productToUpdate.product_brand = product_brand;

        if (product_price !== undefined)
            productToUpdate.product_price = product_price;

        if (category !== undefined)
            productToUpdate.category = category;

        if (subCategory !== undefined)
            productToUpdate.subCategory = subCategory;

        if (count_in_stock !== undefined)
            productToUpdate.count_in_stock = count_in_stock;

        if (product_condition !== undefined)
            productToUpdate.product_condition = product_condition;

        // Only Admin can reach this update when status is provided
        if (product_status !== undefined)
            productToUpdate.product_status = product_status;

        if (rating !== undefined)
            productToUpdate.rating = rating;

        if (usedCondition !== undefined)
            productToUpdate.usedCondition = usedCondition;

        if (productAge !== undefined)
            productToUpdate.productAge = productAge;

        if (defects !== undefined)
            productToUpdate.defects = defects;

        if (repairHistory !== undefined)
            productToUpdate.repairHistory = repairHistory;

        if (accessories !== undefined)
            productToUpdate.accessories = accessories;

        // Save updated product
        productToUpdate = await productToUpdate.save();

        res.status(200).send(productToUpdate);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            error: error.message
        });
    }
};

//To delete product
exports.deleteProduct = async (req, res) => {
    try {
        const productToDelete = await ProductModel.findById(req.params.id);

        if (!productToDelete) {
            return res.status(404).json({ error: "Product not found" });
        }

        // Only Admin or the product owner can delete the product
        if (
            req.user.role !== 1 &&
            (
                !productToDelete.product_seller ||
                productToDelete.product_seller.toString() !== req.user._id.toString()
            )
        ) {
            return res.status(403).json({
                error: "You are not authorized to delete this product"
            });
        }

        const deletedProduct = await ProductModel.findByIdAndDelete(req.params.id);

        if (!deletedProduct) {
            return res.status(400).json({ error: "Product not found" });
        }

        if (deletedProduct.product_image?.length > 0) {
            for (const imageUrl of deletedProduct.product_image) {
                const publicId = imageUrl
                    .split('/upload/')[1]
                    .split('/')
                    .slice(1)
                    .join('/')
                    .split('.')[0];

                await cloudinary.uploader.destroy(publicId);
            }
        }

        res.send({
            deletedProduct,
            message: "Product deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

// To get product details
exports.getProductDetails = async (req, res) => {
    let product = await ProductModel.findById(req.params.id)
        .populate('category', 'category_name')
        .populate('subCategory', 'category_name')
    if(!product){
        return res.status(400).json({error:"Something went wrong"})
    }
    res.send(product)
}


// To get filtered products
exports.getFilteredProducts = async (req, res) => {
    try {
        let filter = {}

        for (const key in req.body) {

            // Category and subcategory filtering
            if (key === 'category' || key === 'subCategory') {
                if (req.body[key]) {
                    filter[key] = req.body[key]
                }
            }

            // Price range filtering
            else if (key === 'product_price') {
                if (req.body[key] && req.body[key].length === 2) {
                    filter[key] = {
                        $gte: Number(req.body[key][0]),
                        $lte: Number(req.body[key][1])
                    }
                }
            }
        }

        const products = await ProductModel.find(filter)
            .populate('category', 'category_name')
            .populate('subCategory', 'category_name')

        res.status(200).json(products)

    } catch (error) {
        console.log(error)
        res.status(500).json({
            error: error.message
        })
    }
}
