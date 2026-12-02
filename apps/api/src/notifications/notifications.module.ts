import { Module } from '@nestjs/common';
import { ReviewNotifier } from './review-notifier.js';

@Module({
  providers: [ReviewNotifier],
  exports: [ReviewNotifier],
})
export class NotificationsModule {}
