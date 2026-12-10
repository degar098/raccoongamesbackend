export const validateSchema = (schema) => (req, res, next) => {
    try{
        req.body = schema.parse(req.body ?? {});
        next();
    }catch(error){
        console.log(error);
        if (!error.issues) {
            return res.status(500).json({ message: ['Error al validar los datos'] });
        }
        return res.status(400)
        .json({ 
            message: error.issues.map((error)=>error.message)
         });
    }
}
