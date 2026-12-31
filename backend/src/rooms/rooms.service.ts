import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { fieldError } from '../common/utils';
import { GroupMember, GroupSchedule, Room } from '../database/entities';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    private readonly ds: DataSource,
  ) {}

  async list() {
    const rows = await this.rooms.find({ order: { name: 'ASC' } });
    return rows.map((r) => ({ id: r.id, name: r.name, capacity: r.capacity }));
  }

  async create(name: string, capacity: number) {
    const clean = name.trim();
    const key = clean.toLowerCase();
    if (await this.rooms.findOneBy({ nameKey: key })) throw fieldError('name', 'Bunday nomli xona bor.');
    const room = await this.rooms.save(this.rooms.create({ name: clean, nameKey: key, capacity }));
    return { id: room.id, name: room.name, capacity: room.capacity };
  }

  async update(id: string, name: string, capacity: number) {
    const clean = name.trim();
    const key = clean.toLowerCase();
    return this.ds.transaction(async (em) => {
      // Xona qulflanadi: guruhga qo'shish va jadval yozish uni o'qish uchun qulflaydi, shuning uchun navbat kutadi.
      const room = await em.findOne(Room, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!room) throw new NotFoundException('Xona topilmadi.');
      const same = await em.findOneBy(Room, { nameKey: key });
      if (same && same.id !== id) throw fieldError('name', 'Bunday nomli xona bor.');
      const used = await em.findBy(GroupSchedule, { roomId: id });
      for (const groupId of new Set(used.map((row) => row.groupId))) {
        const count = await em.countBy(GroupMember, { groupId });
        if (count > capacity) throw new ConflictException(`Sig'imni kamaytirib bo'lmaydi: guruhda ${count} o'quvchi bor.`);
      }
      await em.update(Room, { id }, { name: clean, nameKey: key, capacity });
      return { id, name: clean, capacity };
    });
  }
}
