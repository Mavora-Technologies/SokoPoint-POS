import { Router } from 'express';
import multer from 'multer';
import { ProductsController } from './products.controller';
import { requireAuth } from '../../middleware/requireAuth';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB limit
});

router.use(requireAuth);

router.get('/', ProductsController.getProducts);
router.post('/', upload.single('file'), ProductsController.createProduct);
router.put('/:id', upload.single('file'), ProductsController.updateProduct);
router.delete('/:id', ProductsController.deleteProduct);

export const productsRoutes = router;
export default router;