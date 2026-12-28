import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, MoreThanOrEqual, Repository } from 'typeorm';
import { DAY_UZ, Day, Role } from '../common/enums';
import { endTime, fieldError, todayKey } from '../common/utils';
import { RULES } from '../config/rules';
import { NotificationsService } from '../notifications/notifications.service';
import { GroupsService } from './groups.service';
import { Group, GroupMember, GroupSchedule, PaymentPeriod, PaymentPlan, Room, User } from '../database/entities';

export interface CreateGroupInput {
  name: string;
  course: string;
  teacherId: string;
  days: Day[];
  start: string;
  roomId?: string | null;
  amount: number;
  dueDate: string;
}

export interface UpdateGroupInput {
  name: string;
  course: string;
  teacherId: string;
  /** Berilmasa, jadval o'zgarmaydi. */
  schedule?: { days: Day[]; start: string; roomId?: string | null };
}

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    @InjectRepository(GroupSchedule) private readonly schedules: Repository<GroupSchedule>,
    private readonly ds: DataSource,
    private readonly groups: GroupsService,
    private readonly notifications: NotificationsService,
  ) {}

  async assertRoomFree(em: EntityManager, roomId: string, day: Day, start: string) {
    const busy = await em.findOne(GroupSchedule, { where: { roomId, day, startTime: start }, relations: { group: true, room: true } });
    if (busy) throw new ConflictException(`${busy.room.name} ${DAY_UZ[day]} kuni ${start} da band: ${busy.group.name}.`);
  }

  async assertTeacherFree(em: EntityManager, teacherId: string, day: Day, start: string, exceptGroupId?: string) {
    const qb = em
      .createQueryBuilder(GroupSchedule, 's')
      .innerJoinAndSelect('s.group', 'g')
      .where('g.teacherId = :teacherId AND g.isActive = true AND s.day = :day AND s.startTime = :start', {
        teacherId,
        day,
        start,
      });
    if (exceptGroupId) qb.andWhere('g.id <> :exceptGroupId', { exceptGroupId });
    const clash = await qb.getOne();
    if (clash) throw new ConflictException(`Ustoz shu vaqtda “${clash.group.name}” guruhida dars o'tadi.`);
  }

  /**
   * Ustoz qatori tranzaksiya oxirigacha qulflanadi: bir vaqtda kelgan ikkinchi so'rov kutadi
   * va assertTeacherFree birinchi so'rov yozgan jadvalni ko'radi.
   */
  private async lockTeacher(em: EntityManager, id: string): Promise<User> {
    const teacher = await em.findOne(User, { where: { id, role: Role.TEACHER, isActive: true }, lock: { mode: 'pessimistic_write' } });
    if (!teacher) throw fieldError('teacherId', 'Ustoz topilmadi.');
    return teacher;
  }

  private async findRoom(em: EntityManager, id?: string | null): Promise<Room | null> {
    if (!id) return null;
    const room = await em.findOneBy(Room, { id });
    if (!room) throw fieldError('roomId', 'Xona topilmadi.');
    return room;
  }

  async createGroup(input: CreateGroupInput) {
    const days = [...new Set(input.days)];
    if (!RULES.LESSON_SLOTS.includes(input.start)) throw fieldError('start', "Dars vaqti ro'yxatdagi katakchalardan biri bo'lsin.");
    if (input.dueDate < todayKey()) throw fieldError('dueDate', "To'lov sanasi bugundan oldin bo'lmasin.");
    if (input.amount < RULES.MIN_PAYMENT) throw fieldError('amount', `Summa kamida ${RULES.MIN_PAYMENT} so'm bo'lsin.`);
    return this.ds.transaction(async (em) => {
      const teacher = await this.lockTeacher(em, input.teacherId);
      const room = await this.findRoom(em, input.roomId);
      for (const day of days) {
        if (room) await this.assertRoomFree(em, room.id, day, input.start);
        await this.assertTeacherFree(em, teacher.id, day, input.start);
      }
      const group = await em.save(
        em.create(Group, { name: input.name.trim(), course: input.course.trim(), teacherId: teacher.id }),
      );
      await this.insertSchedule(em, group.id, days, input.start, room);
      await em.insert(PaymentPlan, { groupId: group.id, amount: input.amount, dueDate: input.dueDate });
      await em.insert(PaymentPeriod, { groupId: group.id, amount: input.amount, dueDate: input.dueDate });
      return group;
    });
  }

  private async insertSchedule(em: EntityManager, groupId: string, days: Day[], start: string, room: Room | null) {
    await em.insert(
      GroupSchedule,
      days.map((day) => ({ groupId, day, startTime: start, endTime: endTime(start, RULES.LESSON_SLOT_HOURS), roomId: room?.id ?? null })),
    );
  }

  async updateGroup(groupId: string, input: UpdateGroupInput) {
    return this.ds.transaction(async (em) => {
      const group = await this.groups.lockActiveTx(em, groupId);
      const { schedule } = input;
      if (schedule || input.teacherId !== group.teacherId) await this.lockTeacher(em, input.teacherId);
      if (schedule) {
        const days = [...new Set(schedule.days)];
        const room = await this.findRoom(em, schedule.roomId);
        const members = await em.countBy(GroupMember, { groupId });
        if (room && members > room.capacity) throw new ConflictException(`${room.name} ${room.capacity} kishilik, guruhda esa ${members} o'quvchi bor.`);
        // Avval o'z jadvali olib tashlanadi, shunda guruh o'zi bilan to'qnashmaydi. Xato chiqsa, tranzaksiya uni qaytaradi.
        await em.delete(GroupSchedule, { groupId });
        if (room) for (const day of days) await this.assertRoomFree(em, room.id, day, schedule.start);
        await this.insertSchedule(em, groupId, days, schedule.start, room);
      }
      if (schedule || input.teacherId !== group.teacherId) {
        const rows = await em.findBy(GroupSchedule, { groupId });
        for (const row of rows) await this.assertTeacherFree(em, input.teacherId, row.day, row.startTime, groupId);
      }
      await em.update(Group, { id: groupId }, { name: input.name.trim(), course: input.course.trim(), teacherId: input.teacherId });
    });
  }

  /** Guruh o'chirilmaydi: darslar, to'lovlar va eski qarzlar qoladi, xona va ustoz vaqti bo'shaydi. */
  async closeGroup(groupId: string) {
    return this.ds.transaction(async (em) => {
      const group = await this.groups.lockActiveTx(em, groupId);
      await em.update(Group, { id: groupId }, { isActive: false });
      await em.delete(GroupSchedule, { groupId });
      // Muddati hali o'tmagan davr uchun pul so'ralmaydi.
      await em.delete(PaymentPeriod, { groupId, dueDate: MoreThanOrEqual(todayKey()) });
      const members = await em.findBy(GroupMember, { groupId });
      await this.notifications.notify(members.map((m) => m.studentId), 'group_closed', `“${group.name}” guruhi yopildi.`, '/groups', em);
      return group;
    });
  }

  async freeRooms(days: Day[], start: string, exceptGroupId?: string): Promise<string[]> {
    const rooms = await this.rooms.find();
    const qb = this.schedules
      .createQueryBuilder('s')
      .select('s.roomId', 'roomId')
      .where('s.roomId IS NOT NULL AND s.startTime = :start AND s.day IN (:...days)', { start, days });
    if (exceptGroupId) qb.andWhere('s.groupId <> :exceptGroupId', { exceptGroupId });
    const taken = await qb.getRawMany<{ roomId: string }>();
    const busy = new Set(taken.map((t) => t.roomId));
    return rooms.filter((r) => !busy.has(r.id)).map((r) => r.id);
  }

  async timetable(day: Day) {
    const rooms = await this.rooms.find({ order: { name: 'ASC' } });
    const rows = await this.schedules.find({ where: { day }, relations: { group: { teacher: true } } });
    return {
      slots: RULES.LESSON_SLOTS,
      rooms: rooms.map((room) => {
        const cells: Record<string, { groupId: string; groupName: string; teacher: string } | null> = {};
        for (const slot of RULES.LESSON_SLOTS) {
          const hit = rows.find((r) => r.roomId === room.id && r.startTime === slot);
          cells[slot] = hit ? { groupId: hit.groupId, groupName: hit.group.name, teacher: hit.group.teacher.fullName } : null;
        }
        return { id: room.id, name: room.name, capacity: room.capacity, cells };
      }),
    };
  }

  async occupiedToday(day: Day): Promise<number> {
    return this.schedules
      .createQueryBuilder('s')
      .innerJoin('s.group', 'g')
      .where('s.roomId IS NOT NULL AND s.day = :day AND g.isActive = true', { day })
      .getCount();
  }

  async roomOrFail(id: string): Promise<Room> {
    const room = await this.rooms.findOneBy({ id });
    if (!room) throw new NotFoundException('Xona topilmadi.');
    return room;
  }
}
