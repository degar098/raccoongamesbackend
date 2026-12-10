import Product from "../models/product.models.js";
import { v2 as cloudinary } from "cloudinary";
import DigitalCode from "../models/digitalCode.model.js";
import OrderItem from "../models/orderItem.model.js";
import { checkProductRules } from "../schemas/product.schema.js";

const getPublicId = (imageUrl) => {
    const afterUpload = imageUrl.split('/upload/')[1];
    const withoutVersion = afterUpload.replace(/^v\d+\//, '');
    return withoutVersion.substring(0, withoutVersion.lastIndexOf('.'));
};

const deleteImage = async (imageUrl) => {
    if (!imageUrl) return true;
    const result = await cloudinary.uploader.destroy(getPublicId(imageUrl));
    return result.result === 'ok' || result.result === 'not found';
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const addAvailability = async (products) => {
    const result = products.map((p) => p.toObject());
    const digitalIds = products.filter((p) => p.formato === 'digital').map((p) => p._id);
    if (digitalIds.length === 0) return result;

    const counts = await DigitalCode.aggregate([
        { $match: { producto_id: { $in: digitalIds }, estado: 'disponible' } },
        { $group: { _id: '$producto_id', total: { $sum: 1 } } },
    ]);
    for (const p of result) {
        if (p.formato === 'digital') {
            const found = counts.find((c) => String(c._id) === String(p._id));
            p.disponibles = found ? found.total : 0;
        }
    }
    return result;
};

export const getProducts = async (req, res) => {
    try {
        const { q, plataforma, genero, formato, condicion, precioMin, precioMax } = req.query;

        const filter = {};
        if (q) filter.titulo = { $regex: escapeRegex(String(q)), $options: 'i' };
        if (plataforma) filter.plataforma = String(plataforma);
        if (genero) filter.genero = { $regex: `^${escapeRegex(String(genero))}$`, $options: 'i' };
        if (formato) filter.formato = String(formato);
        if (condicion) filter.condicion = String(condicion);
        if (precioMin || precioMax) {
            filter.precio = {};
            if (precioMin) filter.precio.$gte = Number(precioMin);
            if (precioMax) filter.precio.$lte = Number(precioMax);
            if (Number.isNaN(filter.precio.$gte) || Number.isNaN(filter.precio.$lte)) {
                return res.status(400).json({ message: ['precioMin y precioMax deben ser números'] });
            }
        }

        const products = await Product.find(filter).sort({ createdAt: -1 });
        res.json(await addAvailability(products));
    } catch (error) {
        console.log(error);
        res.status(500)
        .json({ message: ['Error al obtener todos los productos']});
    }
};

export const getAllProducts = (req, res) => getProducts(req, res);

export const createProduct = async (req, res) => {
    try {
        const data = req.body; 
        const newProduct = new Product({ 
            ...data,
            stock: data.formato === 'digital' ? 0 : data.stock, 
            imagen: req.image
        });
        const savedProduct = await newProduct.save();
        res.json(savedProduct);
    } catch (error) {
        console.log(error);
        res.status(500)
        .json({ message: ['Error al crear el producto']});
    }
};

export const getProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) 
            return res.status(404)
         .json({ message: ['Producto no encontrado']})
        const [result] = await addAvailability([product]);
        res.json(result);
    } catch (error) {
        console.log(error);
        res.status(500)
        .json({ message: ['Error al obtener el producto']});
    }
};

export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) 
            return res.status(404)
         .json({ message: ['Producto no encontrado']})

        const hasOrders = await OrderItem.exists({ producto_id: product._id });
        if (hasOrders) {
            return res.status(400)
            .json({ message: ['No se puede eliminar un producto que ya tiene pedidos'] });
        }

        const imageDeleted = await deleteImage(product.imagen);
        if (!imageDeleted)
            return res.status(500)
                .json({ message: ['Error al eliminar la imagen del producto'] });

        await DigitalCode.deleteMany({ producto_id: product._id });
        await product.deleteOne();
        res.json(product);
    } catch (error) {
        console.log(error);
        res.status(500)
        .json({ message: ['Error al eliminar el producto']})
    }
};

export const updateProductWithoutImage = async (req, res) => {
    try {
        if (req.is('multipart/form-data'))
            return res.status(400)
                .json({ message: ['Esta ruta recibe JSON. Para cambiar la imagen usa /api/products/updatewithimage/:id'] });

        if (Object.keys(req.body).length === 0)
            return res.status(400)
                .json({ message: ['Debes enviar al menos un campo para actualizar'] });

        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404)
         .json({ message: ['Producto no encontrado']})

        const errors = checkProductRules({ ...product.toObject(), ...req.body });
        if (errors.length > 0) return res.status(400).json({ message: errors });

        product.set(req.body);
        if (product.formato === 'digital') product.stock = 0;

        const updated = await product.save();
        res.json(updated);
    } catch (error) {
        console.log(error);
        res.status(500)
        .json({ message: ['Error al actualizar el producto'] });
    }
};

export const updateProductWithImage = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            await deleteImage(req.image); 
            return res.status(404)
                .json({ message: ['Producto no encontrado']})
        }

        const errors = checkProductRules({ ...product.toObject(), ...req.body });
        if (errors.length > 0) {
            await deleteImage(req.image);
            return res.status(400).json({ message: errors });
        }

        const oldImage = product.imagen;
        product.set(req.body);
        product.imagen = req.image;
        if (product.formato === 'digital') product.stock = 0;

        const updated = await product.save();

        await deleteImage(oldImage);

        res.json(updated);
    } catch (error) {
        console.log(error);
        res.status(500)
        .json({ message: ['Error al actualizar el producto'] });
    }
};
