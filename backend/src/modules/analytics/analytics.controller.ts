import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { AnalyticsService } from './analytics.service.js';

@Controller('admin/analytics')
@Can(PermissionPolicy, 'can', () => ['analytics.read'])
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get()
  overview(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.overview({ from, to });
  }

  @Get('overview')
  overviewAlias(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.overview({ from, to });
  }

  @Get('users')
  users(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.userGrowth({ from, to });
  }

  @Get('content')
  content(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.contentPerformance({ from, to });
  }

  @Get('genres')
  genres(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.genres({ from, to });
  }

  @Get('watch-time')
  watchTime(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.watchTime({ from, to });
  }

  @Get('subscriptions')
  subscriptions(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.subscriptions({ from, to });
  }

  @Get('revenue')
  revenue(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analytics.revenue({ from, to });
  }
}
