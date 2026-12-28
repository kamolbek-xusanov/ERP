import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';
import { Group } from './group.entity';
import { User } from './user.entity';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Index()
  @Column({ name: 'student_id', type: 'uuid' })
  studentId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student: User;

  @Column({ name: 'group_id', type: 'uuid' }) groupId: string;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group: Group;

  @Column({ type: 'int' }) amount: number;

  @Column({ name: 'paid_at', type: 'date' }) paidAt: string;

  @Column({ type: 'text' }) method: string;

  @Column({ type: 'text', default: '' }) description: string;

  /** Xato to'lov o'chirilmaydi, bekor qilingan deb belgilanadi va hisobga kirmaydi. */
  @Column({ name: 'voided_at', type: 'timestamptz', nullable: true }) voidedAt: Date | null;

  @Column({ name: 'voided_by', type: 'uuid', nullable: true }) voidedBy: string | null;

  @Column({ name: 'void_reason', type: 'text', nullable: true }) voidReason: string | null;
}

/**
 * Guruh uchun hisoblangan to'lov davri: "shu sanagacha shuncha to'lash kerak".
 * PaymentPlan faqat joriy davrni saqlaydi, bu jadval esa o'tgan davrlarni ham. Qarz shundan hisoblanadi.
 */
@Entity('payment_periods')
export class PaymentPeriod {
  @PrimaryColumn({ name: 'group_id', type: 'uuid' }) groupId: string;

  @PrimaryColumn({ name: 'due_date', type: 'date' }) dueDate: string;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group: Group;

  @Column({ type: 'int' }) amount: number;
}

@Entity('payment_notices')
export class PaymentNotice {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'group_id', type: 'uuid' }) groupId: string;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group: Group;

  @Column({ type: 'int' }) amount: number;

  @Column({ name: 'due_date', type: 'date' }) dueDate: string;

  @CreateDateColumn({ name: 'sent_at', type: 'timestamptz' }) sentAt: Date;

  @Column({ name: 'sent_by', type: 'uuid' }) sentBy: string;

  @Column({ type: 'int' }) recipients: number;
}
