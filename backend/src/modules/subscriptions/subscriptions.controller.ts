import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, Public } from '../../common/decorators.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { SubscriptionsService } from './subscriptions.service.js';

@Controller('plans')
@Public()
@Can.Anyone()
export class PlansController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get()
  list() {
    return this.subscriptions.plans();
  }
}

@Controller('subscriptions')
@Can.Anyone()
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.subscriptions.mySubscription(user.id);
  }

  @Post('checkout')
  checkout(
    @CurrentUser() user: AuthUser,
    @Body() body: { planId: string; idempotencyKey?: string },
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.subscriptions.checkout(user.id, body.planId, body.idempotencyKey ?? idempotencyKey);
  }

  @Post('cancel')
  cancel(@CurrentUser() user: AuthUser) {
    return this.subscriptions.cancel(user.id);
  }

  @Get('invoices')
  invoices(@CurrentUser() user: AuthUser) {
    return this.subscriptions.invoices(user.id);
  }
}

@Controller('payments')
@Public()
@Can.Anyone()
export class PaymentsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Post('mock/confirm')
  confirmMock(
    @Body()
    body: {
      transactionId: string;
      providerTransactionId: string;
      providerToken: string;
      outcome: 'success' | 'failure';
    },
  ) {
    return this.subscriptions.confirmMockPayment(body);
  }

  @Post('webhooks/mock')
  webhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-pardeh-signature') signature: string | undefined,
    @Body()
    body: {
      eventId: string;
      transactionId: string;
      providerTransactionId: string;
      status: 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
    },
  ) {
    const raw = request.rawBody?.toString('utf8') ?? JSON.stringify(body);
    return this.subscriptions.processWebhook(raw, signature, body);
  }
}

@Controller('admin')
@Can(PermissionPolicy, 'can', () => ['subscriptions.read'])
export class AdminSubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get('subscriptions')
  list(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.subscriptions.adminSubscriptions({
      q,
      status,
      page: Math.max(1, Number(page) || 1),
      pageSize: Math.min(100, Math.max(1, Number(pageSize) || 20)),
    });
  }

  @Patch('subscriptions/:id')
  @Can(PermissionPolicy, 'can', () => ['subscriptions.manage'])
  update(
    @Param('id') id: string,
    @Body() body: { status?: string; autoRenew?: boolean; planId?: string },
  ) {
    return this.subscriptions.adminUpdateSubscription(id, body);
  }

  @Delete('subscriptions/:id')
  @Can(PermissionPolicy, 'can', () => ['subscriptions.manage'])
  remove(@Param('id') id: string) {
    return this.subscriptions.adminDeleteSubscription(id);
  }

  @Get('payments')
  payments(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.subscriptions.adminPayments({
      q,
      status,
      page: Math.max(1, Number(page) || 1),
      pageSize: Math.min(100, Math.max(1, Number(pageSize) || 20)),
    });
  }

  @Get('plans')
  plans() {
    return this.subscriptions.adminPlans();
  }

  @Post('plans')
  @Can(PermissionPolicy, 'can', () => ['subscriptions.manage'])
  createPlan(@Body() body: Parameters<SubscriptionsService['createPlan']>[0]) {
    return this.subscriptions.createPlan(body);
  }

  @Patch('plans/:id')
  @Can(PermissionPolicy, 'can', () => ['subscriptions.manage'])
  updatePlan(@Param('id') id: string, @Body() body: Parameters<SubscriptionsService['updatePlan']>[1]) {
    return this.subscriptions.updatePlan(id, body);
  }

  @Delete('plans/:id')
  @Can(PermissionPolicy, 'can', () => ['subscriptions.manage'])
  deletePlan(@Param('id') id: string) {
    return this.subscriptions.deletePlan(id);
  }
}
