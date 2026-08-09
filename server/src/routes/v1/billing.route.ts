import { Router } from 'express';
import subscriptionRouter from '../../modules/billing/subscription/subscription.route.js';
import stripeRouter from '../../modules/billing/stripe/stripe.route.js';
import razorpayRouter from '../../modules/billing/razorpay/razorpay.route.js';

const billingRouter = Router();

billingRouter.use('/subscription', subscriptionRouter);
billingRouter.use('/stripe', stripeRouter);
billingRouter.use('/razorpay', razorpayRouter);

export { billingRouter };
export default billingRouter;
