import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { browse, feedback, details, create, decide, options, setOfferings } from './booking.controller';

export const bookingRouter = Router();
bookingRouter.use(authenticate);
bookingRouter.get('/', browse);
bookingRouter.get('/options', authorize('patient'), options);
bookingRouter.put('/offerings', authorize('provider'), setOfferings);
bookingRouter.post('/', authorize('patient'), create);
bookingRouter.get('/:id', details);
bookingRouter.patch('/:id', decide);
bookingRouter.post('/:id/feedback', authorize('patient'), feedback);
