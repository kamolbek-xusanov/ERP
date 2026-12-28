import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import { todayKey } from '../common/utils';
import { User } from '../database/entities';
import { seedAll } from '../database/seed';
import { isDemo } from './demo.guard';
import { shiftDemoDates } from './shift-dates';

/** Demo server ishga tushishidan oldin: bo'sh bazani to'ldiradi yoki eskirgan sanalarni yangilaydi. */
async function prepare() {
  if (!isDemo()) {
    console.log('DEMO_MODE=true emas. Demo tayyorlash o\'tkazib yuborildi.');
    return;
  }
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const em = app.get(DataSource).manager;
    if ((await em.count(User)) === 0) {
      // Bitta tranzaksiya: yarmida uzilsa, baza bo'sh qoladi va keyingi safar qaytadan to'ldiriladi.
      await em.transaction(async (tx) => {
        await seedAll(tx);
        await tx.query('CREATE TABLE IF NOT EXISTS demo_state (anchor date NOT NULL)');
        await tx.query('INSERT INTO demo_state (anchor) VALUES ($1)', [todayKey()]);
      });
      console.log("Demo ma'lumotlar yaratildi.");
    } else {
      console.log(`Demo sanalari ${await shiftDemoDates(em, todayKey())} kunga surildi.`);
    }
  } finally {
    await app.close();
  }
}

prepare().catch((err) => {
  console.error(err);
  process.exit(1);
});
