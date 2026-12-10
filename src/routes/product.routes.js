import { Router } from "express";
import { authRequired } from "../middlewares/validateToken.js";
import { isAdmin } from "../middlewares/isAdmin.js";
import { validateId } from "../middlewares/validateId.js";
import {
    getProducts,
    getAllProducts,
    createProduct,
    getProduct,
    deleteProduct,
    updateProductWithoutImage,
    updateProductWithImage
} from "../controllers/products.controller.js";
import { addCodes, getCodes, deleteCode } from "../controllers/codes.controller.js";
import { validateSchema } from "../middlewares/validateSchema.js";
import { productSchema, updateProductSchema } from "../schemas/product.schema.js";
import { codesSchema } from "../schemas/code.schema.js";
import { receiveImage, uploadToCloudinary } from "../middlewares/uploadImage.js";

const router = Router();

router.get('/getallproducts', getAllProducts);
router.get('/products/:id', validateId(), getProduct);

router.get('/products', authRequired, isAdmin, getProducts);
router.post('/products',
    authRequired,
    isAdmin,
    receiveImage,                  
    validateSchema(productSchema), 
    uploadToCloudinary,           
    createProduct
);
router.put('/products/:id',
    authRequired,
    isAdmin,
    validateId(),
    validateSchema(updateProductSchema),
    updateProductWithoutImage
);
router.put('/products/updatewithimage/:id',
    authRequired,
    isAdmin,
    validateId(),
    receiveImage,
    validateSchema(updateProductSchema),
    uploadToCloudinary,
    updateProductWithImage
);
router.delete('/products/:id', authRequired, isAdmin, validateId(), deleteProduct);
router.post('/products/:id/codes', authRequired, isAdmin, validateId(), validateSchema(codesSchema), addCodes);
router.get('/products/:id/codes', authRequired, isAdmin, validateId(), getCodes);
router.delete('/products/:id/codes/:codeId', authRequired, isAdmin, validateId(), validateId('codeId'), deleteCode);

export default router;
