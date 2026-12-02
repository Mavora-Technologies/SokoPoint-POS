import { Router } from 'express';
import multer from 'multer';
import { SettingsController } from './settings.controller';
import { requireAuth } from '../../middleware/requireAuth';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB limit
});

router.use(requireAuth);

router.get('/business', SettingsController.getBusinessProfile);
router.put('/business', SettingsController.updateBusinessProfile);
router.post('/business/logo', upload.single('logo'), SettingsController.uploadBusinessLogo);
router.delete('/business/logo', SettingsController.deleteBusinessLogo);

export default router;
export const settingsRoutes = router;