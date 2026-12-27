import { Module } from '@nestjs/common';
import { EntitlementService } from './entitlement.service.js';
import { MockPaymentProvider } from './payment-provider.js';
import {
  AdminSubscriptionsController,
  PaymentsController,
  PlansController,
  SubscriptionsController,
} from './subscriptions.controller.js';
import { SubscriptionsService } from './subscriptions.service.js';

@Module({
  controllers: [PlansController, SubscriptionsController, PaymentsController, AdminSubscriptionsController],
  providers: [SubscriptionsService, EntitlementService, MockPaymentProvider],
  exports: [SubscriptionsService, EntitlementService, MockPaymentProvider],
})
export class SubscriptionsModule {}
