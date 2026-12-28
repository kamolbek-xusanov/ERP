import { MigrationInterface, QueryRunner } from "typeorm";

export class PaymentPeriods1798440081463 implements MigrationInterface {
    name = 'PaymentPeriods1798440081463'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "payment_periods" ("group_id" uuid NOT NULL, "due_date" date NOT NULL, "amount" integer NOT NULL, CONSTRAINT "PK_6bdd2e77822cb7f37a69f1983ad" PRIMARY KEY ("group_id", "due_date"))`);
        await queryRunner.query(`ALTER TABLE "payment_periods" ADD CONSTRAINT "FK_0ed2d303035517d46d739618538" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        // Mavjud guruhlarning joriy rejasi birinchi davr bo'ladi. Eski eslatmalar olinmaydi:
        // ularning qaysi biri tuzatish, qaysi biri yangi davr ekanini bilib bo'lmaydi.
        await queryRunner.query(`INSERT INTO "payment_periods" ("group_id", "due_date", "amount") SELECT "group_id", "due_date", "amount" FROM "payment_plans"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payment_periods" DROP CONSTRAINT "FK_0ed2d303035517d46d739618538"`);
        await queryRunner.query(`DROP TABLE "payment_periods"`);
    }

}
