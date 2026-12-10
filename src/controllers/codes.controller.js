import Product from "../models/product.models.js";
import DigitalCode from "../models/digitalCode.model.js";

export const addCodes = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: ['Producto no encontrado'] });
        if (product.formato !== 'digital') {
            return res.status(400).json({ message: ['Solo los juegos digitales tienen códigos'] });
        }

        const unique = [...new Set(req.body.codigos)];
        const existing = await DigitalCode.find({ codigo: { $in: unique } });
        const existingCodes = existing.map((c) => c.codigo);
        const newCodes = unique.filter((c) => !existingCodes.includes(c));

        await DigitalCode.insertMany(
            newCodes.map((codigo) => ({ producto_id: product._id, codigo }))
        );

        res.json({
            agregados: newCodes.length,
            repetidos: existingCodes
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al agregar los códigos'] });
    }
};

export const getCodes = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: ['Producto no encontrado'] });

        const codigos = await DigitalCode.find({ producto_id: product._id })
            .sort({ estado: 1, _id: -1 })
            .populate('detalle_pedido_id', 'pedido_id');
        res.json({
            disponibles: codigos.filter((c) => c.estado === 'disponible').length,
            vendidos: codigos.filter((c) => c.estado === 'vendido').length,
            codigos
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al obtener los códigos'] });
    }
};

export const deleteCode = async (req, res) => {
    try {
        const code = await DigitalCode.findOne({ _id: req.params.codeId, producto_id: req.params.id });
        if (!code) return res.status(404).json({ message: ['Código no encontrado'] });
        if (code.estado !== 'disponible') {
            return res.status(400).json({ message: ['No se puede eliminar un código vendido'] });
        }
        const result = await DigitalCode.deleteOne({ _id: code._id, estado: 'disponible' });
        if (result.deletedCount === 0) {
            return res.status(400).json({ message: ['No se puede eliminar un código vendido'] });
        }
        res.sendStatus(204);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al eliminar el código'] });
    }
};
