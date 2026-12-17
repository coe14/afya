import { Router } from "express";
import { adminRouter } from "./modules/admin/admin.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { healthRouter } from "./modules/health/health.routes";
import { providerRouter } from "./modules/providers/provider.routes";
import { serviceRouter } from "./modules/services/service.routes";
import { userRouter } from "./modules/users/user.routes";

/** All feature routers are mounted here and served under /api/v1. */
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/services", serviceRouter);
apiRouter.use("/providers", providerRouter);
apiRouter.use("/admin", adminRouter);

import { bookingRouter } from "./modules/bookings/booking.routes";
apiRouter.use("/bookings", bookingRouter);
// apiRouter.use('/reviews', reviewsRouter);
