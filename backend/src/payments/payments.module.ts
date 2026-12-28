import { Module } from '@nestjs/common';
import { GroupsModule } from '../groups/groups.module';
import { PaymentsService } from './payments.service';

@Module({ imports: [GroupsModule], providers: [PaymentsService], exports: [PaymentsService] })
export class PaymentsModule {}
